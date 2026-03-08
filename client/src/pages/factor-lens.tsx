import { useState, useEffect, useMemo, useCallback } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Slider } from "@/components/ui/slider";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import {
  LayoutDashboard, TrendingUp, GitCompare, FlaskConical, Network,
  RefreshCw, Download, Circle, AlertTriangle, ChevronLeft, ChevronRight, Menu,
} from "lucide-react";
import {
  FACTOR_META, MACRO_META, PRESET_PORTFOLIOS,
  pivotFactorData, type FactorReturnRow, type MacroDataRow, type PortfolioHolding,
} from "@/lib/factorEngine";
import { FactorDashboard } from "@/components/factor-dashboard";
import { RegressionView } from "@/components/regression-view";
import { CrossValidationView } from "@/components/cross-validation-view";
import { BacktesterView } from "@/components/backtester-view";
import { FactorMapView } from "@/components/factor-map-view";

type ViewId = "dashboard" | "regression" | "crossval" | "backtest" | "factormap";

const VIEWS: { id: ViewId; label: string; icon: any }[] = [
  { id: "dashboard", label: "Factor Dashboard", icon: LayoutDashboard },
  { id: "regression", label: "Time-Series Regression", icon: TrendingUp },
  { id: "crossval", label: "Cross-Validation", icon: GitCompare },
  { id: "backtest", label: "Factor Backtester", icon: FlaskConical },
  { id: "factormap", label: "Factor Map", icon: Network },
];

const ALL_FACTORS = Object.keys(FACTOR_META);

const FACTOR_FAMILIES = (() => {
  const groups: Record<string, string[]> = {};
  for (const [key, meta] of Object.entries(FACTOR_META)) {
    if (!groups[meta.family]) groups[meta.family] = [];
    groups[meta.family].push(key);
  }
  return groups;
})();

const FAMILY_ORDER = ["Fama-French", "Technology", "Healthcare", "Clean Energy", "Sectors", "Commodities", "Alternatives", "International"];

const DATE_PRESETS = [
  { label: "1Y", months: 12 },
  { label: "3Y", months: 36 },
  { label: "5Y", months: 60 },
  { label: "10Y", months: 120 },
  { label: "MAX", months: 0 },
];

