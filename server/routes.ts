import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { fetchFrenchFactors } from "./french";
import { fetchFredSeries, FRED_SERIES_INFO } from "./fred";
import { fetchThematicFactors, THEMATIC_ETFS } from "./yahoo";

const CACHE_DURATION_MS = 4 * 60 * 60 * 1000;

interface MemCache<T> {
  data: T | null;
  timestamp: number;
}

const factorCache: MemCache<any[]> = { data: null, timestamp: 0 };
const macroCache: MemCache<any[]> = { data: null, timestamp: 0 };
const MEM_CACHE_TTL = 5 * 60 * 1000;

function invalidateMemCache() {
  factorCache.data = null;
  factorCache.timestamp = 0;
  macroCache.data = null;
  macroCache.timestamp = 0;
}

async function shouldRefetch(source: string): Promise<boolean> {
  const log = await storage.getLatestFetchLog(source);
  if (!log) return true;
  if (log.status !== "success") return true;
  return Date.now() - new Date(log.lastFetched).getTime() > CACHE_DURATION_MS;
}

async function ensureData() {
  if (await shouldRefetch("Kenneth French")) {
    try {
      console.log("Fetching Kenneth French factor data...");
      const rows = await fetchFrenchFactors();
      if (rows.length > 0) {
        await storage.clearFactorReturns("Kenneth French");
        await storage.insertFactorReturns(rows);
        await storage.insertDataFetchLog({
          source: "Kenneth French",
          status: "success",
          recordCount: rows.length,
        });
        console.log(`Cached ${rows.length} Kenneth French factor returns`);
      }
    } catch (error: any) {
      console.error("Kenneth French fetch error:", error);
      await storage.insertDataFetchLog({
        source: "Kenneth French",
        status: "error",
        errorMessage: error.message,
      });
    }
  }

  const fredApiKey = process.env.FRED_API_KEY;
  if (fredApiKey && await shouldRefetch("FRED")) {
    try {
      console.log("Fetching FRED macro data...");
      const rows = await fetchFredSeries(fredApiKey);
      if (rows.length > 0) {
        await storage.clearMacroData("FRED");
        await storage.insertMacroData(rows);
        await storage.insertDataFetchLog({
          source: "FRED",
          status: "success",
          recordCount: rows.length,
        });
        console.log(`Cached ${rows.length} FRED macro data points`);
      }
    } catch (error: any) {
      console.error("FRED fetch error:", error);
      await storage.insertDataFetchLog({
        source: "FRED",
        status: "error",
        errorMessage: error.message,
      });
    }
  }

  if (await shouldRefetch("Yahoo Finance")) {
    try {
      console.log("Fetching thematic ETF data from Yahoo Finance...");
      const rows = await fetchThematicFactors();
      if (rows.length > 0) {
        await storage.clearFactorReturns("Yahoo Finance");
        await storage.insertFactorReturns(rows);
        await storage.insertDataFetchLog({
          source: "Yahoo Finance",
          status: "success",
          recordCount: rows.length,
        });
        console.log(`Cached ${rows.length} thematic factor returns`);
      } else {
        console.warn("Yahoo Finance returned 0 rows — API may be unavailable");
        await storage.insertDataFetchLog({
          source: "Yahoo Finance",
          status: "error",
          errorMessage: "No data returned from Yahoo Finance",
        });
      }
    } catch (error: any) {
      console.error("Yahoo Finance fetch error:", error);
      await storage.insertDataFetchLog({
        source: "Yahoo Finance",
        status: "error",
        errorMessage: error.message,
      });
    }
  }
}

let refreshInProgress: Promise<void> | null = null;

async function ensureDataFresh() {
  if (refreshInProgress) return refreshInProgress;
  const needsFrench = await shouldRefetch("Kenneth French");
  const needsFred = await shouldRefetch("FRED");
  const needsYahoo = await shouldRefetch("Yahoo Finance");
  if (!needsFrench && !needsFred && !needsYahoo) return;
  if (refreshInProgress) return refreshInProgress;
  refreshInProgress = ensureData().then(() => {
    invalidateMemCache();
  }).finally(() => {
    refreshInProgress = null;
  });
  return refreshInProgress;
}

async function hasAllData(): Promise<boolean> {
  const french = await storage.getLatestFetchLog("Kenneth French");
  const fred = await storage.getLatestFetchLog("FRED");
  const yahoo = await storage.getLatestFetchLog("Yahoo Finance");
  return french?.status === "success" && fred?.status === "success" && yahoo?.status === "success";
}

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  ensureData().catch(console.error);

  app.get("/api/factors", async (req, res) => {
    try {
      const dataExists = await hasAllData();
      if (!dataExists) {
        await ensureDataFresh();
      } else {
        ensureDataFresh().catch(console.error);
      }
      const { factor, startDate, endDate } = req.query;
      const hasFilters = factor || startDate || endDate;
      if (!hasFilters && factorCache.data && (Date.now() - factorCache.timestamp < MEM_CACHE_TTL)) {
        return res.json(factorCache.data);
      }
      const data = await storage.getFactorReturns(
        factor as string | undefined,
        startDate as string | undefined,
        endDate as string | undefined
      );
      if (!hasFilters) {
        factorCache.data = data;
        factorCache.timestamp = Date.now();
      }
      res.json(data);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.get("/api/macro", async (req, res) => {
    try {
      const dataExists = await hasAllData();
      if (!dataExists) {
        await ensureDataFresh();
      } else {
        ensureDataFresh().catch(console.error);
      }
      const { series, startDate, endDate } = req.query;
      const hasFilters = series || startDate || endDate;
      if (!hasFilters && macroCache.data && (Date.now() - macroCache.timestamp < MEM_CACHE_TTL)) {
        return res.json(macroCache.data);
      }
      const data = await storage.getMacroData(
        series as string | undefined,
        startDate as string | undefined,
        endDate as string | undefined
      );
      if (!hasFilters) {
        macroCache.data = data;
        macroCache.timestamp = Date.now();
      }
      res.json(data);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.get("/api/data-status", async (_req, res) => {
    try {
      const logs = await storage.getDataFetchLogs();
      const statusMap: Record<string, any> = {};
      for (const log of logs) {
        if (!statusMap[log.source]) {
          statusMap[log.source] = {
            lastFetched: log.lastFetched,
            status: log.status,
            recordCount: log.recordCount,
            errorMessage: log.errorMessage,
          };
        }
      }
      res.json(statusMap);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.post("/api/refresh", async (_req, res) => {
    try {
      await storage.clearFactorReturns("Kenneth French");
      await storage.clearFactorReturns("Yahoo Finance");
      await storage.clearMacroData("FRED");
      await Promise.all([
        storage.insertDataFetchLog({ source: "Kenneth French", status: "pending" }),
        storage.insertDataFetchLog({ source: "FRED", status: "pending" }),
        storage.insertDataFetchLog({ source: "Yahoo Finance", status: "pending" }),
      ]);
      invalidateMemCache();
      ensureData().catch(console.error);
      res.json({ message: "Data refresh initiated" });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.get("/api/fred-series", (_req, res) => {
    res.json(FRED_SERIES_INFO);
  });

  return httpServer;
}
