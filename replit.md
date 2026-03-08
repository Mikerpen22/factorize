# FactorLens — Institutional Factor Analysis Platform

## Overview
A hedge fund-grade factor analysis web application that allows quantitative researchers and portfolio managers to decompose returns by factor exposure using **real data** from Kenneth French Data Library, FRED API, and Yahoo Finance.

## Architecture

### Backend
- **Express.js** server with PostgreSQL database for caching
- Real data fetched from:
  - **Kenneth French Data Library** — Fama-French 5 factors (MKT-RF, SMB, HML, RMW, CMA) + Momentum
  - **FRED API** — Macro indicators (VIX, credit spreads, term premium, CPI, Dollar Index, S&P 500, Treasury yields)
  - **Yahoo Finance** — 25 thematic ETF factors (semiconductors, SaaS, biotech, clean energy, sectors, commodities, etc.)
- Data cached in PostgreSQL with 4-hour refresh cycle
- In-memory response cache (5-min TTL) avoids DB queries on every client poll
- Gzip compression via `compression` middleware for all API responses
- ZIP files from Kenneth French are parsed server-side using `adm-zip`
- Yahoo Finance data via `yahoo-finance2` npm package (v3)
- Database indexes on `factor_returns(date, factor_name)`, `factor_returns(source)`, `macro_data(date, series_name)`, `macro_data(source)`

### Frontend
- React + TypeScript with Tailwind CSS dark theme
- Recharts for all chart visualizations
- Client-side computation engine for OLS regression, rolling statistics, correlation matrices
- 5 interactive views: Dashboard, Regression, Cross-Validation, Backtester, Factor Map

### Data Flow & Freshness
1. Server fetches data on startup from Kenneth French (ZIP/CSV), FRED (JSON API), and Yahoo Finance (ETF prices)
2. Data is cached in PostgreSQL tables: `factor_returns`, `macro_data`, `data_fetch_log`
3. Cache duration: 4 hours — data auto-refreshes when stale
4. Cold start (empty DB): API blocks until data is fully loaded, so first visitor always gets real data
5. Warm cache: Background refresh triggered on API requests if cache is stale, serving existing data immediately
6. Frontend refetches on window focus + every 5min, stale indicator at 4.5 hours
7. All statistical computations (regression, correlations, metrics) happen client-side

## Key Files
- `server/french.ts` — Kenneth French Data Library fetcher/parser
- `server/fred.ts` — FRED API client
- `server/yahoo.ts` — Yahoo Finance thematic ETF fetcher (25 ETFs, monthly returns)
- `server/routes.ts` — API endpoints + ensureDataFresh() auto-refresh
- `server/storage.ts` — Database storage layer
- `client/src/lib/factorEngine.ts` — Client-side computation engine (OLS, stats) + FACTOR_META for 31 factors
- `client/src/pages/factor-lens.tsx` — Main page with sidebar (grouped factor selector), navigation, state
- `client/src/components/factor-dashboard.tsx` — Factor Dashboard view
- `client/src/components/regression-view.tsx` — Time-Series Regression view
- `client/src/components/cross-validation-view.tsx` — Cross-Validation view
- `client/src/components/backtester-view.tsx` — Factor Backtester view
- `client/src/components/factor-map-view.tsx` — Factor Network Graph view

## Factor Families
- **Fama-French** (6): MKT-RF, SMB, HML, RMW, CMA, MOM — academic long-short factors
- **Technology** (5): SMH, IGV, QQQ, ARKK, BOTZ — semis, SaaS, Nasdaq, innovation, robotics/AI
- **Healthcare** (2): XBI, IBB — biotech equal-weight and large-cap
- **Clean Energy** (4): TAN, ICLN, URA, LIT — solar, clean energy, uranium, lithium
- **Sectors** (7): XLF, KRE, XLI, XLY, XLP, ITA, PAVE — financials, banks, industrials, consumer, defense, infrastructure
- **Commodities** (3): XLE, GDX, SLV — energy, gold miners, silver
- **Alternatives** (2): VNQ, BITO — REITs, bitcoin strategy
- **International** (2): EEM, KWEB — emerging markets, China internet

## Educational Tooltips
- `client/src/components/info-tooltip.tsx` — InfoTooltip (standalone icon) and InfoLabel (wraps children + icon) components
- 110+ term glossary covering all financial/statistical terms, factor family descriptions, and all 31 individual factor descriptions
- Rich factor tooltips on hover: sidebar factor list, dashboard summary cards, regression coefficient table, cross-validation stats table
- Backtester factor selector dropdown shows color dots and full factor names
- Integrated into all 5 views: Dashboard, Regression, Cross-Validation, Backtester, Factor Map
- Dark theme styling matches Bloomberg Terminal aesthetic

## Environment Variables
- `FRED_API_KEY` — FRED API key for macro data
- `DATABASE_URL` — PostgreSQL connection string (auto-configured)

## API Endpoints
- `GET /api/factors` — Factor return data (params: factor, startDate, endDate)
- `GET /api/macro` — Macro indicator data (params: series, startDate, endDate)
- `GET /api/data-status` — Data freshness status
- `POST /api/refresh` — Force data refresh
- `GET /api/fred-series` — FRED series metadata