export default function FactorLensPage() {
  const [activeView, setActiveView] = useState<ViewId>("dashboard");
  const [selectedPortfolio, setSelectedPortfolio] = useState("US Equity Growth");
  const [selectedFactors, setSelectedFactors] = useState<string[]>(FACTOR_FAMILIES["Fama-French"] || ALL_FACTORS);
  const [rollingWindow, setRollingWindow] = useState(36);
  const [confidenceLevel, setConfidenceLevel] = useState<number>(0.95);
  const [datePreset, setDatePreset] = useState("MAX");
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({ "Fama-French": true });

  const { data: factorData, isLoading: factorsLoading } = useQuery<FactorReturnRow[]>({
    queryKey: ["/api/factors"],
    refetchInterval: 5 * 60 * 1000,
    refetchOnWindowFocus: true,
    staleTime: 10 * 60 * 1000,
  });

  const { data: macroData, isLoading: macroLoading } = useQuery<MacroDataRow[]>({
    queryKey: ["/api/macro"],
    refetchInterval: 5 * 60 * 1000,
    refetchOnWindowFocus: true,
    staleTime: 10 * 60 * 1000,
  });

  const { data: dataStatus } = useQuery<Record<string, any>>({
    queryKey: ["/api/data-status"],
    refetchInterval: 2 * 60 * 1000,
    refetchOnWindowFocus: true,
    staleTime: 60 * 1000,
  });

  const refreshMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch("/api/refresh", { method: "POST" });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/factors"] });
      queryClient.invalidateQueries({ queryKey: ["/api/macro"] });
      queryClient.invalidateQueries({ queryKey: ["/api/data-status"] });
    },
  });

  const filteredData = useMemo(() => {
    if (!factorData) return { dates: [] as string[], matrix: {} as Record<string, (number | null)[]> };

    let filtered = factorData;

    if (datePreset !== "MAX") {
      const preset = DATE_PRESETS.find(p => p.label === datePreset);
      if (preset) {
        const cutoff = new Date();
        cutoff.setMonth(cutoff.getMonth() - preset.months);
        const cutoffStr = cutoff.toISOString().slice(0, 10);
        filtered = filtered.filter(r => r.date >= cutoffStr);
      }
    }

    filtered = filtered.filter(r => selectedFactors.includes(r.factorName));
    return pivotFactorData(filtered);
  }, [factorData, selectedFactors, datePreset]);

  const portfolio = PRESET_PORTFOLIOS[selectedPortfolio] || PRESET_PORTFOLIOS["US Equity Growth"];

  const overallStatus = useMemo(() => {
    if (!dataStatus) return "loading";
    const sources = Object.values(dataStatus);
    if (sources.some((s: any) => s.status === "error")) return "error";
    if (sources.some((s: any) => {
      const age = Date.now() - new Date(s.lastFetched).getTime();
      return age > 4.5 * 60 * 60 * 1000;
    })) return "stale";
    return "live";
  }, [dataStatus]);

  const toggleFactor = useCallback((factor: string) => {
    setSelectedFactors(prev =>
      prev.includes(factor) ? prev.filter(f => f !== factor) : [...prev, factor]
    );
  }, []);

  const exportData = useCallback(() => {
    const exportObj = {
      portfolio: selectedPortfolio,
      factors: selectedFactors,
      datePreset,
      rollingWindow,
      confidenceLevel,
      data: filteredData,
      exportedAt: new Date().toISOString(),
    };
    const blob = new Blob([JSON.stringify(exportObj, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `factorlens-export-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }, [selectedPortfolio, selectedFactors, datePreset, rollingWindow, confidenceLevel, filteredData]);

  const isLoading = factorsLoading || macroLoading;
  const hasData = filteredData.dates.length > 0;

  return (
    <div className="flex h-screen bg-background" data-testid="factor-lens-app">
      {sidebarOpen && (
        <aside className="w-60 flex-shrink-0 border-r border-border flex flex-col bg-[hsl(220,18%,8%)]">
          <div className="p-4 border-b border-border">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-md bg-primary flex items-center justify-center">
                <TrendingUp className="w-4 h-4 text-primary-foreground" />
              </div>
              <div>
                <h1 className="text-sm font-semibold text-foreground font-mono-nums tracking-tight">FactorLens</h1>
                <span className="text-[10px] text-muted-foreground">Institutional Factor Analysis</span>
              </div>
            </div>
          </div>

          <nav className="flex-1 p-2 space-y-0.5">
            {VIEWS.map(view => {
              const Icon = view.icon;
              const isActive = activeView === view.id;
              return (
                <button
                  key={view.id}
                  onClick={() => setActiveView(view.id)}
                  data-testid={`nav-${view.id}`}
                  className={`w-full flex items-center gap-2 px-3 py-2 rounded-md text-xs transition-colors ${
                    isActive
                      ? "bg-primary/15 text-primary"
                      : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{view.label}</span>
                </button>
              );
            })}
          </nav>

          <div className="p-3 border-t border-border space-y-3">
            <div>
              <label className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">Portfolio</label>
              <Select value={selectedPortfolio} onValueChange={setSelectedPortfolio}>
                <SelectTrigger className="mt-1 h-8 text-xs" data-testid="select-portfolio">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.keys(PRESET_PORTFOLIOS).map(p => (
                    <SelectItem key={p} value={p}>{p}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <label className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">Date Range</label>
              <div className="flex gap-1 mt-1 flex-wrap">
                {DATE_PRESETS.map(p => (
                  <Button
                    key={p.label}
                    size="sm"
                    variant={datePreset === p.label ? "default" : "secondary"}
                    className="h-6 px-2 text-[10px]"
                    onClick={() => setDatePreset(p.label)}
                    data-testid={`date-${p.label}`}
                  >
                    {p.label}
                  </Button>
                ))}
              </div>
            </div>

            <div>
              <label className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">
                Rolling Window: {rollingWindow}M
              </label>
              <Slider
                value={[rollingWindow]}
                onValueChange={([v]) => setRollingWindow(v)}
                min={12}
                max={60}
                step={6}
                className="mt-1"
                data-testid="slider-window"
              />
            </div>

            <div>
              <label className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">Confidence</label>
              <Select value={String(confidenceLevel)} onValueChange={v => setConfidenceLevel(Number(v))}>
                <SelectTrigger className="mt-1 h-8 text-xs" data-testid="select-confidence">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="0.9">90%</SelectItem>
                  <SelectItem value="0.95">95%</SelectItem>
                  <SelectItem value="0.99">99%</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <label className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">Factors</label>
              <div className="mt-1 space-y-0.5 max-h-64 overflow-y-auto pr-1" data-testid="factor-groups">
                {FAMILY_ORDER.filter(fam => FACTOR_FAMILIES[fam]).map(family => {
                  const factors = FACTOR_FAMILIES[family];
                  const isExpanded = expandedGroups[family] ?? false;
                  const selectedInGroup = factors.filter(f => selectedFactors.includes(f)).length;
                  const allSelected = selectedInGroup === factors.length;
                  return (
                    <div key={family} className="mb-1">
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => setExpandedGroups(prev => ({ ...prev, [family]: !isExpanded }))}
                          className="flex items-center gap-1 flex-1 text-[10px] font-semibold text-muted-foreground hover:text-foreground py-0.5"
                          data-testid={`group-toggle-${family.replace(/[\s/]/g, "-")}`}
                        >
                          <ChevronRight className={`w-3 h-3 transition-transform ${isExpanded ? "rotate-90" : ""}`} />
                          <span>{family}</span>
                          <Badge variant="secondary" className="text-[8px] h-3.5 px-1 ml-auto font-mono-nums">
                            {selectedInGroup}/{factors.length}
                          </Badge>
                        </button>
                        <Checkbox
                          checked={allSelected}
                          onCheckedChange={() => {
                            if (allSelected) {
                              setSelectedFactors(prev => prev.filter(f => !factors.includes(f)));
                            } else {
                              setSelectedFactors(prev => [...new Set([...prev, ...factors])]);
                            }
                          }}
                          className="h-3 w-3"
                          data-testid={`checkbox-group-${family.replace(/[\s/]/g, "-")}`}
                        />
                      </div>
                      {isExpanded && (
                        <div className="ml-4 space-y-0.5 mt-0.5">
                          {factors.map(f => (
                            <Tooltip key={f} delayDuration={300}>
                              <TooltipTrigger asChild>
                                <label className="flex items-center gap-1.5 text-[11px] text-foreground cursor-pointer">
                                  <Checkbox
                                    checked={selectedFactors.includes(f)}
                                    onCheckedChange={() => toggleFactor(f)}
                                    className="h-3 w-3"
                                    data-testid={`checkbox-${f}`}
                                  />
                                  <span
                                    className="w-2 h-2 rounded-full flex-shrink-0"
                                    style={{ backgroundColor: FACTOR_META[f]?.color }}
                                  />
                                  <span className="font-mono-nums truncate">
                                    {f.replace("_", "-")}
                                  </span>
                                </label>
                              </TooltipTrigger>
                              <TooltipContent
                                side="right"
                                className="max-w-xs text-xs leading-relaxed bg-[hsl(220,18%,10%)] border-[hsl(220,14%,20%)] text-[hsl(210,20%,85%)] p-3"
                                data-testid={`tooltip-factor-${f}`}
                              >
                                <div className="font-medium text-blue-400 mb-1">{FACTOR_META[f]?.name || f}</div>
                                <div>{FACTOR_META[f]?.description || "No description available."}</div>
                              </TooltipContent>
                            </Tooltip>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="p-3 border-t border-border flex gap-1">
            <Button size="sm" variant="secondary" className="flex-1 h-7 text-[10px]" onClick={exportData} data-testid="button-export">
              <Download className="w-3 h-3 mr-1" />
              Export
            </Button>
            <Button
              size="sm"
              variant="secondary"
              className="flex-1 h-7 text-[10px]"
              onClick={() => refreshMutation.mutate()}
              disabled={refreshMutation.isPending}
              data-testid="button-refresh"
            >
              <RefreshCw className={`w-3 h-3 mr-1 ${refreshMutation.isPending ? "animate-spin" : ""}`} />
              Refresh
            </Button>
          </div>
        </aside>
      )}

      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-10 border-b border-border flex items-center justify-between gap-2 px-3 bg-[hsl(220,18%,8%)]">
          <div className="flex items-center gap-2">
            <Button
              size="icon"
              variant="ghost"
              className="h-7 w-7"
              onClick={() => setSidebarOpen(!sidebarOpen)}
              data-testid="button-sidebar-toggle"
            >
              {sidebarOpen ? <ChevronLeft className="w-3.5 h-3.5" /> : <Menu className="w-3.5 h-3.5" />}
            </Button>
            <h2 className="text-sm font-medium text-foreground" data-testid="view-title">
              {VIEWS.find(v => v.id === activeView)?.label}
            </h2>
          </div>

          <div className="flex items-center gap-3">
            {selectedFactors.length > 7 && (
              <Tooltip>
                <TooltipTrigger>
                  <Badge variant="destructive" className="text-[10px]" data-testid="badge-overfitting">
                    <AlertTriangle className="w-3 h-3 mr-1" />
                    Dimensionality Risk
                  </Badge>
                </TooltipTrigger>
                <TooltipContent>
                  <p className="text-xs">Factor count ({selectedFactors.length}) approaches sample size constraint. Consider regularization.</p>
                </TooltipContent>
              </Tooltip>
            )}

            <div className="flex items-center gap-1.5">
              <span className="text-[10px] text-muted-foreground">Portfolio:</span>
              <span className="text-[10px] font-mono-nums text-foreground" data-testid="text-portfolio">
                {portfolio.map(h => h.ticker).join(", ")}
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              <span className="text-[10px] text-muted-foreground">Data:</span>
              <Tooltip>
                <TooltipTrigger>
                  <div className="flex items-center gap-1" data-testid="status-indicator">
                    <Circle className={`w-2 h-2 fill-current ${
                      overallStatus === "live" ? "text-emerald-400" :
                      overallStatus === "stale" ? "text-amber-400" :
                      overallStatus === "error" ? "text-red-400" : "text-muted-foreground"
                    }`} />
                    <span className="text-[10px] font-mono-nums capitalize">{overallStatus}</span>
                  </div>
                </TooltipTrigger>
                <TooltipContent className="max-w-xs">
                  {dataStatus && Object.entries(dataStatus).map(([source, info]: [string, any]) => (
                    <div key={source} className="text-xs py-0.5">
                      <span className="font-medium">{source}:</span>{" "}
                      <span className={info.status === "success" ? "text-emerald-400" : "text-red-400"}>
                        {info.status}
                      </span>
                      {info.recordCount && <span className="text-muted-foreground"> ({info.recordCount} records)</span>}
                    </div>
                  ))}
                </TooltipContent>
              </Tooltip>
            </div>

            <div className="text-[10px] text-muted-foreground font-mono-nums" data-testid="text-data-points">
              {filteredData.dates.length} periods
            </div>
          </div>
        </header>

        <main className="flex-1 overflow-auto p-4 bg-background">
          {isLoading && !hasData ? (
            <div className="flex items-center justify-center h-full">
              <div className="text-center space-y-3">
                <RefreshCw className="w-8 h-8 animate-spin text-primary mx-auto" />
                <p className="text-sm text-muted-foreground">Loading factor data from Kenneth French & FRED...</p>
                <p className="text-xs text-muted-foreground">First load may take a moment as data is fetched from source</p>
              </div>
            </div>
          ) : !hasData ? (
            <div className="flex items-center justify-center h-full">
              <div className="text-center space-y-3">
                <AlertTriangle className="w-8 h-8 text-amber-400 mx-auto" />
                <p className="text-sm text-foreground">No factor data available</p>
                <p className="text-xs text-muted-foreground">Try refreshing or adjusting your filters</p>
                <Button size="sm" onClick={() => refreshMutation.mutate()} data-testid="button-refresh-empty">
                  <RefreshCw className="w-3 h-3 mr-1" />
                  Refresh Data
                </Button>
              </div>
            </div>
          ) : (
            <>
              {activeView === "dashboard" && (
                <FactorDashboard
                  data={filteredData}
                  macroData={macroData || []}
                  selectedFactors={selectedFactors}
                  portfolio={portfolio}
                />
              )}
              {activeView === "regression" && (
                <RegressionView
                  data={filteredData}
                  selectedFactors={selectedFactors}
                  rollingWindow={rollingWindow}
                  confidenceLevel={confidenceLevel}
                  portfolio={portfolio}
                />
              )}
              {activeView === "crossval" && (
                <CrossValidationView
                  data={filteredData}
                  macroData={macroData || []}
                  dataStatus={dataStatus || {}}
                  selectedFactors={selectedFactors}
                />
              )}
              {activeView === "backtest" && (
                <BacktesterView
                  data={filteredData}
                  macroData={macroData || []}
                  selectedFactors={selectedFactors}
                />
              )}
              {activeView === "factormap" && (
                <FactorMapView
                  data={filteredData}
                  selectedFactors={selectedFactors}
                />
              )}
            </>
          )}
        </main>
      </div>
    </div>
  );
}
