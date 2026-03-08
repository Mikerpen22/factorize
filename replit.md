# FactorLens — Institutional Factor Analysis Platform

## Overview
A hedge fund-grade factor analysis web application that allows quantitative researchers and portfolio managers to decompose returns by factor exposure using **real data** from Kenneth French Data Library and FRED API.

## Architecture

### Backend
- **Express.js** server with PostgreSQL database for caching
- Real data fetched from:
  - **Kenneth French Data Library** — Fama-French 5 factors (MKT-RF, SMB, HML, RMW, CMA) + Momentum
  - **FRED API** — Macro indicators (VIX, credit spreads, term premium, CPI, Dollar Index, S&P 500, Treasury yields)
- Data cached in PostgreSQL with 12-hour refresh cycle
- ZIP files from Kenneth French are parsed server-side using `adm-zip`

### Frontend
- React + TypeScript with Tailwind CSS dark theme
- Recharts for all chart visualizations
- Client-side computation engine for OLS regression, rolling statistics, correlation matrices
- 5 interactive views: Dashboard, Regression, Cross-Validation, Backtester, Factor Map

### Data Flow
1. Server fetches data on startup from Kenneth French (ZIP/CSV) and FRED (JSON API)
2. Data is cached in PostgreSQL tables: `factor_returns`, `macro_data`, `data_fetch_log`
3. Frontend fetches from `/api/factors` and `/api/macro` endpoints
4. All statistical computations (regression, correlations, metrics) happen client-side

## Key Files
- `server/french.ts` — Kenneth French Data Library fetcher/parser
- `server/fred.ts` — FRED API client
- `server/routes.ts` — API endpoints
- `server/storage.ts` — Database storage layer
- `client/src/lib/factorEngine.ts` — Client-side computation engine (OLS, stats)
- `client/src/pages/factor-lens.tsx` — Main page with navigation and state
- `client/src/components/factor-dashboard.tsx` — Factor Dashboard view
- `client/src/components/regression-view.tsx` — Time-Series Regression view
- `client/src/components/cross-validation-view.tsx` — Cross-Validation view
- `client/src/components/backtester-view.tsx` — Factor Backtester view
- `client/src/components/factor-map-view.tsx` — Factor Network Graph view

## Educational Tooltips
- `client/src/components/info-tooltip.tsx` — InfoTooltip (standalone icon) and InfoLabel (wraps children + icon) components
- 50+ term glossary covering all financial/statistical terms (Ann. Ret, Sharpe Ratio, R², Alpha, VaR, etc.)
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
