export interface FactorReturnRow {
  date: string;
  factorName: string;
  returnValue: number;
  source: string;
}

export interface MacroDataRow {
  date: string;
  seriesName: string;
  value: number | null;
  source: string;
}

export interface PortfolioHolding {
  ticker: string;
  weight: number;
}

export const FACTOR_META: Record<string, { name: string; family: string; description: string; color: string }> = {
  MKT_RF: { name: "Market Beta", family: "Fama-French", description: "Market excess return over risk-free rate (CRSP value-weighted)", color: "#3B82F6" },
  SMB: { name: "Size (SMB)", family: "Fama-French", description: "Small Minus Big — return spread between small and large cap stocks", color: "#8B5CF6" },
  HML: { name: "Value (HML)", family: "Fama-French", description: "High Minus Low — return spread between value and growth stocks (B/P)", color: "#F59E0B" },
  RMW: { name: "Profitability (RMW)", family: "Fama-French", description: "Robust Minus Weak — return spread by operating profitability", color: "#10B981" },
  CMA: { name: "Investment (CMA)", family: "Fama-French", description: "Conservative Minus Aggressive — return spread by investment intensity", color: "#EF4444" },
  MOM: { name: "Momentum (MOM)", family: "Fama-French", description: "Up Minus Down — 12-1 month momentum factor return", color: "#EC4899" },
  SMH: { name: "Semiconductors", family: "Technology", description: "VanEck Semiconductor ETF — tracks MVIS US Listed Semiconductor 25 Index (NVDA, TSM, AVGO, AMD)", color: "#06B6D4" },
  IGV: { name: "Software / SaaS", family: "Technology", description: "iShares Expanded Tech-Software ETF — US software companies (MSFT, CRM, ADBE, ORCL)", color: "#14B8A6" },
  QQQ: { name: "Nasdaq 100", family: "Technology", description: "Invesco QQQ — 100 largest non-financial Nasdaq companies, tech-heavy benchmark", color: "#6366F1" },
  ARKK: { name: "Disruptive Innovation", family: "Technology", description: "ARK Innovation ETF — actively managed, targets genomics, fintech, next-gen internet, autonomous tech", color: "#A855F7" },
  BOTZ: { name: "Robotics & AI", family: "Technology", description: "Global X Robotics & AI ETF — companies in robotics, automation, and artificial intelligence", color: "#818CF8" },
  XBI: { name: "Biotech", family: "Healthcare", description: "SPDR S&P Biotech ETF — equal-weighted US biotechnology stocks, high-beta healthcare exposure", color: "#F472B6" },
  IBB: { name: "Biotech (Large Cap)", family: "Healthcare", description: "iShares Biotech ETF — cap-weighted biotech, tilts toward large-cap names (AMGN, GILD, VRTX)", color: "#E879F9" },
  XLE: { name: "Energy", family: "Commodities", description: "Energy Select SPDR — US energy sector (XOM, CVX), tracks oil & gas prices", color: "#F97316" },
  TAN: { name: "Solar Energy", family: "Clean Energy", description: "Invesco Solar ETF — global solar energy companies across the solar value chain", color: "#FBBF24" },
  ICLN: { name: "Clean Energy", family: "Clean Energy", description: "iShares Global Clean Energy ETF — wind, solar, and other clean energy producers worldwide", color: "#34D399" },
  URA: { name: "Uranium / Nuclear", family: "Clean Energy", description: "Global X Uranium ETF — uranium miners, nuclear components, and fuel cycle companies", color: "#4ADE80" },
  LIT: { name: "Lithium & Battery", family: "Clean Energy", description: "Global X Lithium & Battery ETF — full lithium cycle from mining to battery production and EVs", color: "#22D3EE" },
  XLF: { name: "Financials", family: "Sectors", description: "Financial Select SPDR — US financials (JPM, BRK.B, V), sensitive to interest rates and credit", color: "#FB923C" },
  KRE: { name: "Regional Banks", family: "Sectors", description: "SPDR S&P Regional Banking ETF — US regional bank stocks, high rate sensitivity", color: "#FDBA74" },
  XLI: { name: "Industrials", family: "Sectors", description: "Industrial Select SPDR — US industrials (GE, CAT, UNP), cyclical economic exposure", color: "#A3A3A3" },
  XLY: { name: "Consumer Disc.", family: "Sectors", description: "Consumer Discretionary SPDR — cyclical consumer stocks (AMZN, TSLA, HD)", color: "#FB7185" },
  XLP: { name: "Consumer Staples", family: "Sectors", description: "Consumer Staples SPDR — defensive consumer names (PG, KO, PEP), low-beta", color: "#86EFAC" },
  ITA: { name: "Aerospace & Defense", family: "Sectors", description: "iShares US Aerospace & Defense ETF — defense contractors and aerospace manufacturers", color: "#94A3B8" },
  PAVE: { name: "Infrastructure", family: "Sectors", description: "Global X US Infrastructure ETF — companies benefiting from infrastructure development", color: "#D4D4D8" },
  GDX: { name: "Gold Miners", family: "Commodities", description: "VanEck Gold Miners ETF — global gold mining companies, leveraged gold exposure", color: "#FCD34D" },
  SLV: { name: "Silver", family: "Commodities", description: "iShares Silver Trust — tracks the price of silver bullion, industrial metal + monetary asset", color: "#CBD5E1" },
  VNQ: { name: "Real Estate (REITs)", family: "Alternatives", description: "Vanguard Real Estate ETF — US REITs across property types, rate-sensitive income play", color: "#C084FC" },
  EEM: { name: "Emerging Markets", family: "International", description: "iShares MSCI Emerging Markets ETF — broad EM equity exposure (China, India, Taiwan, Korea)", color: "#2DD4BF" },
  KWEB: { name: "China Internet", family: "International", description: "KraneShares CSI China Internet ETF — Chinese tech/internet companies (BABA, JD, PDD)", color: "#F43F5E" },
  BITO: { name: "Bitcoin Strategy", family: "Alternatives", description: "ProShares Bitcoin Strategy ETF — bitcoin futures-based, tracks BTC price moves", color: "#F59E0B" },
};

