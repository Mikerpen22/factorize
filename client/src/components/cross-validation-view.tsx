import { useMemo, memo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { Circle, AlertTriangle } from "lucide-react";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, ResponsiveContainer,
  Tooltip as RechartsTooltip, Cell,
} from "recharts";
import { FACTOR_META, MACRO_META, computeCorrelationMatrix, filterNulls } from "@/lib/factorEngine";
import { InfoLabel, EducationalHint } from "@/components/info-tooltip";

interface Props {
  data: { dates: string[]; matrix: Record<string, (number | null)[]> };
  macroData: any[];
  dataStatus: Record<string, any>;
  selectedFactors: string[];
}

function getAgeStatus(lastFetched: string): "live" | "stale" | "error" {
  const age = Date.now() - new Date(lastFetched).getTime();
  if (age < 24 * 60 * 60 * 1000) return "live";
  if (age < 48 * 60 * 60 * 1000) return "stale";
  return "error";
}

function formatAge(lastFetched: string): string {
  const age = Date.now() - new Date(lastFetched).getTime();
  const hours = Math.floor(age / (1000 * 60 * 60));
  if (hours < 1) return "< 1h ago";
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

export const CrossValidationView = memo(function CrossValidationView({ data, macroData, dataStatus, selectedFactors }: Props) {
  const correlationMatrix = useMemo(() => {
    const factors = selectedFactors.filter(f => data.matrix[f]);
    return {
      factors,
      matrix: computeCorrelationMatrix(data.matrix, factors),
    };
  }, [data, selectedFactors]);

  const factorStats = useMemo(() => {
    return selectedFactors
      .filter(f => data.matrix[f])
      .map(f => {
        const returns = filterNulls(data.matrix[f]);
        const n = returns.length;
        const mean = returns.reduce((a, b) => a + b, 0) / n;
        const std = Math.sqrt(returns.reduce((a, b) => a + (b - mean) ** 2, 0) / (n - 1));
        const firstDate = data.dates[0];
        const lastDate = data.dates[n - 1];

        const sampleAdequacy = n >= 120 ? 100 : n >= 60 ? 80 : n >= 36 ? 60 : 40;
        const recencyScore = (() => {
          if (!lastDate) return 50;
          const age = Date.now() - new Date(lastDate).getTime();
          const months = age / (1000 * 60 * 60 * 24 * 30);
          if (months < 1) return 100;
          if (months < 3) return 90;
          if (months < 6) return 70;
          return 50;
        })();

        const confidenceScore = Math.round((sampleAdequacy * 0.5 + recencyScore * 0.5));

        return {
          factor: f,
          name: FACTOR_META[f]?.name || f,
          color: FACTOR_META[f]?.color || "#666",
          mean: mean * 100,
          std: std * 100,
          observations: n,
          firstDate,
          lastDate,
          confidenceScore,
          sampleAdequacy,
          recencyScore,
          source: "Kenneth French",
          ci95Upper: (mean + 1.96 * std / Math.sqrt(n)) * 100,
          ci95Lower: (mean - 1.96 * std / Math.sqrt(n)) * 100,
        };
      });
  }, [data, selectedFactors]);

  const macroStats = useMemo(() => {
    const grouped: Record<string, { values: number[]; dates: string[] }> = {};
    for (const row of macroData) {
      if (row.value == null) continue;
      if (!grouped[row.seriesName]) grouped[row.seriesName] = { values: [], dates: [] };
      grouped[row.seriesName].values.push(row.value);
      grouped[row.seriesName].dates.push(row.date);
    }

    return Object.entries(grouped).map(([name, data]) => {
      const n = data.values.length;
      const mean = data.values.reduce((a, b) => a + b, 0) / n;
      const lastValue = data.values[data.values.length - 1];
      const meta = MACRO_META[name];
      return {
        series: name,
        name: meta?.name || name,
        unit: meta?.unit || "",
        observations: n,
        mean,
        lastValue,
        firstDate: data.dates[0],
        lastDate: data.dates[n - 1],
      };
    });
  }, [macroData]);

  const confidenceBarData = useMemo(() => {
    return factorStats.map(fs => ({
      factor: fs.factor.replace("_", "-"),
      score: fs.confidenceScore,
      color: fs.confidenceScore >= 80 ? "#10B981" : fs.confidenceScore >= 60 ? "#F59E0B" : "#EF4444",
    }));
  }, [factorStats]);

  return (
    <div className="space-y-4">
      <EducationalHint storageKey="crossval-intro" icon="lightbulb">
        Cross-validation checks whether your factor data is <strong>trustworthy</strong>. Data Source Status shows if feeds are live. The confidence scores rate statistical reliability based on sample size and recency. The correlation matrix reveals which factors move together — low correlations mean better diversification.
      </EducationalHint>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="bg-card lg:col-span-2" data-testid="panel-data-freshness">
          <CardHeader className="pb-2 pt-3 px-4">
            <CardTitle className="text-sm font-medium"><InfoLabel term="Data Source Status"><span>Data Source Status</span></InfoLabel></CardTitle>
          </CardHeader>
          <CardContent className="px-4 pb-3">
            <div className="space-y-2">
              {Object.entries(dataStatus).map(([source, info]: [string, any]) => {
                const ageStatus = info.lastFetched ? getAgeStatus(info.lastFetched) : "error";
                return (
                  <div key={source} className="flex items-center gap-3 py-2 border-b border-border/50 last:border-0">
                    <Circle className={`w-2.5 h-2.5 flex-shrink-0 fill-current ${
                      ageStatus === "live" ? "text-emerald-400" :
                      ageStatus === "stale" ? "text-amber-400" : "text-red-400"
                    }`} />
                    <div className="flex-1 min-w-0">
                      <div className="text-xs font-medium text-foreground">{source}</div>
                      <div className="text-[10px] text-muted-foreground">
                        {info.recordCount ? `${info.recordCount.toLocaleString()} records` : "No data"} 
                        {info.lastFetched && ` | Updated ${formatAge(info.lastFetched)}`}
                      </div>
                    </div>
                    <Badge
                      variant={info.status === "success" ? "secondary" : "destructive"}
                      className="text-[9px]"
                    >
                      {info.status}
                    </Badge>
                  </div>
                );
              })}
              {Object.keys(dataStatus).length === 0 && (
                <div className="text-xs text-muted-foreground py-4 text-center">
                  No data sources configured
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        <Card className="bg-card" data-testid="chart-confidence">
          <CardHeader className="pb-2 pt-3 px-4">
            <CardTitle className="text-sm font-medium"><InfoLabel term="Confidence Score"><span>Factor Confidence Scores</span></InfoLabel></CardTitle>
          </CardHeader>
          <CardContent className="px-2 pb-3">
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={confidenceBarData} layout="vertical" margin={{ top: 0, right: 10, left: 50, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(220,14%,16%)" />
                <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 9, fill: "hsl(220,10%,55%)" }} />
                <YAxis type="category" dataKey="factor" tick={{ fontSize: 9, fill: "hsl(220,10%,55%)" }} width={50} />
                <RechartsTooltip
                  contentStyle={{ backgroundColor: "hsl(220,18%,10%)", border: "1px solid hsl(220,14%,16%)", borderRadius: 6, fontSize: 11 }}
                  formatter={(value: number) => [`${value}%`, "Confidence"]}
                  labelStyle={{ color: "hsl(210,20%,92%)" }}
                />
                <Bar dataKey="score" radius={[0, 3, 3, 0]}>
                  {confidenceBarData.map((entry, i) => (
                    <Cell key={i} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      <Card className="bg-card" data-testid="table-factor-stats">
        <CardHeader className="pb-2 pt-3 px-4">
          <CardTitle className="text-sm font-medium flex items-center justify-between gap-2">
            <InfoLabel term="Factor Return Statistics"><span>Factor Return Statistics — Kenneth French Data Library</span></InfoLabel>
            <Badge variant="secondary" className="text-[10px]">Primary Source</Badge>
          </CardTitle>
        </CardHeader>
        <CardContent className="px-4 pb-3 overflow-x-auto">
          <table className="w-full text-[11px]">
            <thead>
              <tr className="border-b border-border">
                <th className="text-left py-2 text-muted-foreground font-medium">Factor</th>
                <th className="text-right py-2 text-muted-foreground font-medium"><InfoLabel term="Mean (%/mo)" side="bottom"><span>Mean (%/mo)</span></InfoLabel></th>
                <th className="text-right py-2 text-muted-foreground font-medium"><InfoLabel term="Std (%/mo)" side="bottom"><span>Std (%/mo)</span></InfoLabel></th>
                <th className="text-right py-2 text-muted-foreground font-medium"><InfoLabel term="95% CI Lower" side="bottom"><span>95% CI Lower</span></InfoLabel></th>
                <th className="text-right py-2 text-muted-foreground font-medium"><InfoLabel term="95% CI Upper" side="bottom"><span>95% CI Upper</span></InfoLabel></th>
                <th className="text-right py-2 text-muted-foreground font-medium"><InfoLabel term="N" side="bottom"><span>N</span></InfoLabel></th>
                <th className="text-right py-2 text-muted-foreground font-medium"><InfoLabel term="Start Date" side="bottom"><span>Start</span></InfoLabel></th>
                <th className="text-right py-2 text-muted-foreground font-medium"><InfoLabel term="End Date" side="bottom"><span>End</span></InfoLabel></th>
                <th className="text-right py-2 text-muted-foreground font-medium"><InfoLabel term="Confidence Score" side="bottom"><span>Confidence</span></InfoLabel></th>
              </tr>
            </thead>
            <tbody>
              {factorStats.map(fs => (
                <tr key={fs.factor} className="border-b border-border/50">
                  <td className="py-1.5">
                    <Tooltip delayDuration={200}>
                      <TooltipTrigger asChild>
                        <div className="flex items-center gap-1.5 cursor-help">
                          <div className="w-2 h-2 rounded-full" style={{ backgroundColor: fs.color }} />
                          <span className="font-mono-nums border-b border-dotted border-current/30" style={{ color: fs.color }}>{fs.factor.replace("_", "-")}</span>
                        </div>
                      </TooltipTrigger>
                      <TooltipContent side="right" className="max-w-xs text-xs leading-relaxed bg-[hsl(220,18%,10%)] border-[hsl(220,14%,20%)] text-[hsl(210,20%,85%)] p-3">
                        <div className="font-medium text-blue-400 mb-1">{FACTOR_META[fs.factor]?.name || fs.factor}</div>
                        <div>{FACTOR_META[fs.factor]?.description || "No description available."}</div>
                      </TooltipContent>
                    </Tooltip>
                  </td>
                  <td className={`py-1.5 text-right font-mono-nums ${fs.mean >= 0 ? "text-emerald-400" : "text-red-400"}`}>
                    {fs.mean.toFixed(3)}
                  </td>
                  <td className="py-1.5 text-right font-mono-nums text-foreground">{fs.std.toFixed(3)}</td>
                  <td className="py-1.5 text-right font-mono-nums text-muted-foreground">{fs.ci95Lower.toFixed(3)}</td>
                  <td className="py-1.5 text-right font-mono-nums text-muted-foreground">{fs.ci95Upper.toFixed(3)}</td>
                  <td className="py-1.5 text-right font-mono-nums text-foreground">{fs.observations}</td>
                  <td className="py-1.5 text-right font-mono-nums text-muted-foreground">{fs.firstDate?.slice(0, 7)}</td>
                  <td className="py-1.5 text-right font-mono-nums text-muted-foreground">{fs.lastDate?.slice(0, 7)}</td>
                  <td className="py-1.5 text-right">
                    <Badge
                      variant={fs.confidenceScore >= 80 ? "default" : "secondary"}
                      className="text-[9px]"
                    >
                      {fs.confidenceScore}%
                    </Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>

      <Card className="bg-card" data-testid="matrix-correlation">
        <CardHeader className="pb-2 pt-3 px-4">
          <CardTitle className="text-sm font-medium flex items-center justify-between gap-2">
            <InfoLabel term="Factor Correlation Matrix"><span>Factor Correlation Matrix</span></InfoLabel>
            <div className="flex items-center gap-1 text-[9px] text-muted-foreground">
              <div className="w-3 h-2.5 rounded-sm bg-red-500" />
              <span>High</span>
              <div className="w-3 h-2.5 rounded-sm bg-blue-500 mx-1" />
              <span>Low/Negative</span>
            </div>
          </CardTitle>
        </CardHeader>
        <CardContent className="px-4 pb-3 overflow-x-auto">
          {correlationMatrix.factors.length > 0 ? (
            <div className="min-w-[400px]">
              <div className="flex">
                <div className="w-16 flex-shrink-0" />
                {correlationMatrix.factors.map(f => (
                  <div key={f} className="flex-1 text-center text-[9px] text-muted-foreground font-mono-nums py-1">
                    {f.replace("_", "-")}
                  </div>
                ))}
              </div>
              {correlationMatrix.factors.map((f, i) => (
                <div key={f} className="flex items-center h-8">
                  <div className="w-16 flex-shrink-0 text-[9px] text-muted-foreground font-mono-nums pr-2 text-right">
                    {f.replace("_", "-")}
                  </div>
                  <div className="flex-1 flex gap-px">
                    {correlationMatrix.factors.map((f2, j) => {
                      const corr = correlationMatrix.matrix[i][j];
                      const absCorr = Math.abs(corr);
                      const bg = i === j
                        ? "hsl(220,14%,20%)"
                        : corr > 0
                          ? `rgba(239, 68, 68, ${absCorr * 0.7})`
                          : `rgba(59, 130, 246, ${absCorr * 0.7})`;
                      return (
                        <Tooltip key={j}>
                          <TooltipTrigger asChild>
                            <div
                              className="flex-1 h-7 flex items-center justify-center rounded-sm cursor-pointer text-[9px] font-mono-nums"
                              style={{ backgroundColor: bg, color: absCorr > 0.3 || i === j ? "white" : "hsl(220,10%,55%)" }}
                            >
                              {corr.toFixed(2)}
                            </div>
                          </TooltipTrigger>
                          <TooltipContent>
                            <div className="text-xs font-mono-nums">
                              {f.replace("_", "-")} vs {f2.replace("_", "-")}: {corr.toFixed(4)}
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
            <div className="text-xs text-muted-foreground text-center py-8">
              Select factors to view correlation matrix
            </div>
          )}
        </CardContent>
      </Card>

      {macroStats.length > 0 && (
        <Card className="bg-card" data-testid="table-macro">
          <CardHeader className="pb-2 pt-3 px-4">
            <CardTitle className="text-sm font-medium flex items-center justify-between gap-2">
              <InfoLabel term="Macro Indicators"><span>Macro Indicators — FRED</span></InfoLabel>
              <Badge variant="secondary" className="text-[10px]">Federal Reserve Economic Data</Badge>
            </CardTitle>
          </CardHeader>
          <CardContent className="px-4 pb-3 overflow-x-auto">
            <table className="w-full text-[11px]">
              <thead>
                <tr className="border-b border-border">
                  <th className="text-left py-2 text-muted-foreground font-medium">Series</th>
                  <th className="text-right py-2 text-muted-foreground font-medium">Latest</th>
                  <th className="text-right py-2 text-muted-foreground font-medium">Mean</th>
                  <th className="text-right py-2 text-muted-foreground font-medium">Observations</th>
                  <th className="text-right py-2 text-muted-foreground font-medium">Range</th>
                </tr>
              </thead>
              <tbody>
                {macroStats.map(ms => (
                  <tr key={ms.series} className="border-b border-border/50">
                    <td className="py-1.5 font-medium text-foreground">
                      <Tooltip>
                        <TooltipTrigger className="text-left">
                          {ms.name}
                        </TooltipTrigger>
                        <TooltipContent>
                          <div className="text-xs">{MACRO_META[ms.series]?.description || ms.series}</div>
                        </TooltipContent>
                      </Tooltip>
                    </td>
                    <td className="py-1.5 text-right font-mono-nums text-foreground">
                      {ms.lastValue?.toFixed(ms.unit === "%" ? 4 : 2)} {ms.unit}
                    </td>
                    <td className="py-1.5 text-right font-mono-nums text-muted-foreground">
                      {ms.mean?.toFixed(ms.unit === "%" ? 4 : 2)}
                    </td>
                    <td className="py-1.5 text-right font-mono-nums text-foreground">{ms.observations}</td>
                    <td className="py-1.5 text-right font-mono-nums text-muted-foreground">
                      {ms.firstDate?.slice(0, 7)} — {ms.lastDate?.slice(0, 7)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}
    </div>
  );
});
