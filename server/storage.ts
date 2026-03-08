import { Pool } from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import { eq, and, gte, lte, desc } from "drizzle-orm";
import {
  factorReturns,
  macroData,
  dataFetchLog,
  type FactorReturn,
  type InsertFactorReturn,
  type MacroData,
  type InsertMacroData,
  type DataFetchLog,
  type InsertDataFetchLog,
} from "@shared/schema";

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
export const db = drizzle(pool);

export interface IStorage {
  getFactorReturns(factorName?: string, startDate?: string, endDate?: string): Promise<FactorReturn[]>;
  getFactorReturnsBySource(source: string): Promise<FactorReturn[]>;
  insertFactorReturns(rows: InsertFactorReturn[]): Promise<void>;
  clearFactorReturns(source: string): Promise<void>;
  getMacroData(seriesName?: string, startDate?: string, endDate?: string): Promise<MacroData[]>;
  insertMacroData(rows: InsertMacroData[]): Promise<void>;
  clearMacroData(source: string): Promise<void>;
  getDataFetchLogs(): Promise<DataFetchLog[]>;
  insertDataFetchLog(log: InsertDataFetchLog): Promise<void>;
  getLatestFetchLog(source: string): Promise<DataFetchLog | undefined>;
}

export class DatabaseStorage implements IStorage {
  async getFactorReturns(factorName?: string, startDate?: string, endDate?: string): Promise<FactorReturn[]> {
    const conditions = [];
    if (factorName) conditions.push(eq(factorReturns.factorName, factorName));
    if (startDate) conditions.push(gte(factorReturns.date, startDate));
    if (endDate) conditions.push(lte(factorReturns.date, endDate));

    if (conditions.length > 0) {
      return db.select().from(factorReturns).where(and(...conditions)).execute();
    }
    return db.select().from(factorReturns).execute();
  }

  async getFactorReturnsBySource(source: string): Promise<FactorReturn[]> {
    return db.select().from(factorReturns).where(eq(factorReturns.source, source)).execute();
  }

  async insertFactorReturns(rows: InsertFactorReturn[]): Promise<void> {
    if (rows.length === 0) return;
    const batchSize = 500;
    for (let i = 0; i < rows.length; i += batchSize) {
      const batch = rows.slice(i, i + batchSize);
      await db.insert(factorReturns).values(batch).execute();
    }
  }

  async clearFactorReturns(source: string): Promise<void> {
    await db.delete(factorReturns).where(eq(factorReturns.source, source)).execute();
  }

  async getMacroData(seriesName?: string, startDate?: string, endDate?: string): Promise<MacroData[]> {
    const conditions = [];
    if (seriesName) conditions.push(eq(macroData.seriesName, seriesName));
    if (startDate) conditions.push(gte(macroData.date, startDate));
    if (endDate) conditions.push(lte(macroData.date, endDate));

    if (conditions.length > 0) {
      return db.select().from(macroData).where(and(...conditions)).execute();
    }
    return db.select().from(macroData).execute();
  }

  async insertMacroData(rows: InsertMacroData[]): Promise<void> {
    if (rows.length === 0) return;
    const batchSize = 500;
    for (let i = 0; i < rows.length; i += batchSize) {
      const batch = rows.slice(i, i + batchSize);
      await db.insert(macroData).values(batch).execute();
    }
  }

  async clearMacroData(source: string): Promise<void> {
    await db.delete(macroData).where(eq(macroData.source, source)).execute();
  }

  async getDataFetchLogs(): Promise<DataFetchLog[]> {
    return db.select().from(dataFetchLog).orderBy(desc(dataFetchLog.lastFetched)).execute();
  }

  async insertDataFetchLog(log: InsertDataFetchLog): Promise<void> {
    await db.insert(dataFetchLog).values(log).execute();
  }

  async getLatestFetchLog(source: string): Promise<DataFetchLog | undefined> {
    const rows = await db.select().from(dataFetchLog)
      .where(eq(dataFetchLog.source, source))
      .orderBy(desc(dataFetchLog.lastFetched))
      .limit(1)
      .execute();
    return rows[0];
  }
}

export const storage = new DatabaseStorage();