export const MACRO_META: Record<string, { name: string; unit: string; description: string }> = {
  CREDIT_SPREAD: { name: "HY Credit Spread", unit: "%", description: "ICE BofA US High Yield Option-Adjusted Spread" },
  TERM_PREMIUM: { name: "Term Premium (10Y-2Y)", unit: "%", description: "10-Year minus 2-Year Treasury constant maturity spread" },
  CPI: { name: "CPI Change", unit: "%", description: "Consumer Price Index month-over-month percent change" },
  DXY: { name: "Dollar Index Change", unit: "%", description: "Trade Weighted U.S. Dollar Index change" },
  VIX: { name: "VIX", unit: "pts", description: "CBOE Volatility Index level" },
  SP500: { name: "S&P 500 Return", unit: "%", description: "S&P 500 Index month-over-month return" },
  TREASURY_10Y: { name: "10Y Treasury", unit: "%", description: "10-Year Treasury Constant Maturity Rate" },
  TREASURY_2Y: { name: "2Y Treasury", unit: "%", description: "2-Year Treasury Constant Maturity Rate" },
};

export const PRESET_PORTFOLIOS: Record<string, PortfolioHolding[]> = {
  "US Equity Growth": [
    { ticker: "AAPL", weight: 0.20 },
    { ticker: "MSFT", weight: 0.20 },
    { ticker: "GOOGL", weight: 0.15 },
    { ticker: "AMZN", weight: 0.15 },
    { ticker: "META", weight: 0.10 },
    { ticker: "NVDA", weight: 0.20 },
  ],
  "Value Tilt": [
    { ticker: "BRK.B", weight: 0.20 },
    { ticker: "JPM", weight: 0.15 },
    { ticker: "JNJ", weight: 0.15 },
    { ticker: "XOM", weight: 0.15 },
    { ticker: "PG", weight: 0.15 },
    { ticker: "CVX", weight: 0.20 },
  ],
  "Quality Factor": [
    { ticker: "MSFT", weight: 0.18 },
    { ticker: "AAPL", weight: 0.18 },
    { ticker: "V", weight: 0.14 },
    { ticker: "MA", weight: 0.14 },
    { ticker: "UNH", weight: 0.18 },
    { ticker: "HD", weight: 0.18 },
  ],
  "Balanced 60/40": [
    { ticker: "SPY", weight: 0.60 },
    { ticker: "TLT", weight: 0.40 },
  ],
};

