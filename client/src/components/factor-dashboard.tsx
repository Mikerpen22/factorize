import { useMemo, memo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, ResponsiveContainer,
  Tooltip as RechartsTooltip, Cell, PieChart, Pie, LineChart, Line, Legend,
} from "recharts";
import {
  FACTOR_META, type PortfolioHolding, computeRollingStats, filterNulls,
} from "@/lib/factorEngine";
import { InfoTooltip, InfoLabel, EducationalHint } from "@/components/info-tooltip";

interface Props {
  data: { dates: string[]; matrix: Record<string, (number | null)[]> };
  macroData: any[];
  selectedFactors: string[];
  portfolio: PortfolioHolding[];
}

const HEATMAP_COLORS = [
  "#1e3a5f", "#1a4a7a", "#1a5a9a", "#2563eb",
  "#60a5fa", "#93c5fd", "#dbeafe",
  "#fefce8", "#fef08a", "#fde047",
  "#f59e0b", "#d97706", "#b45309", "#92400e"
];

function getHeatmapColor(zScore: number): string {
  const clamped = Math.max(-3, Math.min(3, zScore));
  const idx = Math.round(((clamped + 3) / 6) * (HEATMAP_COLORS.length - 1));
  return HEATMAP_COLORS[idx];
}

export const FactorDashboard = memo(function FactorDashboard({ data, macroData, selectedFactors, portfolio }: Props) {
  const waterfallData = useMemo(() => {
    if (data.dates.length === 0) return [];

    const lastIdx = data.dates.length - 1;
    return selectedFactors
      .filter(f => data.matrix[f])
      .map(f => {
        const returns = filterNulls(data.matrix[f]);
        const lastReturn = returns[lastIdx] || 0;
        const meta = FACTOR_META[f];
        return {
          factor: f.replace("_", "-"),
          return: lastReturn * 100,
          color: lastReturn >= 0 ? "#10B981" : "#EF4444",
          fill: lastReturn >= 0 ? "#10B981" : "#EF4444",
        };
      })
      .sort((a, b) => b.return - a.return);
  }, [data, selectedFactors]);

  const heatmapData = useMemo(() => {
    if (data.dates.length < 12) return [];

    const windowSize = 12;
    const numWindows = Math.min(20, Math.floor(data.dates.length / windowSize));
    const rows: Array<{ date: string; values: Record<string, number> }> = [];

    for (let w = 0; w < numWindows; w++) {
      const endIdx = data.dates.length - 1 - w * Math.floor(data.dates.length / numWindows);
      const startIdx = Math.max(0, endIdx - windowSize + 1);
      const date = data.dates[endIdx]?.slice(0, 7) || "";

      const values: Record<string, number> = {};
      for (const f of selectedFactors) {
        if (!data.matrix[f]) continue;
        const slice = filterNulls(data.matrix[f].slice(startIdx, endIdx + 1));
        const mean = slice.reduce((a, b) => a + b, 0) / slice.length;
        const std = Math.sqrt(slice.reduce((a, b) => a + (b - mean) ** 2, 0) / slice.length);
        values[f] = std > 0 ? mean / std : 0;
      }
      rows.push({ date, values });
    }

    return rows.reverse();
  }, [data, selectedFactors]);

  const varianceDecomp = useMemo(() => {
    const result: Array<{ name: string; value: number; color: string }> = [];
    let total = 0;

    for (const f of selectedFactors) {
      if (!data.matrix[f] || data.matrix[f].length < 2) continue;
      const returns = filterNulls(data.matrix[f]);
      const mean = returns.reduce((a, b) => a + b, 0) / returns.length;
      const variance = returns.reduce((a, b) => a + (b - mean) ** 2, 0) / (returns.length - 1);
      total += variance;
      result.push({
        name: f.replace("_", "-"),
        value: variance,
        color: FACTOR_META[f]?.color || "#666",
      });
    }

    return result.map(r => ({ ...r, value: total > 0 ? (r.value / total) * 100 : 0 }));
  }, [data, selectedFactors]);

  const factorSummary = useMemo(() => {
    return selectedFactors
      .filter(f => data.matrix[f] && data.matrix[f].length >= 12)
      .map(f => {
        const returns = filterNulls(data.matrix[f]);
        const stats = computeRollingStats(returns, returns.length);
        const latest = stats[stats.length - 1];
        const lastMonth = returns[returns.length - 1] || 0;
        const ytdReturns = returns.slice(-12);
        const ytdReturn = ytdReturns.reduce((a, b) => a + b, 0);

        return {
          factor: f,
          name: FACTOR_META[f]?.name || f,
          color: FACTOR_META[f]?.color || "#666",
          lastMonth: lastMonth * 100,
          ytdReturn: ytdReturn * 100,
          annReturn: (latest?.mean || 0) * 100,
          annVol: (latest?.vol || 0) * 100,
          sharpe: latest?.sharpe || 0,
          observations: returns.length,
        };
      });
  }, [data, selectedFactors]);

  const cumulativeData = useMemo(() => {
    if (data.dates.length === 0) return [];
    const result: Array<Record<string, any>> = [];
    const cumValues: Record<string, number> = {};

    for (const f of selectedFactors) {
      cumValues[f] = 1;
    }

    for (let i = 0; i < data.dates.length; i++) {
      const row: Record<string, any> = { date: data.dates[i].slice(0, 7) };
      for (const f of selectedFactors) {
        if (!data.matrix[f]) continue;
        cumValues[f] *= (1 + (data.matrix[f][i] ?? 0));
        row[f] = (cumValues[f] - 1) * 100;
      }
      if (i % Math.max(1, Math.floor(data.dates.length / 200)) === 0 || i === data.dates.length - 1) {
        result.push(row);
      }
    }
    return result;
  }, [data, selectedFactors]);

  const lastDate = data.dates[data.dates.length - 1] || "";

  return (
    <div className="space-y-4">
      <EducationalHint storageKey="dashboard-intro" icon="lightbulb">
        Each card below represents a <strong>risk factor</strong> — a systematic driver of returns. Green numbers mean the factor gained value; red means it lost. Hover over any <span className="text-blue-400">&#9432;</span> icon for a definition. Use the sidebar to add thematic ETF factors like semiconductors (SMH) or clean energy (TAN).
      </EducationalHint>
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-2">
        {factorSummary.map(fs => (
          <Card key={fs.factor} className="bg-card" data-testid={`card-factor-${fs.factor}`}>
            <CardContent className="p-3">
              <Tooltip delayDuration={200}>
                <TooltipTrigger asChild>
                  <div className="flex items-center gap-1.5 mb-2 cursor-help">
                    <div className="w-2 h-2 rounded-full" style={{ backgroundColor: fs.color }} />
                    <span className="text-[10px] font-medium text-muted-foreground">{fs.name}</span>
                  </div>
                </TooltipTrigger>
                <TooltipContent
                  side="bottom"
                  className="max-w-xs text-xs leading-relaxed bg-[hsl(220,18%,10%)] border-[hsl(220,14%,20%)] text-[hsl(210,20%,85%)] p-3"
                >
                  <div className="font-medium text-blue-400 mb-1">{fs.name}</div>
                  <div>{FACTOR_META[fs.factor]?.description || "No description available."}</div>
                </TooltipContent>
              </Tooltip>
              <div className="font-mono-nums text-lg font-semibold" style={{ color: fs.lastMonth >= 0 ? "#10B981" : "#EF4444" }}>
                {fs.lastMonth >= 0 ? "+" : ""}{fs.lastMonth.toFixed(2)}%
              </div>
              <div className="text-[10px] text-muted-foreground mt-1"><InfoLabel term="Last Month Return" side="bottom"><span>Last month</span></InfoLabel></div>
              <div className="grid grid-cols-2 gap-x-2 mt-2 text-[10px]">
                <div className="flex items-center gap-0.5">
                  <InfoLabel term="Ann. Ret" side="bottom"><span className="text-muted-foreground">Ann. Ret:</span></InfoLabel>
                  <span className="font-mono-nums ml-0.5" style={{ color: fs.annReturn >= 0 ? "#10B981" : "#EF4444" }}>
                    {fs.annReturn.toFixed(1)}%
                  </span>
                </div>
                <div className="flex items-center gap-0.5">
                  <InfoLabel term="Vol" side="bottom"><span className="text-muted-foreground">Vol:</span></InfoLabel>
                  <span className="font-mono-nums ml-0.5 text-foreground">{fs.annVol.toFixed(1)}%</span>
                </div>
                <div className="flex items-center gap-0.5">
                  <InfoLabel term="Sharpe" side="bottom"><span className="text-muted-foreground">Sharpe:</span></InfoLabel>
                  <span className="font-mono-nums ml-0.5 text-foreground">{fs.sharpe.toFixed(2)}</span>
                </div>
                <div className="flex items-center gap-0.5">
                  <InfoLabel term="N" side="bottom"><span className="text-muted-foreground">N:</span></InfoLabel>
                  <span className="font-mono-nums ml-0.5 text-foreground">{fs.observations}</span>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card className="bg-card" data-testid="chart-waterfall">
          <CardHeader className="pb-2 pt-3 px-4">
            <CardTitle className="text-sm font-medium flex items-center justify-between gap-2">
              <InfoLabel term="Factor Return Attribution" side="bottom"><span>Factor Return Attribution — {lastDate.slice(0, 7)}</span></InfoLabel>
              <Badge variant="secondary" className="text-[10px] font-mono-nums">Latest Month</Badge>
            </CardTitle>
          </CardHeader>
          <CardContent className="px-2 pb-3">
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={waterfallData} margin={{ top: 5, right: 10, left: 0, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(220,14%,16%)" />
                <XAxis dataKey="factor" tick={{ fontSize: 10, fill: "hsl(220,10%,55%)" }} />
                <YAxis tick={{ fontSize: 10, fill: "hsl(220,10%,55%)" }} tickFormatter={v => `${v.toFixed(1)}%`} />
                <RechartsTooltip
                  contentStyle={{ backgroundColor: "hsl(220,18%,10%)", border: "1px solid hsl(220,14%,16%)", borderRadius: 6, fontSize: 11 }}
                  formatter={(value: number) => [`${value.toFixed(3)}%`, "Return"]}
                  labelStyle={{ color: "hsl(210,20%,92%)" }}
                />
                <Bar dataKey="return" radius={[3, 3, 0, 0]}>
                  {waterfallData.map((entry, index) => (
                    <Cell key={index} fill={entry.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="bg-card" data-testid="chart-variance">
          <CardHeader className="pb-2 pt-3 px-4">
            <CardTitle className="text-sm font-medium flex items-center justify-between gap-2">
              <InfoLabel term="Active Risk Decomposition" side="bottom"><span>Active Risk Decomposition</span></InfoLabel>
              <InfoLabel term="% of Variance" side="bottom"><Badge variant="secondary" className="text-[10px] font-mono-nums">% of Variance</Badge></InfoLabel>
            </CardTitle>
          </CardHeader>
          <CardContent className="px-2 pb-3">
            <div className="flex items-center">
              <ResponsiveContainer width="50%" height={220}>
                <PieChart>
                  <Pie
                    data={varianceDecomp}
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={85}
                    dataKey="value"
                    paddingAngle={2}
                  >
                    {varianceDecomp.map((entry, index) => (
                      <Cell key={index} fill={entry.color} />
                    ))}
                  </Pie>
                  <RechartsTooltip
                    contentStyle={{ backgroundColor: "hsl(220,18%,10%)", border: "1px solid hsl(220,14%,16%)", borderRadius: 6, fontSize: 11 }}
                    formatter={(value: number) => [`${value.toFixed(1)}%`, "Variance Share"]}
                    labelStyle={{ color: "hsl(210,20%,92%)" }}
                  />
                </PieChart>
              </ResponsiveContainer>
              <div className="flex-1 space-y-1.5">
                {varianceDecomp.map(v => (
                  <div key={v.name} className="flex items-center gap-2 text-[11px]">
                    <div className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: v.color }} />
                    <span className="text-muted-foreground flex-1">{v.name}</span>
                    <span className="font-mono-nums text-foreground">{v.value.toFixed(1)}%</span>
                  </div>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="bg-card" data-testid="chart-cumulative">
        <CardHeader className="pb-2 pt-3 px-4">
          <CardTitle className="text-sm font-medium flex items-center justify-between gap-2">
            <InfoLabel term="Cumulative Factor Returns"><span>Cumulative Factor Returns</span></InfoLabel>
            <Badge variant="secondary" className="text-[10px] font-mono-nums">{data.dates.length} months</Badge>
          </CardTitle>
        </CardHeader>
        <CardContent className="px-2 pb-3">
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={cumulativeData} margin={{ top: 5, right: 10, left: 0, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(220,14%,16%)" />
              <XAxis
                dataKey="date"
                tick={{ fontSize: 9, fill: "hsl(220,10%,55%)" }}
                interval="preserveStartEnd"
              />
              <YAxis
                tick={{ fontSize: 10, fill: "hsl(220,10%,55%)" }}
                tickFormatter={v => `${v.toFixed(0)}%`}
              />
              <RechartsTooltip
                contentStyle={{ backgroundColor: "hsl(220,18%,10%)", border: "1px solid hsl(220,14%,16%)", borderRadius: 6, fontSize: 11 }}
                formatter={(value: number) => [`${value.toFixed(2)}%`, ""]}
                labelStyle={{ color: "hsl(210,20%,92%)" }}
              />
              <Legend
                wrapperStyle={{ fontSize: 10, color: "hsl(220,10%,55%)" }}
              />
              {selectedFactors.map(f => (
                data.matrix[f] && (
                  <Line
                    key={f}
                    type="monotone"
                    dataKey={f}
                    stroke={FACTOR_META[f]?.color || "#666"}
                    strokeWidth={1.5}
                    dot={false}
                    name={f.replace("_", "-")}
                  />
                )
              ))}
            </LineChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      <Card className="bg-card" data-testid="chart-heatmap">
        <CardHeader className="pb-2 pt-3 px-4">
          <CardTitle className="text-sm font-medium flex items-center justify-between gap-2">
            <InfoLabel term="Factor Exposure Heatmap"><span>Factor Exposure Heatmap</span></InfoLabel>
            <InfoTooltip term="Rolling Z-Score" side="bottom" />
            <div className="flex items-center gap-1 text-[9px] text-muted-foreground">
              <span>-3</span>
              <div className="flex h-2.5">
                {HEATMAP_COLORS.map((c, i) => (
                  <div key={i} className="w-3 h-full" style={{ backgroundColor: c }} />
                ))}
              </div>
              <span>+3</span>
            </div>
          </CardTitle>
        </CardHeader>
        <CardContent className="px-4 pb-3 overflow-x-auto">
          {heatmapData.length > 0 ? (
            <div className="min-w-[600px]">
              <div className="flex">
                <div className="w-20 flex-shrink-0" />
                <div className="flex-1 flex">
                  {heatmapData.map((row, i) => (
                    <div key={i} className="flex-1 text-center text-[8px] text-muted-foreground font-mono-nums px-0.5 truncate">
                      {row.date}
                    </div>
                  ))}
                </div>
              </div>
              {selectedFactors.filter(f => data.matrix[f]).map(f => (
                <div key={f} className="flex items-center h-7">
                  <div className="w-20 flex-shrink-0 text-[10px] text-muted-foreground font-mono-nums pr-2 text-right">
                    {f.replace("_", "-")}
                  </div>
                  <div className="flex-1 flex gap-px">
                    {heatmapData.map((row, i) => {
                      const z = row.values[f] || 0;
                      return (
                        <Tooltip key={i}>
                          <TooltipTrigger asChild>
                            <div
                              className="flex-1 h-6 rounded-sm cursor-pointer transition-opacity hover:opacity-80"
                              style={{ backgroundColor: getHeatmapColor(z) }}
                            />
                          </TooltipTrigger>
                          <TooltipContent>
                            <div className="text-xs font-mono-nums">
                              <div>{f.replace("_", "-")} | {row.date}</div>
                              <div>Z-Score: {z.toFixed(2)}</div>
                            </div>
                          </TooltipContent>
                        </Tooltip>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center text-xs text-muted-foreground py-8">
              Insufficient data for heatmap (need 12+ months)
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
});
