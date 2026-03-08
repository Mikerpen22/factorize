import AdmZipModule from "adm-zip";

const AdmZip = (typeof AdmZipModule === 'function'
  ? AdmZipModule
  : (AdmZipModule as any).default || AdmZipModule) as new (data: Buffer) => { getEntries(): Array<{ entryName: string; getData(): Buffer }>; };

const FRENCH_BASE_URL = "https://mba.tuck.dartmouth.edu/pages/faculty/ken.french/ftp";

const FRENCH_FILES: Record<string, string> = {
  "FF5": "F-F_Research_Data_5_Factors_2x3_CSV.zip",
  "MOM": "F-F_Momentum_Factor_CSV.zip",
};

interface FactorRow {
  date: string;
  factorName: string;
  returnValue: number;
  source: string;
}

function parseMonthlyDate(yyyymm: string): string | null {
  const trimmed = yyyymm.trim();
  if (trimmed.length !== 6) return null;
  const year = parseInt(trimmed.substring(0, 4));
  const month = parseInt(trimmed.substring(4, 6));
  if (isNaN(year) || isNaN(month) || month < 1 || month > 12 || year < 1900) return null;
  return `${year}-${String(month).padStart(2, "0")}-01`;
}

function parseFrenchCSV(csvText: string, factorNames: string[]): FactorRow[] {
  const rows: FactorRow[] = [];
  const lines = csvText.split("\n");

  let headerFound = false;
  let columnNames: string[] = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) {
      if (headerFound) break;
      continue;
    }

    if (!headerFound) {
      const parts = line.split(",").map(s => s.trim());
      if (parts.length >= 2 && (parts[1] === "Mkt-RF" || parts[1] === "Mom" || parts[1] === "MOM")) {
        headerFound = true;
        columnNames = parts.slice(1);
        continue;
      }
      continue;
    }

    const parts = line.split(",").map(s => s.trim());
    if (parts.length < 2) continue;

    const dateStr = parseMonthlyDate(parts[0]);
    if (!dateStr) continue;

    for (let j = 1; j < parts.length && j <= columnNames.length; j++) {
      const val = parseFloat(parts[j]);
      if (isNaN(val)) continue;

      let factorName = columnNames[j - 1];
      if (factorName === "Mkt-RF") factorName = "MKT_RF";
      else if (factorName === "Mom" || factorName === "MOM") factorName = "MOM";
      else factorName = factorName.toUpperCase();

      if (factorName === "RF") continue;

      rows.push({
        date: dateStr,
        factorName,
        returnValue: val / 100,
        source: "Kenneth French",
      });
    }
  }

  return rows;
}

export async function fetchFrenchFactors(): Promise<FactorRow[]> {
  const allRows: FactorRow[] = [];

  for (const [key, filename] of Object.entries(FRENCH_FILES)) {
    const url = `${FRENCH_BASE_URL}/${filename}`;
    console.log(`Fetching Kenneth French data: ${url}`);

    try {
      const response = await fetch(url);
      if (!response.ok) {
        console.error(`Failed to fetch ${filename}: ${response.status}`);
        continue;
      }

      const buffer = await response.arrayBuffer();
      const zip = new AdmZip(Buffer.from(buffer));
      const entries = zip.getEntries();

      for (const entry of entries) {
        if (entry.entryName.endsWith(".CSV") || entry.entryName.endsWith(".csv")) {
          const csvText = entry.getData().toString("utf8");
          const factorNames = key === "FF5"
            ? ["MKT_RF", "SMB", "HML", "RMW", "CMA"]
            : ["MOM"];
          const rows = parseFrenchCSV(csvText, factorNames);
          allRows.push(...rows);
          console.log(`Parsed ${rows.length} rows from ${entry.entryName}`);
        }
      }
    } catch (error) {
      console.error(`Error fetching ${filename}:`, error);
    }
  }

  return allRows;
}