export function pivotFactorData(rows: FactorReturnRow[]): { dates: string[]; matrix: Record<string, (number | null)[]> } {
  const byFactor: Record<string, Record<string, number>> = {};

  for (const row of rows) {
    if (!byFactor[row.factorName]) byFactor[row.factorName] = {};
    byFactor[row.factorName][row.date] = row.returnValue;
  }

  const factors = Object.keys(byFactor);
  const allDateSets = factors.map(f => new Set(Object.keys(byFactor[f])));
  let commonDates: Set<string>;
  if (allDateSets.length > 0) {
    commonDates = new Set(allDateSets[0]);
    for (let i = 1; i < allDateSets.length; i++) {
      for (const d of commonDates) {
        if (!allDateSets[i].has(d)) commonDates.delete(d);
      }
    }
  } else {
    commonDates = new Set();
  }

  const dates = Array.from(commonDates).sort();
  const matrix: Record<string, (number | null)[]> = {};

  for (const factor of factors) {
    matrix[factor] = dates.map(d => byFactor[factor][d] ?? null);
  }

  return { dates, matrix };
}

export function getValidPairs(a: (number | null)[], b: (number | null)[]): { aClean: number[]; bClean: number[] } {
  const aClean: number[] = [];
  const bClean: number[] = [];
  const len = Math.min(a.length, b.length);
  for (let i = 0; i < len; i++) {
    if (a[i] !== null && b[i] !== null) {
      aClean.push(a[i]!);
      bClean.push(b[i]!);
    }
  }
  return { aClean, bClean };
}

export function filterNulls(arr: (number | null)[]): number[] {
  return arr.filter((v): v is number => v !== null);
}

export function computeRollingStats(values: number[], window: number) {
  const result: { mean: number; vol: number; sharpe: number }[] = [];
  for (let i = window - 1; i < values.length; i++) {
    const slice = values.slice(i - window + 1, i + 1);
    const mean = slice.reduce((a, b) => a + b, 0) / slice.length;
    const variance = slice.reduce((a, b) => a + (b - mean) ** 2, 0) / (slice.length - 1);
    const vol = Math.sqrt(variance);
    const annMean = mean * 12;
    const annVol = vol * Math.sqrt(12);
    const sharpe = annVol > 0 ? annMean / annVol : 0;
    result.push({ mean: annMean, vol: annVol, sharpe });
  }
  return result;
}

export interface RegressionResult {
  coefficients: number[];
  tStats: number[];
  pValues: number[];
  rSquared: number;
  adjRSquared: number;
  alpha: number;
  alphaTStat: number;
  residuals: number[];
  standardErrors: number[];
}

export function olsRegression(y: number[], X: number[][]): RegressionResult {
  const n = y.length;
  const k = X[0]?.length ?? 0;

  if (n < k + 2 || k === 0) {
    return {
      coefficients: Array(k + 1).fill(0),
      tStats: Array(k + 1).fill(0),
      pValues: Array(k + 1).fill(1),
      rSquared: 0,
      adjRSquared: 0,
      alpha: 0,
      alphaTStat: 0,
      residuals: Array(n).fill(0),
      standardErrors: Array(k + 1).fill(0),
    };
  }

  const Xa: number[][] = X.map(row => [1, ...row]);
  const p = k + 1;

  const XtX: number[][] = Array.from({ length: p }, () => Array(p).fill(0));
  const Xty: number[] = Array(p).fill(0);

  for (let i = 0; i < n; i++) {
    for (let j = 0; j < p; j++) {
      Xty[j] += Xa[i][j] * y[i];
      for (let l = 0; l < p; l++) {
        XtX[j][l] += Xa[i][j] * Xa[i][l];
      }
    }
  }

  const inv = invertMatrix(XtX);
  if (!inv) {
    return {
      coefficients: Array(p).fill(0),
      tStats: Array(p).fill(0),
      pValues: Array(p).fill(1),
      rSquared: 0,
      adjRSquared: 0,
      alpha: 0,
      alphaTStat: 0,
      residuals: Array(n).fill(0),
      standardErrors: Array(p).fill(0),
    };
  }

  const beta: number[] = Array(p).fill(0);
  for (let j = 0; j < p; j++) {
    for (let l = 0; l < p; l++) {
      beta[j] += inv[j][l] * Xty[l];
    }
  }

  const residuals: number[] = [];
  let sse = 0;
  const yMean = y.reduce((a, b) => a + b, 0) / n;
  let sst = 0;

  for (let i = 0; i < n; i++) {
    let predicted = 0;
    for (let j = 0; j < p; j++) {
      predicted += Xa[i][j] * beta[j];
    }
    const resid = y[i] - predicted;
    residuals.push(resid);
    sse += resid * resid;
    sst += (y[i] - yMean) ** 2;
  }

  const rSquared = sst > 0 ? 1 - sse / sst : 0;
  const adjRSquared = n > p ? 1 - ((1 - rSquared) * (n - 1)) / (n - p) : 0;

  const s2 = sse / (n - p);
  const standardErrors: number[] = [];
  const tStats: number[] = [];
  const pValues: number[] = [];

  for (let j = 0; j < p; j++) {
    const se = Math.sqrt(Math.abs(s2 * inv[j][j]));
    standardErrors.push(se);
    const t = se > 0 ? beta[j] / se : 0;
    tStats.push(t);
    pValues.push(tStatToPValue(t, n - p));
  }

  return {
    coefficients: beta,
    tStats,
    pValues,
    rSquared,
    adjRSquared,
    alpha: beta[0] * 12,
    alphaTStat: tStats[0],
    residuals,
    standardErrors,
  };
}

