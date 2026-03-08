import { useMemo, useState, memo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, ResponsiveContainer,
  Tooltip as RechartsTooltip, Area, AreaChart, Legend, ReferenceLine,
} from "recharts";
import {
  FACTOR_META,
  computePortfolioMetrics, computeCumulativeReturns, computeRollingStats,
  getVIXRegime, filterNulls,
} from "@/lib/factorEngine";
import { InfoLabel, EducationalHint } from "@/components/info-tooltip";

interface Props {
  data: { dates: string[]; matrix: Record<string, (number | null)[]> };
  macroData: any[];
  selectedFactors: string[];
}

export const BacktesterView = memo(function BacktesterView({ data, macroData, selectedFactors }: Props) {
  const [rebalanceFreq, setRebalanceFreq] = useState("monthly");
  const [txCostBps, setTxCostBps] = useState(10);
  const [selectedFactor, setSelectedFactor] = useState(selectedFactors[0] || "MKT_RF");

  const factorReturns = useMemo(() => {
    if (!data.matrix[selectedFactor]) return [];
    return filterNulls(data.matrix[selectedFactor]);
  }, [data, selectedFactor]);

  const metrics = useMemo(() => {
    if (factorReturns.length < 12) return null;

    const txCost = txCostBps / 10000;
    const rebalancePeriod = rebalanceFreq === "quarterly" ? 3 : 1;
    const adjusted = factorReturns.map((r, i) =>
      i % rebalancePeriod === 0 ? r - txCost : r
    );

    return computePortfolioMetrics(adjusted);
  }, [factorReturns, txCostBps, rebalanceFreq]);

  const cumulativeData = useMemo(() => {
    if (factorReturns.length === 0) return [];
    const cum = computeCumulativeReturns(factorReturns);
    return data.dates.map((date, i) => ({
      date: date.slice(0, 7),
      value: (cum[i] - 1) * 100,
    }));
  }, [factorReturns, data.dates]);

  const drawdownData = useMemo(() => {
    if (factorReturns.length === 0) return [];
    const cum = computeCumulativeReturns(factorReturns);
    let peak = cum[0];
    return data.dates.map((date, i) => {
      if (cum[i] > peak) peak = cum[i];
      const dd = peak > 0 ? ((cum[i] - peak) / peak) * 100 : 0;
      return { date: date.slice(0, 7), drawdown: dd };
    });
  }, [factorReturns, data.dates]);

  const rollingSharpeData = useMemo(() => {
    if (factorReturns.length < 12) return [];
    const stats = computeRollingStats(factorReturns, 12);
    const startIdx = 11;
    return stats.map((s, i) => ({
      date: data.dates[startIdx + i]?.slice(0, 7),
      sharpe: s.sharpe,
    }));
  }, [factorReturns, data.dates]);

  const vixData = useMemo(() => {
    const vixByDate: Record<string, number> = {};
    for (const row of macroData) {
      if (row.seriesName === "VIX" && row.value != null) {
        vixByDate[row.date] = row.value;
      }
    }
    return vixByDate;
  }, [macroData]);

  const regimeAnalysis = useMemo(() => {
    if (factorReturns.length === 0) return [];

    const regimes: Record<string, number[]> = { "Low (<15)": [], "Medium (15-25)": [], "High (>25)": [] };

    for (let i = 0; i < data.dates.length; i++) {
      const vix = vixData[data.dates[i]];
      if (vix != null && factorReturns[i] !== undefined) {
        const regime = getVIXRegime(vix);
        regimes[regime].push(factorReturns[i]);
      }
    }

    return Object.entries(regimes).map(([regime, returns]) => {
      if (returns.length === 0) return { regime, annReturn: 0, annVol: 0, sharpe: 0, observations: 0 };
      const mean = returns.reduce((a, b) => a + b, 0) / returns.length;
      const variance = returns.reduce((a, b) => a + (b - mean) ** 2, 0) / Math.max(1, returns.length - 1);
      const vol = Math.sqrt(variance);
      return {
        regime,
        annReturn: mean * 12 * 100,
        annVol: vol * Math.sqrt(12) * 100,
        sharpe: vol > 0 ? (mean * 12) / (vol * Math.sqrt(12)) : 0,
        observations: returns.length,
      };
    });
  }, [factorReturns, data.dates, vixData]);

  const multiFactorCumulative = useMemo(() => {
    if (data.dates.length === 0) return [];
    const result: Array<Record<string, any>> = [];
    const cumValues: Record<string, number> = {};
    for (const f of selectedFactors) cumValues[f] = 1;

    for (let i = 0; i < data.dates.length; i++) {
      const row: Record<string, any> = { date: data.dates[i].slice(0, 7) };
      for (const f of selectedFactors) {
        if (!data.matrix[f]) continue;
        cumValues[f] *= (1 + (data.matrix[f][i] ?? 0));
        row[f] = (cumValues[f] - 1) * 100;
      }
      if (i % Math.max(1, Math.floor(data.dates.length / 150)) === 0 || i === data.dates.length - 1) {
        result.push(row);
      }
    }
    return result;
  }, [data, selectedFactors]);

  if (factorReturns.length === 0) {
    return (
      <div className="flex items-center justify-center h-64 text-muted-foreground text-sm">
        No data available for the selected factor
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <EducationalHint storageKey="backtest-intro" icon="lightbulb">
        The backtester simulates <strong>investing in a single factor</strong> over its full history. Pick a factor, set rebalancing frequency and transaction costs, then see the cumulative return, drawdowns, and how the factor behaves in different VIX regimes (calm, normal, and stressed markets). Compare all factors at the bottom.
      </EducationalHint>
      <Card className="bg-card" data-testid="panel-backtest-config">
        <CardContent className="p-3">
          <div className="flex items-center gap-4 flex-wrap">
            <div className="flex items-center gap-2">
              <label className="text-[10px] text-muted-foreground font-medium">Factor:</label>
              <Select value={selectedFactor} onValueChange={setSelectedFactor}>
                <SelectTrigger className="h-7 w-32 text-[11px]" data-testid="select-backtest-factor">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {selectedFactors.map(f => (
                    <SelectItem key={f} value={f}>
                      <span className="flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ backgroundColor: FACTOR_META[f]?.color }} />
                        <span>{f.replace("_", "-")}</span>
                        <span className="text-muted-foreground ml-1">— {FACTOR_META[f]?.name}</span>
                      </span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-center gap-2">
              <label className="text-[10px] text-muted-foreground font-medium">Rebalance:</label>
              <Select value={rebalanceFreq} onValueChange={setRebalanceFreq}>
                <SelectTrigger className="h-7 w-28 text-[11px]" data-testid="select-rebalance">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="monthly">Monthly</SelectItem>
                  <SelectItem value="quarterly">Quarterly</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-center gap-2">
              <InfoLabel term="Tx Cost (bps)" side="bottom"><label className="text-[10px] text-muted-foreground font-medium">Tx Cost (bps):</label></InfoLabel>
              <Input
                type="number"
                value={txCostBps}
                onChange={e => setTxCostBps(Number(e.target.value))}
                className="h-7 w-16 text-[11px] font-mono-nums"
                data-testid="input-txcost"
              />
            </div>
            <Badge variant="secondary" className="text-[10px] font-mono-nums">
              {data.dates[0]?.slice(0, 7)} — {data.dates[data.dates.length - 1]?.slice(0, 7)}
            </Badge>
          </div>
        </CardContent>
      </Card>

      {metrics && (
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-2">
          {[
            { label: "Ann. Return", value: `${(metrics.annReturn * 100).toFixed(2)}%`, positive: metrics.annReturn >= 0 },
            { label: "Ann. Volatility", value: `${(metrics.annVol * 100).toFixed(2)}%`, neutral: true },
            { label: "Sharpe Ratio", value: metrics.sharpe.toFixed(3), positive: metrics.sharpe > 0 },
            { label: "Sortino Ratio", value: metrics.sortino.toFixed(3), positive: metrics.sortino > 0 },
            { label: "Calmar Ratio", value: metrics.calmar.toFixed(3), positive: metrics.calmar > 0 },
            { label: "Max Drawdown", value: `${(metrics.maxDrawdown * 100).toFixed(2)}%`, negative: true },
            { label: "DD Duration", value: `${metrics.drawdownDuration}mo`, neutral: true },
            { label: "Skewness", value: metrics.skewness.toFixed(3), neutral: true },
            { label: "Kurtosis", value: metrics.kurtosis.toFixed(3), neutral: true },
            { label: "VaR (95%)", value: `${(metrics.var95 * 100).toFixed(2)}%`, negative: true },
            { label: "CVaR (95%)", value: `${(metrics.cvar95 * 100).toFixed(2)}%`, negative: true },
            { label: "Observations", value: factorReturns.length.toString(), neutral: true },
          ].map(item => (
            <Card key={item.label} className="bg-card" data-testid={`stat-${item.label.toLowerCase().replace(/[^a-z]/g, "-")}`}>
              <CardContent className="p-3">
                <InfoLabel term={item.label} side="bottom"><span className="text-[10px] text-muted-foreground">{item.label}</span></InfoLabel>
                <div className={`text-base font-mono-nums font-semibold ${
                  item.neutral ? "text-foreground" :
                  item.negative ? "text-red-400" :
                  item.positive ? "text-emerald-400" : "text-foreground"
                }`}>
                  {item.value}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card className="bg-card" data-testid="chart-backtest-cumulative">
          <CardHeader className="pb-2 pt-3 px-4">
            <CardTitle className="text-sm font-medium flex items-center justify-between gap-2">
              <InfoLabel term="Cumulative Return"><span>Cumulative Return — {selectedFactor.replace("_", "-")}</span></InfoLabel>
              <Badge variant="secondary" className="text-[10px] font-mono-nums">Long/Short</Badge>
            </CardTitle>
          </CardHeader>
          <CardContent className="px-2 pb-3">
            <ResponsiveContainer width="100%" height={250}>
              <AreaChart data={cumulativeData} margin={{ top: 5, right: 10, left: 0, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(220,14%,16%)" />
                <XAxis dataKey="date" tick={{ fontSize: 9, fill: "hsl(220,10%,55%)" }} interval="preserveStartEnd" />
                <YAxis tick={{ fontSize: 10, fill: "hsl(220,10%,55%)" }} tickFormatter={v => `${v.toFixed(0)}%`} />
                <RechartsTooltip
                  contentStyle={{ backgroundColor: "hsl(220,18%,10%)", border: "1px solid hsl(220,14%,16%)", borderRadius: 6, fontSize: 11 }}
                  formatter={(value: number) => [`${value.toFixed(2)}%`, "Cumulative"]}
                  labelStyle={{ color: "hsl(210,20%,92%)" }}
                />
                <ReferenceLine y={0} stroke="hsl(220,14%,25%)" />
                <Area type="monotone" dataKey="value" stroke="#3B82F6" fill="#3B82F6" fillOpacity={0.1} strokeWidth={1.5} />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="bg-card" data-testid="chart-drawdown">
          <CardHeader className="pb-2 pt-3 px-4">
            <CardTitle className="text-sm font-medium flex items-center justify-between gap-2">
              <InfoLabel term="Drawdown Profile"><span>Drawdown Profile</span></InfoLabel>
              {metrics && (
                <Badge variant="destructive" className="text-[10px] font-mono-nums">
                  Max: {(metrics.maxDrawdown * 100).toFixed(1)}%
                </Badge>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent className="px-2 pb-3">
            <ResponsiveContainer width="100%" height={250}>
              <AreaChart data={drawdownData} margin={{ top: 5, right: 10, left: 0, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(220,14%,16%)" />
                <XAxis dataKey="date" tick={{ fontSize: 9, fill: "hsl(220,10%,55%)" }} interval="preserveStartEnd" />
                <YAxis tick={{ fontSize: 10, fill: "hsl(220,10%,55%)" }} tickFormatter={v => `${v.toFixed(0)}%`} />
                <RechartsTooltip
                  contentStyle={{ backgroundColor: "hsl(220,18%,10%)", border: "1px solid hsl(220,14%,16%)", borderRadius: 6, fontSize: 11 }}
                  formatter={(value: number) => [`${value.toFixed(2)}%`, "Drawdown"]}
                  labelStyle={{ color: "hsl(210,20%,92%)" }}
                />
                <Area type="monotone" dataKey="drawdown" stroke="#EF4444" fill="#EF4444" fillOpacity={0.15} strokeWidth={1.5} />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card className="bg-card" data-testid="chart-rolling-sharpe">
          <CardHeader className="pb-2 pt-3 px-4">
            <CardTitle className="text-sm font-medium"><InfoLabel term="Rolling 12M Sharpe Ratio"><span>Rolling 12M Sharpe Ratio</span></InfoLabel></CardTitle>
          </CardHeader>
          <CardContent className="px-2 pb-3">
            <ResponsiveContainer width="100%" height={250}>
              <LineChart data={rollingSharpeData} margin={{ top: 5, right: 10, left: 0, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(220,14%,16%)" />
                <XAxis dataKey="date" tick={{ fontSize: 9, fill: "hsl(220,10%,55%)" }} interval="preserveStartEnd" />
                <YAxis tick={{ fontSize: 10, fill: "hsl(220,10%,55%)" }} />
                <RechartsTooltip
                  contentStyle={{ backgroundColor: "hsl(220,18%,10%)", border: "1px solid hsl(220,14%,16%)", borderRadius: 6, fontSize: 11 }}
                  formatter={(value: number) => [value.toFixed(3), "Sharpe"]}
                  labelStyle={{ color: "hsl(210,20%,92%)" }}
                />
                <ReferenceLine y={0} stroke="hsl(220,14%,25%)" />
                <Line type="monotone" dataKey="sharpe" stroke="#F59E0B" strokeWidth={1.5} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="bg-card" data-testid="table-regime">
          <CardHeader className="pb-2 pt-3 px-4">
            <CardTitle className="text-sm font-medium"><InfoLabel term="VIX Regime Analysis"><span>VIX Regime Analysis — {selectedFactor.replace("_", "-")}</span></InfoLabel></CardTitle>
          </CardHeader>
          <CardContent className="px-4 pb-3">
            <table className="w-full text-[11px]">
              <thead>
                <tr className="border-b border-border">
                  <th className="text-left py-2 text-muted-foreground font-medium"><InfoLabel term="Regime" side="bottom"><span>Regime</span></InfoLabel></th>
                  <th className="text-right py-2 text-muted-foreground font-medium"><InfoLabel term="Ann. Return" side="bottom"><span>Ann. Return</span></InfoLabel></th>
                  <th className="text-right py-2 text-muted-foreground font-medium"><InfoLabel term="Ann. Volatility" side="bottom"><span>Ann. Vol</span></InfoLabel></th>
                  <th className="text-right py-2 text-muted-foreground font-medium"><InfoLabel term="Sharpe Ratio" side="bottom"><span>Sharpe</span></InfoLabel></th>
                  <th className="text-right py-2 text-muted-foreground font-medium"><InfoLabel term="Observations" side="bottom"><span>Obs.</span></InfoLabel></th>
                </tr>
              </thead>
              <tbody>
                {regimeAnalysis.map(ra => (
                  <tr key={ra.regime} className="border-b border-border/50">
                    <td className="py-2 font-medium text-foreground">
                      <div className="flex items-center gap-2">
                        <div className={`w-2 h-2 rounded-full ${
                          ra.regime.includes("Low") ? "bg-emerald-400" :
                          ra.regime.includes("Medium") ? "bg-amber-400" : "bg-red-400"
                        }`} />
                        {ra.regime}
                      </div>
                    </td>
                    <td className={`py-2 text-right font-mono-nums ${ra.annReturn >= 0 ? "text-emerald-400" : "text-red-400"}`}>
                      {ra.annReturn.toFixed(2)}%
                    </td>
                    <td className="py-2 text-right font-mono-nums text-foreground">{ra.annVol.toFixed(2)}%</td>
                    <td className="py-2 text-right font-mono-nums text-foreground">{ra.sharpe.toFixed(3)}</td>
                    <td className="py-2 text-right font-mono-nums text-muted-foreground">{ra.observations}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      </div>

      <Card className="bg-card" data-testid="chart-multi-factor-backtest">
        <CardHeader className="pb-2 pt-3 px-4">
          <CardTitle className="text-sm font-medium flex items-center justify-between gap-2">
            <InfoLabel term="All Factor Comparison"><span>All Factor Cumulative Returns Comparison</span></InfoLabel>
            <Badge variant="secondary" className="text-[10px] font-mono-nums">{data.dates.length} months</Badge>
          </CardTitle>
        </CardHeader>
        <CardContent className="px-2 pb-3">
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={multiFactorCumulative} margin={{ top: 5, right: 10, left: 0, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(220,14%,16%)" />
              <XAxis dataKey="date" tick={{ fontSize: 9, fill: "hsl(220,10%,55%)" }} interval="preserveStartEnd" />
              <YAxis tick={{ fontSize: 10, fill: "hsl(220,10%,55%)" }} tickFormatter={v => `${v.toFixed(0)}%`} />
              <RechartsTooltip
                contentStyle={{ backgroundColor: "hsl(220,18%,10%)", border: "1px solid hsl(220,14%,16%)", borderRadius: 6, fontSize: 11 }}
                formatter={(value: number) => [`${value.toFixed(2)}%`, ""]}
                labelStyle={{ color: "hsl(210,20%,92%)" }}
              />
              <Legend wrapperStyle={{ fontSize: 10 }} />
              <ReferenceLine y={0} stroke="hsl(220,14%,25%)" />
              {selectedFactors.map(f => (
                data.matrix[f] && (
                  <Line
                    key={f}
                    type="monotone"
                    dataKey={f}
                    stroke={FACTOR_META[f]?.color || "#666"}
                    strokeWidth={selectedFactor === f ? 2.5 : 1}
                    dot={false}
                    name={f.replace("_", "-")}
                    opacity={selectedFactor === f ? 1 : 0.5}
                  />
                )
              ))}
            </LineChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
    </div>
  );
});
