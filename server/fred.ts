const FRED_BASE_URL = "https://api.stlouisfed.org/fred/series/observations";

const FRED_SERIES: Record<string, { id: string; name: string; transform?: "pct_change" | "diff" }> = {
  CREDIT_SPREAD: { id: "BAMLH0A0HYM2", name: "HY Credit Spread" },
  TERM_PREMIUM: { id: "T10Y2Y", name: "10Y-2Y Term Spread" },
  CPI: { id: "CPIAUCSL", name: "CPI", transform: "pct_change" },
  DXY: { id: "DTWEXBGS", name: "Dollar Index", transform: "pct_change" },
  VIX: { id: "VIXCLS", name: "VIX" },
  SP500: { id: "SP500", name: "S&P 500", transform: "pct_change" },
  TREASURY_10Y: { id: "DGS10", name: "10Y Treasury Yield" },
  TREASURY_2Y: { id: "DGS2", name: "2Y Treasury Yield" },
};

interface MacroRow {
  date: string;
  seriesName: string;
  value: number | null;
  source: string;
}

function toMonthlyDate(dateStr: string): string {
  const parts = dateStr.split("-");
  return `${parts[0]}-${parts[1]}-01`;
}

export async function fetchFredSeries(apiKey: string): Promise<MacroRow[]> {
  const allRows: MacroRow[] = [];
  const startDate = "2010-01-01";

  for (const [key, series] of Object.entries(FRED_SERIES)) {
    const frequency = series.transform ? "m" : "m";
    const url = `${FRED_BASE_URL}?series_id=${series.id}&api_key=${apiKey}&file_type=json&observation_start=${startDate}&frequency=${frequency}`;

    console.log(`Fetching FRED series: ${series.id} (${series.name})`);

    try {
      const response = await fetch(url);
      if (!response.ok) {
        console.error(`Failed to fetch FRED ${series.id}: ${response.status}`);
        continue;
      }

      const data = await response.json() as { observations: Array<{ date: string; value: string }> };

      if (!data.observations) {
        console.error(`No observations for FRED ${series.id}`);
        continue;
      }

      const rawValues: { date: string; value: number }[] = [];
      for (const obs of data.observations) {
        if (obs.value === ".") continue;
        const val = parseFloat(obs.value);
        if (isNaN(val)) continue;
        rawValues.push({ date: toMonthlyDate(obs.date), value: val });
      }

      if (series.transform === "pct_change") {
        for (let i = 1; i < rawValues.length; i++) {
          if (rawValues[i - 1].value !== 0) {
            allRows.push({
              date: rawValues[i].date,
              seriesName: key,
              value: (rawValues[i].value - rawValues[i - 1].value) / rawValues[i - 1].value,
              source: "FRED",
            });
          }
        }
      } else {
        for (const rv of rawValues) {
          allRows.push({
            date: rv.date,
            seriesName: key,
            value: rv.value,
            source: "FRED",
          });
        }
      }

      console.log(`Parsed ${rawValues.length} observations for ${key}`);
    } catch (error) {
      console.error(`Error fetching FRED ${series.id}:`, error);
    }
  }

  return allRows;
}

export const FRED_SERIES_INFO = FRED_SERIES;