function invertMatrix(m: number[][]): number[][] | null {
  const n = m.length;
  const aug: number[][] = m.map((row, i) => {
    const augRow = [...row];
    for (let j = 0; j < n; j++) augRow.push(i === j ? 1 : 0);
    return augRow;
  });

  for (let col = 0; col < n; col++) {
    let maxRow = col;
    for (let row = col + 1; row < n; row++) {
      if (Math.abs(aug[row][col]) > Math.abs(aug[maxRow][col])) maxRow = row;
    }
    [aug[col], aug[maxRow]] = [aug[maxRow], aug[col]];

    if (Math.abs(aug[col][col]) < 1e-12) return null;

    const pivot = aug[col][col];
    for (let j = 0; j < 2 * n; j++) aug[col][j] /= pivot;

    for (let row = 0; row < n; row++) {
      if (row === col) continue;
      const factor = aug[row][col];
      for (let j = 0; j < 2 * n; j++) aug[row][j] -= factor * aug[col][j];
    }
  }

  return aug.map(row => row.slice(n));
}

function tStatToPValue(t: number, df: number): number {
  if (df <= 0) return 1;
  const x = df / (df + t * t);
  return incompleteBeta(x, df / 2, 0.5);
}

function incompleteBeta(x: number, a: number, b: number): number {
  if (x <= 0) return 1;
  if (x >= 1) return 0;

  const lnBeta = lgamma(a) + lgamma(b) - lgamma(a + b);
  const front = Math.exp(Math.log(x) * a + Math.log(1 - x) * b - lnBeta);

  let sum = 0;
  let term = 1;
  for (let i = 0; i < 200; i++) {
    sum += term;
    term *= (a + i) * x / (a + b + i);
    term /= (i + 1);
    if (Math.abs(term) < 1e-12) break;
  }

  const result = front * sum / a;
  return Math.min(1, Math.max(0, result));
}

function lgamma(x: number): number {
  const c = [76.18009172947146, -86.50532032941677, 24.01409824083091,
    -1.231739572450155, 0.001208650973866179, -0.000005395239384953];
  let y = x;
  let tmp = x + 5.5;
  tmp -= (x + 0.5) * Math.log(tmp);
  let ser = 1.000000000190015;
  for (let j = 0; j < 6; j++) {
    y += 1;
    ser += c[j] / y;
  }
  return -tmp + Math.log(2.5066282746310005 * ser / x);
}

export function computeRollingRegression(
  y: number[],
  X: number[][],
  window: number,
  dates: string[]
) {
  const results: Array<{
    date: string;
    rSquared: number;
    alpha: number;
    alphaTStat: number;
    coefficients: number[];
    tStats: number[];
    pValues: number[];
  }> = [];

  for (let i = window - 1; i < y.length; i++) {
    const ySlice = y.slice(i - window + 1, i + 1);
    const xSlice = X.slice(i - window + 1, i + 1);
    const reg = olsRegression(ySlice, xSlice);
    results.push({
      date: dates[i],
      rSquared: reg.rSquared,
      alpha: reg.alpha,
      alphaTStat: reg.alphaTStat,
      coefficients: reg.coefficients.slice(1),
      tStats: reg.tStats.slice(1),
      pValues: reg.pValues.slice(1),
    });
  }

  return results;
}

