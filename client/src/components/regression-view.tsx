import { useMemo, memo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, ResponsiveContainer,
  Tooltip as RechartsTooltip, Area, AreaChart, Legend,
} from "recharts";
import {
  FACTOR_META, type PortfolioHolding,
  olsRegression, computeRollingRegression, filterNulls,
} from "@/lib/factorEngine";
import { InfoLabel, EducationalHint } from "@/components/info-tooltip";

interface Props {
  data: { dates: string[]; matrix: Record<string, (number | null)[]> };
  selectedFactors: string[];
  rollingWindow: number;
  confidenceLevel: number;
  portfolio: PortfolioHolding[];
}

export const RegressionView = memo(function RegressionView({ data, selectedFactors, rollingWindow, confidenceLevel }: Props) {
  const dependentVariable = useMemo(() => {
    if (!data.matrix["MKT_RF"]) return [];
    return filterNulls(data.matrix["MKT_RF"]);
  }, [data]);

  const independentFactors = useMemo(() => {
    return selectedFactors.filter(f => f !== "MKT_RF" && data.matrix[f]);
  }, [selectedFactors, data]);

  const fullRegression = useMemo(() => {
    if (dependentVariable.length < 12 || independentFactors.length === 0) return null;

    const y = dependentVariable;
    const X = y.map((_, i) => independentFactors.map(f => (data.matrix[f][i] ?? 0)));

    return olsRegression(y, X);
  }, [dependentVariable, independentFactors, data]);

  const rollingResults = useMemo(() => {
    if (dependentVariable.length < rollingWindow || independentFactors.length === 0) return [];

    const y = dependentVariable;
    const X = y.map((_, i) => independentFactors.map(f => (data.matrix[f][i] ?? 0)));

    return computeRollingRegression(y, X, rollingWindow, data.dates);
  }, [dependentVariable, independentFactors, data, rollingWindow]);

  const r2Data = useMemo(() => {
    return rollingResults.map(r => ({
      date: r.date.slice(0, 7),
      r2: r.rSquared * 100,
    }));
  }, [rollingResults]);

  const loadingData = useMemo(() => {
    return rollingResults.map(r => {
      const row: Record<string, any> = { date: r.date.slice(0, 7) };
      independentFactors.forEach((f, i) => {
        row[f] = r.coefficients[i] || 0;
      });
      return row;
    });
  }, [rollingResults, independentFactors]);

  const tStatData = useMemo(() => {
    return rollingResults.map(r => {
      const row: Record<string, any> = { date: r.date.slice(0, 7) };
      independentFactors.forEach((f, i) => {
        row[f] = r.tStats[i] || 0;
      });
      return row;
    });
  }, [rollingResults, independentFactors]);

  const zMultiplier = confidenceLevel === 0.99 ? 2.576 : confidenceLevel === 0.95 ? 1.96 : 1.645;

  if (!fullRegression || independentFactors.length === 0) {
    return (
      <div className="flex items-center justify-center h-64 text-muted-foreground text-sm">
        Select at least 2 factors (MKT-RF + others) for regression analysis
      </div>
    );
  }

  const infoRatio = fullRegression.residuals.length > 0
    ? (() => {
        const residMean = fullRegression.residuals.reduce((a, b) => a + b, 0) / fullRegression.residuals.length;
        const residStd = Math.sqrt(fullRegression.residuals.reduce((a, b) => a + (b - residMean) ** 2, 0) / (fullRegression.residuals.length - 1));
        return residStd > 0 ? (residMean * 12) / (residStd * Math.sqrt(12)) : 0;
      })()
    : 0;

  return (
    <div className="space-y-4">
      <EducationalHint storageKey="regression-intro" icon="book">
        This view runs an <strong>OLS regression</strong> — a statistical model that explains MKT-RF returns using the other selected factors as independent variables. R² tells you how much of the variation is explained. Alpha is the return left over after accounting for factor exposures. The rolling charts below show how these relationships evolve over time.
      </EducationalHint>
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-2">
        <Card className="bg-card" data-testid="stat-r2">
          <CardContent className="p-3">
            <InfoLabel term="R-Squared" side="bottom"><span className="text-[10px] text-muted-foreground">R-Squared</span></InfoLabel>
            <div className="text-lg font-mono-nums font-semibold text-foreground">
              {(fullRegression.rSquared * 100).toFixed(1)}%
            </div>
          </CardContent>
        </Card>
        <Card className="bg-card" data-testid="stat-adj-r2">
          <CardContent className="p-3">
            <InfoLabel term="Adj. R-Squared" side="bottom"><span className="text-[10px] text-muted-foreground">Adj. R²</span></InfoLabel>
            <div className="text-lg font-mono-nums font-semibold text-foreground">
              {(fullRegression.adjRSquared * 100).toFixed(1)}%
            </div>
          </CardContent>
        </Card>
        <Card className="bg-card" data-testid="stat-alpha">
          <CardContent className="p-3">
            <InfoLabel term="Alpha (ann.)" side="bottom"><span className="text-[10px] text-muted-foreground">Alpha (ann.)</span></InfoLabel>
            <div className={`text-lg font-mono-nums font-semibold ${fullRegression.alpha >= 0 ? "text-emerald-400" : "text-red-400"}`}>
              {(fullRegression.alpha * 100).toFixed(2)}%
            </div>
          </CardContent>
        </Card>
        <Card className="bg-card" data-testid="stat-alpha-t">
          <CardContent className="p-3">
            <InfoLabel term="Alpha t-stat" side="bottom"><span className="text-[10px] text-muted-foreground">Alpha t-stat</span></InfoLabel>
            <div className={`text-lg font-mono-nums font-semibold ${Math.abs(fullRegression.alphaTStat) > 2 ? "text-emerald-400" : "text-muted-foreground"}`}>
              {fullRegression.alphaTStat.toFixed(2)}
            </div>
          </CardContent>
        </Card>
        <Card className="bg-card" data-testid="stat-alpha-p">
          <CardContent className="p-3">
            <InfoLabel term="Alpha p-value" side="bottom"><span className="text-[10px] text-muted-foreground">Alpha p-value</span></InfoLabel>
            <div className={`text-lg font-mono-nums font-semibold ${fullRegression.pValues[0] < 0.05 ? "text-emerald-400" : "text-muted-foreground"}`}>
              {fullRegression.pValues[0].toFixed(4)}
            </div>
          </CardContent>
        </Card>
        <Card className="bg-card" data-testid="stat-ir">
          <CardContent className="p-3">
            <InfoLabel term="Info Ratio" side="bottom"><span className="text-[10px] text-muted-foreground">Info Ratio</span></InfoLabel>
            <div className="text-lg font-mono-nums font-semibold text-foreground">
              {infoRatio.toFixed(3)}
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="bg-card" data-testid="table-coefficients">
        <CardHeader className="pb-2 pt-3 px-4">
          <CardTitle className="text-sm font-medium flex items-center justify-between gap-2">
            <InfoLabel term="Factor Loadings"><span>Factor Loadings — Full Sample OLS</span></InfoLabel>
            <Badge variant="secondary" className="text-[10px] font-mono-nums">{data.dates.length} obs</Badge>
          </CardTitle>
        </CardHeader>
        <CardContent className="px-4 pb-3 overflow-x-auto">
          <table className="w-full text-[11px]">
            <thead>
              <tr className="border-b border-border">
                <th className="text-left py-2 text-muted-foreground font-medium">Factor</th>
                <th className="text-right py-2 text-muted-foreground font-medium"><InfoLabel term="Coefficient" side="bottom"><span>Coefficient</span></InfoLabel></th>
                <th className="text-right py-2 text-muted-foreground font-medium"><InfoLabel term="Std Error" side="bottom"><span>Std Error</span></InfoLabel></th>
                <th className="text-right py-2 text-muted-foreground font-medium"><InfoLabel term="t-Stat" side="bottom"><span>t-Stat</span></InfoLabel></th>
                <th className="text-right py-2 text-muted-foreground font-medium"><InfoLabel term="p-Value" side="bottom"><span>p-Value</span></InfoLabel></th>
                <th className="text-right py-2 text-muted-foreground font-medium"><InfoLabel term="Sig." side="bottom"><span>Sig.</span></InfoLabel></th>
              </tr>
            </thead>
            <tbody>
              <tr className="border-b border-border/50">
                <td className="py-1.5 font-mono-nums">Intercept</td>
                <td className="py-1.5 text-right font-mono-nums">{fullRegression.coefficients[0].toFixed(4)}</td>
                <td className="py-1.5 text-right font-mono-nums">{fullRegression.standardErrors[0].toFixed(4)}</td>
                <td className="py-1.5 text-right font-mono-nums">{fullRegression.tStats[0].toFixed(2)}</td>
                <td className="py-1.5 text-right font-mono-nums">{fullRegression.pValues[0].toFixed(4)}</td>
                <td className="py-1.5 text-right">
                  {fullRegression.pValues[0] < 0.01 ? (
                    <Badge variant="default" className="text-[8px] px-1">***</Badge>
                  ) : fullRegression.pValues[0] < 0.05 ? (
                    <Badge variant="default" className="text-[8px] px-1">**</Badge>
                  ) : fullRegression.pValues[0] < 0.10 ? (
                    <Badge variant="secondary" className="text-[8px] px-1">*</Badge>
                  ) : null}
                </td>
              </tr>
              {independentFactors.map((f, i) => (
                <tr key={f} className="border-b border-border/50">
                  <td className="py-1.5 font-mono-nums" style={{ color: FACTOR_META[f]?.color }}>
                    <Tooltip delayDuration={200}>
                      <TooltipTrigger asChild>
                        <span className="cursor-help border-b border-dotted border-current/30">{f.replace("_", "-")}</span>
                      </TooltipTrigger>
                      <TooltipContent side="right" className="max-w-xs text-xs leading-relaxed bg-[hsl(220,18%,10%)] border-[hsl(220,14%,20%)] text-[hsl(210,20%,85%)] p-3">
                        <div className="font-medium text-blue-400 mb-1">{FACTOR_META[f]?.name || f}</div>
                        <div>{FACTOR_META[f]?.description || "No description available."}</div>
                      </TooltipContent>
                    </Tooltip>
                  </td>
                  <td className="py-1.5 text-right font-mono-nums">{fullRegression.coefficients[i + 1]?.toFixed(4)}</td>
                  <td className="py-1.5 text-right font-mono-nums">{fullRegression.standardErrors[i + 1]?.toFixed(4)}</td>
                  <td className="py-1.5 text-right font-mono-nums">{fullRegression.tStats[i + 1]?.toFixed(2)}</td>
                  <td className="py-1.5 text-right font-mono-nums">{fullRegression.pValues[i + 1]?.toFixed(4)}</td>
                  <td className="py-1.5 text-right">
                    {(fullRegression.pValues[i + 1] ?? 1) < 0.01 ? (
                      <Badge variant="default" className="text-[8px] px-1">***</Badge>
                    ) : (fullRegression.pValues[i + 1] ?? 1) < 0.05 ? (
                      <Badge variant="default" className="text-[8px] px-1">**</Badge>
                    ) : (fullRegression.pValues[i + 1] ?? 1) < 0.10 ? (
                      <Badge variant="secondary" className="text-[8px] px-1">*</Badge>
                    ) : null}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card className="bg-card" data-testid="chart-r2-evolution">
          <CardHeader className="pb-2 pt-3 px-4">
            <CardTitle className="text-sm font-medium flex items-center justify-between gap-2">
              <InfoLabel term="Rolling R-Squared"><span>Rolling R² ({rollingWindow}M)</span></InfoLabel>
              <Badge variant="secondary" className="text-[10px]">Model Fit</Badge>
            </CardTitle>
          </CardHeader>
          <CardContent className="px-2 pb-3">
            <ResponsiveContainer width="100%" height={250}>
              <AreaChart data={r2Data} margin={{ top: 5, right: 10, left: 0, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(220,14%,16%)" />
                <XAxis dataKey="date" tick={{ fontSize: 9, fill: "hsl(220,10%,55%)" }} interval="preserveStartEnd" />
                <YAxis tick={{ fontSize: 10, fill: "hsl(220,10%,55%)" }} domain={[0, 100]} tickFormatter={v => `${v}%`} />
                <RechartsTooltip
                  contentStyle={{ backgroundColor: "hsl(220,18%,10%)", border: "1px solid hsl(220,14%,16%)", borderRadius: 6, fontSize: 11 }}
                  formatter={(value: number) => [`${value.toFixed(1)}%`, "R²"]}
                  labelStyle={{ color: "hsl(210,20%,92%)" }}
                />
                <Area type="monotone" dataKey="r2" stroke="#3B82F6" fill="#3B82F6" fillOpacity={0.15} strokeWidth={1.5} />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="bg-card" data-testid="chart-loading-trajectories">
          <CardHeader className="pb-2 pt-3 px-4">
            <CardTitle className="text-sm font-medium flex items-center justify-between gap-2">
              <InfoLabel term="Factor Loading Trajectories"><span>Factor Loading Trajectories ({rollingWindow}M)</span></InfoLabel>
              <Badge variant="secondary" className="text-[10px]">Coefficients</Badge>
            </CardTitle>
          </CardHeader>
          <CardContent className="px-2 pb-3">
            <ResponsiveContainer width="100%" height={250}>
              <LineChart data={loadingData} margin={{ top: 5, right: 10, left: 0, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(220,14%,16%)" />
                <XAxis dataKey="date" tick={{ fontSize: 9, fill: "hsl(220,10%,55%)" }} interval="preserveStartEnd" />
                <YAxis tick={{ fontSize: 10, fill: "hsl(220,10%,55%)" }} />
                <RechartsTooltip
                  contentStyle={{ backgroundColor: "hsl(220,18%,10%)", border: "1px solid hsl(220,14%,16%)", borderRadius: 6, fontSize: 11 }}
                  labelStyle={{ color: "hsl(210,20%,92%)" }}
                  formatter={(value: number) => [value.toFixed(4), ""]}
                />
                <Legend wrapperStyle={{ fontSize: 10 }} />
                {independentFactors.map(f => (
                  <Line
                    key={f}
                    type="monotone"
                    dataKey={f}
                    stroke={FACTOR_META[f]?.color || "#666"}
                    strokeWidth={1.5}
                    dot={false}
                    name={f.replace("_", "-")}
                  />
                ))}
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      <Card className="bg-card" data-testid="chart-tstat-evolution">
        <CardHeader className="pb-2 pt-3 px-4">
          <CardTitle className="text-sm font-medium flex items-center justify-between gap-2">
            <InfoLabel term="Rolling t-Statistics"><span>Rolling t-Statistics ({rollingWindow}M)</span></InfoLabel>
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-1 text-[10px] text-muted-foreground">
                <div className="w-6 h-px bg-amber-400" />
                <span>Significance thresholds</span>
              </div>
            </div>
          </CardTitle>
        </CardHeader>
        <CardContent className="px-2 pb-3">
          <ResponsiveContainer width="100%" height={250}>
            <LineChart data={tStatData} margin={{ top: 5, right: 10, left: 0, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(220,14%,16%)" />
              <XAxis dataKey="date" tick={{ fontSize: 9, fill: "hsl(220,10%,55%)" }} interval="preserveStartEnd" />
              <YAxis tick={{ fontSize: 10, fill: "hsl(220,10%,55%)" }} />
              <RechartsTooltip
                contentStyle={{ backgroundColor: "hsl(220,18%,10%)", border: "1px solid hsl(220,14%,16%)", borderRadius: 6, fontSize: 11 }}
                labelStyle={{ color: "hsl(210,20%,92%)" }}
                formatter={(value: number) => [value.toFixed(2), ""]}
              />
              <Legend wrapperStyle={{ fontSize: 10 }} />
              {independentFactors.map(f => (
                <Line
                  key={f}
                  type="monotone"
                  dataKey={f}
                  stroke={FACTOR_META[f]?.color || "#666"}
                  strokeWidth={1.5}
                  dot={false}
                  name={f.replace("_", "-")}
                />
              ))}
              <Line type="monotone" dataKey={() => 1.96} stroke="#F59E0B" strokeWidth={1} strokeDasharray="4 4" dot={false} name="+1.96" />
              <Line type="monotone" dataKey={() => -1.96} stroke="#F59E0B" strokeWidth={1} strokeDasharray="4 4" dot={false} name="-1.96" />
            </LineChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
    </div>
  );
});
