import YahooFinanceModule from "yahoo-finance2";

const YahooFinance = (typeof YahooFinanceModule === 'function'
  ? YahooFinanceModule
  : (YahooFinanceModule as any).default || YahooFinanceModule) as new () => any;

const yahooFinance = new YahooFinance();

export const THEMATIC_ETFS: Record<string, { name: string; category: string }> = {
  SMH: { name: "Semiconductors", category: "Technology" },
  IGV: { name: "Software / SaaS", category: "Technology" },
  QQQ: { name: "Nasdaq 100", category: "Technology" },
  ARKK: { name: "Disruptive Innovation", category: "Technology" },
  BOTZ: { name: "Robotics & AI", category: "Technology" },
  XBI: { name: "Biotech", category: "Healthcare" },
  IBB: { name: "Biotech (Large Cap)", category: "Healthcare" },
  XLE: { name: "Energy", category: "Commodities" },
  TAN: { name: "Solar Energy", category: "Clean Energy" },
  ICLN: { name: "Clean Energy", category: "Clean Energy" },
  URA: { name: "Uranium / Nuclear", category: "Clean Energy" },
  LIT: { name: "Lithium & Battery", category: "Clean Energy" },
  XLF: { name: "Financials", category: "Sectors" },
  KRE: { name: "Regional Banks", category: "Sectors" },
  XLI: { name: "Industrials", category: "Sectors" },
  XLY: { name: "Consumer Discretionary", category: "Sectors" },
  XLP: { name: "Consumer Staples", category: "Sectors" },
  ITA: { name: "Aerospace & Defense", category: "Sectors" },
  PAVE: { name: "Infrastructure", category: "Sectors" },
  GDX: { name: "Gold Miners", category: "Commodities" },
  SLV: { name: "Silver", category: "Commodities" },
  VNQ: { name: "Real Estate (REITs)", category: "Alternatives" },
  EEM: { name: "Emerging Markets", category: "International" },
  KWEB: { name: "China Internet", category: "International" },
  BITO: { name: "Bitcoin Strategy", category: "Alternatives" },
};

interface FactorRow {
  date: string;
  factorName: string;
  returnValue: number;
  source: string;
}

function toMonthKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

function toDateStr(monthKey: string): string {
  return `${monthKey}-01`;
}

function getCurrentMonthKey(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

async function fetchETFMonthlyReturns(ticker: string): Promise<{ date: string; returnValue: number }[]> {
  const result = await yahooFinance.historical(ticker, {
    period1: "1990-01-01",
    period2: new Date(),
    interval: "1mo",
  });

  if (!result || result.length < 2) return [];

  const currentMonth = getCurrentMonthKey();
  const monthlyPrices = new Map<string, number>();
  for (const bar of result) {
    const key = toMonthKey(bar.date);
    if (key === currentMonth) continue;
    if (bar.adjClose != null && bar.adjClose > 0) {
      monthlyPrices.set(key, bar.adjClose);
    } else if (bar.close != null && bar.close > 0) {
      monthlyPrices.set(key, bar.close);
    }
  }

  const sortedKeys = Array.from(monthlyPrices.keys()).sort();
  const returns: { date: string; returnValue: number }[] = [];

  for (let i = 1; i < sortedKeys.length; i++) {
    const prevPrice = monthlyPrices.get(sortedKeys[i - 1])!;
    const currPrice = monthlyPrices.get(sortedKeys[i])!;
    const monthlyReturn = (currPrice - prevPrice) / prevPrice;

    if (Math.abs(monthlyReturn) < 5) {
      returns.push({
        date: toDateStr(sortedKeys[i]),
        returnValue: Math.round(monthlyReturn * 10000) / 10000,
      });
    } else {
      console.warn(`  ${ticker}: filtered extreme return ${(monthlyReturn * 100).toFixed(1)}% on ${sortedKeys[i]}`);
    }
  }

  return returns;
}

export async function fetchThematicFactors(): Promise<FactorRow[]> {
  const allRows: FactorRow[] = [];
  const tickers = Object.keys(THEMATIC_ETFS);
  const failed: string[] = [];

  for (const ticker of tickers) {
    try {
      console.log(`Fetching ${ticker} (${THEMATIC_ETFS[ticker].name})...`);
      const returns = await fetchETFMonthlyReturns(ticker);

      for (const r of returns) {
        allRows.push({
          date: r.date,
          factorName: ticker,
          returnValue: r.returnValue,
          source: "Yahoo Finance",
        });
      }

      console.log(`  ${ticker}: ${returns.length} monthly returns`);

      await new Promise(resolve => setTimeout(resolve, 300));
    } catch (error: any) {
      console.error(`  ${ticker} failed: ${error.message}`);
      failed.push(ticker);
    }
  }

  if (failed.length > 0) {
    console.warn(`Yahoo Finance: ${failed.length}/${tickers.length} tickers failed: ${failed.join(", ")}`);
  }
  console.log(`Yahoo Finance: fetched ${allRows.length} total rows from ${tickers.length - failed.length}/${tickers.length} tickers`);

  return allRows;
}