export function computeCumulativeReturns(returns: number[]): number[] {
  const cum: number[] = [];
  let v = 1;
  for (const r of returns) {
    v *= (1 + r);
    cum.push(v);
  }
  return cum;
}

export function computeMaxDrawdown(cumReturns: number[]): { maxDrawdown: number; peakIdx: number; troughIdx: number; duration: number } {
  let peak = cumReturns[0];
  let peakIdx = 0;
  let maxDD = 0;
  let bestPeakIdx = 0;
  let bestTroughIdx = 0;

  for (let i = 1; i < cumReturns.length; i++) {
    if (cumReturns[i] > peak) {
      peak = cumReturns[i];
      peakIdx = i;
    }
    const dd = (peak - cumReturns[i]) / peak;
    if (dd > maxDD) {
      maxDD = dd;
      bestPeakIdx = peakIdx;
      bestTroughIdx = i;
    }
  }

  return { maxDrawdown: maxDD, peakIdx: bestPeakIdx, troughIdx: bestTroughIdx, duration: bestTroughIdx - bestPeakIdx };
}

export function computePortfolioMetrics(returns: number[]) {
  const n = returns.length;
  if (n === 0) return null;

  const mean = returns.reduce((a, b) => a + b, 0) / n;
  const variance = returns.reduce((a, b) => a + (b - mean) ** 2, 0) / (n - 1);
  const vol = Math.sqrt(variance);
  const annReturn = mean * 12;
  const annVol = vol * Math.sqrt(12);
  const sharpe = annVol > 0 ? annReturn / annVol : 0;

  const downside = returns.filter(r => r < 0);
  const downsideVar = downside.length > 0
    ? downside.reduce((a, b) => a + b * b, 0) / downside.length
    : 0;
  const downsideVol = Math.sqrt(downsideVar) * Math.sqrt(12);
  const sortino = downsideVol > 0 ? annReturn / downsideVol : 0;

  const cum = computeCumulativeReturns(returns);
  const { maxDrawdown, duration } = computeMaxDrawdown(cum);
  const calmar = maxDrawdown > 0 ? annReturn / maxDrawdown : 0;

  const m3 = returns.reduce((a, b) => a + (b - mean) ** 3, 0) / n;
  const skewness = vol > 0 ? m3 / (vol ** 3) : 0;

  const m4 = returns.reduce((a, b) => a + (b - mean) ** 4, 0) / n;
  const kurtosis = vol > 0 ? m4 / (vol ** 4) - 3 : 0;

  const sorted = [...returns].sort((a, b) => a - b);
  const var95Idx = Math.floor(n * 0.05);
  const var95 = sorted[var95Idx] ?? 0;
  const cvar95 = sorted.slice(0, var95Idx + 1).reduce((a, b) => a + b, 0) / (var95Idx + 1);

  return {
    annReturn,
    annVol,
    sharpe,
    sortino,
    calmar,
    maxDrawdown,
    drawdownDuration: duration,
    skewness,
    kurtosis,
    var95,
    cvar95,
    cumReturns: cum,
  };
}

export function computeCorrelationMatrix(matrix: Record<string, (number | null)[]>, factors: string[]): number[][] {
  const n = factors.length;
  const corr: number[][] = Array.from({ length: n }, () => Array(n).fill(0));

  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      if (i === j) { corr[i][j] = 1; continue; }
      const { aClean: a, bClean: b } = getValidPairs(
        matrix[factors[i]] || [],
        matrix[factors[j]] || []
      );
      const len = a.length;
      if (len < 3) { corr[i][j] = 0; continue; }
      const ma = a.reduce((s, v) => s + v, 0) / len;
      const mb = b.reduce((s, v) => s + v, 0) / len;
      let cov = 0, va = 0, vb = 0;
      for (let k = 0; k < len; k++) {
        cov += (a[k] - ma) * (b[k] - mb);
        va += (a[k] - ma) ** 2;
        vb += (b[k] - mb) ** 2;
      }
      corr[i][j] = (va > 0 && vb > 0) ? cov / Math.sqrt(va * vb) : 0;
    }
  }

  return corr;
}

export function getVIXRegime(vixValue: number): string {
  if (vixValue < 15) return "Low (<15)";
  if (vixValue <= 25) return "Medium (15-25)";
  return "High (>25)";
}
