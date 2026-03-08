import { useState, useEffect, useRef, useMemo, useCallback, memo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { FACTOR_META, computeCorrelationMatrix, computeRollingStats, filterNulls } from "@/lib/factorEngine";
import { InfoLabel, EducationalHint } from "@/components/info-tooltip";

interface Props {
  data: { dates: string[]; matrix: Record<string, (number | null)[]> };
  selectedFactors: string[];
}

interface Node {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  color: string;
  label: string;
}

interface Edge {
  source: string;
  target: string;
  correlation: number;
  thickness: number;
}

export const FactorMapView = memo(function FactorMapView({ data, selectedFactors }: Props) {
  const svgRef = useRef<SVGSVGElement>(null);
  const [selectedNode, setSelectedNode] = useState<string | null>(null);
  const [dimensions, setDimensions] = useState({ width: 800, height: 500 });

  const factorsWithData = useMemo(() => {
    return selectedFactors.filter(f => data.matrix[f] && data.matrix[f].length >= 12);
  }, [selectedFactors, data]);

  const corrMatrix = useMemo(() => {
    return computeCorrelationMatrix(data.matrix, factorsWithData);
  }, [data, factorsWithData]);

  const factorVolatilities = useMemo(() => {
    const result: Record<string, number> = {};
    for (const f of factorsWithData) {
      const returns = filterNulls(data.matrix[f]);
      const mean = returns.reduce((a, b) => a + b, 0) / returns.length;
      const variance = returns.reduce((a, b) => a + (b - mean) ** 2, 0) / (returns.length - 1);
      result[f] = Math.sqrt(variance) * Math.sqrt(12);
    }
    return result;
  }, [data, factorsWithData]);

  const edges = useMemo(() => {
    const result: Edge[] = [];
    for (let i = 0; i < factorsWithData.length; i++) {
      for (let j = i + 1; j < factorsWithData.length; j++) {
        const corr = corrMatrix[i][j];
        result.push({
          source: factorsWithData[i],
          target: factorsWithData[j],
          correlation: corr,
          thickness: Math.abs(corr) * 4 + 0.5,
        });
      }
    }
    return result;
  }, [factorsWithData, corrMatrix]);

  const [nodes, setNodes] = useState<Node[]>([]);
  const nodesRef = useRef<Node[]>([]);
  const simRunning = useRef(false);

  const factorIndexMap = useMemo(() => {
    const map = new Map<string, number>();
    factorsWithData.forEach((f, i) => map.set(f, i));
    return map;
  }, [factorsWithData]);

  useEffect(() => {
    const cx = dimensions.width / 2;
    const cy = dimensions.height / 2;
    const radius = Math.min(cx, cy) * 0.6;
    const maxVol = Math.max(...Object.values(factorVolatilities), 0.01);

    const initialNodes: Node[] = factorsWithData.map((f, i) => {
      const angle = (2 * Math.PI * i) / factorsWithData.length;
      const vol = factorVolatilities[f] || 0;
      const nodeRadius = 15 + (vol / maxVol) * 25;
      return {
        id: f,
        x: cx + radius * Math.cos(angle),
        y: cy + radius * Math.sin(angle),
        vx: 0,
        vy: 0,
        radius: nodeRadius,
        color: FACTOR_META[f]?.color || "#666",
        label: f.replace("_", "-"),
      };
    });

    nodesRef.current = initialNodes;
    setNodes(initialNodes);
  }, [factorsWithData, factorVolatilities, dimensions]);

  useEffect(() => {
    if (nodesRef.current.length === 0) return;
    if (simRunning.current) return;
    simRunning.current = true;

    let animationId: number;
    let frameCount = 0;
    const maxFrames = 120;
    const renderInterval = 3;

    const simulate = () => {
      if (frameCount >= maxFrames) {
        setNodes([...nodesRef.current.map(n => ({ ...n }))]);
        simRunning.current = false;
        return;
      }
      frameCount++;

      const ns = nodesRef.current;
      const cx = dimensions.width / 2;
      const cy = dimensions.height / 2;
      const len = ns.length;

      for (let i = 0; i < len; i++) {
        let fx = 0, fy = 0;

        for (let j = 0; j < len; j++) {
          if (i === j) continue;
          const dx = ns[j].x - ns[i].x;
          const dy = ns[j].y - ns[i].y;
          const distSq = Math.max(dx * dx + dy * dy, 1);
          const dist = Math.sqrt(distSq);

          const repulsion = -5000 / distSq;
          const invDist = 1 / dist;
          fx += dx * invDist * repulsion;
          fy += dy * invDist * repulsion;

          const fi = factorIndexMap.get(ns[i].id);
          const fj = factorIndexMap.get(ns[j].id);
          if (fi !== undefined && fj !== undefined) {
            const corr = corrMatrix[fi][fj];
            const absCorr = Math.abs(corr);
            const spring = absCorr * 0.05;
            const targetDist = (1 - absCorr) * 200 + 80;
            const springForce = (dist - targetDist) * spring;
            fx += dx * invDist * springForce;
            fy += dy * invDist * springForce;
          }
        }

        fx += (cx - ns[i].x) * 0.001;
        fy += (cy - ns[i].y) * 0.001;

        const damping = 0.85;
        ns[i].vx = (ns[i].vx + fx * 0.01) * damping;
        ns[i].vy = (ns[i].vy + fy * 0.01) * damping;
        ns[i].x += ns[i].vx;
        ns[i].y += ns[i].vy;

        ns[i].x = Math.max(ns[i].radius + 10, Math.min(dimensions.width - ns[i].radius - 10, ns[i].x));
        ns[i].y = Math.max(ns[i].radius + 10, Math.min(dimensions.height - ns[i].radius - 10, ns[i].y));
      }

      if (frameCount % renderInterval === 0 || frameCount === maxFrames) {
        setNodes([...ns.map(n => ({ ...n }))]);
      }

      animationId = requestAnimationFrame(simulate);
    };

    animationId = requestAnimationFrame(simulate);
    return () => {
      cancelAnimationFrame(animationId);
      simRunning.current = false;
    };
  }, [nodesRef.current.length, factorIndexMap, corrMatrix, dimensions]);

  const selectedNodeInfo = useMemo(() => {
    if (!selectedNode || !data.matrix[selectedNode]) return null;
    const returns = filterNulls(data.matrix[selectedNode]);
    const stats = computeRollingStats(returns, returns.length);
    const latest = stats[stats.length - 1];
    const meta = FACTOR_META[selectedNode];

    const factorIdx = factorsWithData.indexOf(selectedNode);
    const correlations: Array<{ factor: string; corr: number }> = [];
    if (factorIdx >= 0) {
      for (let j = 0; j < factorsWithData.length; j++) {
        if (j !== factorIdx) {
          correlations.push({
            factor: factorsWithData[j],
            corr: corrMatrix[factorIdx][j],
          });
        }
      }
      correlations.sort((a, b) => Math.abs(b.corr) - Math.abs(a.corr));
    }

    return {
      factor: selectedNode,
      name: meta?.name || selectedNode,
      description: meta?.description || "",
      family: meta?.family || "Unknown",
      color: meta?.color || "#666",
      annReturn: (latest?.mean || 0) * 100,
      annVol: (latest?.vol || 0) * 100,
      sharpe: latest?.sharpe || 0,
      observations: returns.length,
      correlations: correlations.slice(0, 5),
    };
  }, [selectedNode, data, factorsWithData, corrMatrix]);

  const diversificationScore = useMemo(() => {
    if (factorsWithData.length < 2) return 100;
    let totalCorr = 0;
    let count = 0;
    for (let i = 0; i < factorsWithData.length; i++) {
      for (let j = i + 1; j < factorsWithData.length; j++) {
        totalCorr += Math.abs(corrMatrix[i][j]);
        count++;
      }
    }
    const avgCorr = count > 0 ? totalCorr / count : 0;
    return Math.round((1 - avgCorr) * 100);
  }, [factorsWithData, corrMatrix]);

  useEffect(() => {
    const container = svgRef.current?.parentElement;
    if (!container) return;
    const observer = new ResizeObserver(entries => {
      for (const entry of entries) {
        setDimensions({
          width: entry.contentRect.width,
          height: Math.max(400, entry.contentRect.height),
        });
      }
    });
    observer.observe(container);
    return () => observer.disconnect();
  }, []);

  const nodeMap = useMemo(() => {
    const map: Record<string, Node> = {};
    for (const n of nodes) map[n.id] = n;
    return map;
  }, [nodes]);

  if (factorsWithData.length === 0) {
    return (
      <div className="flex items-center justify-center h-64 text-muted-foreground text-sm">
        Select factors to view the network visualization
      </div>
    );
  }

  return (
    <>
      <EducationalHint storageKey="factormap-intro" icon="book" className="mb-4">
        This network graph visualizes <strong>factor relationships</strong>. Distance between nodes represents correlation — closer nodes move more similarly. Node size reflects volatility. Click any node to see its stats and top correlations. The diversification score on the right measures how independent your selected factors are (higher = better diversification).
      </EducationalHint>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 h-full">
      <div className="lg:col-span-2 space-y-4">
        <Card className="bg-card" data-testid="chart-factor-map">
          <CardHeader className="pb-2 pt-3 px-4">
            <CardTitle className="text-sm font-medium flex items-center justify-between gap-2">
              <InfoLabel term="Factor Network Graph"><span>Factor Network Graph</span></InfoLabel>
              <div className="flex items-center gap-2">
                <Badge variant="secondary" className="text-[10px] font-mono-nums">
                  Diversification: {diversificationScore}/100
                </Badge>
                <div className="flex items-center gap-1 text-[9px] text-muted-foreground">
                  <span>Node = volatility</span>
                  <span className="mx-1">|</span>
                  <span>Edge = |correlation|</span>
                </div>
              </div>
            </CardTitle>
          </CardHeader>
          <CardContent className="px-2 pb-3">
            <div className="relative" style={{ height: dimensions.height }}>
              <svg
                ref={svgRef}
                width="100%"
                height={dimensions.height}
                viewBox={`0 0 ${dimensions.width} ${dimensions.height}`}
                className="cursor-pointer"
              >
                <defs>
                  <filter id="glow">
                    <feGaussianBlur stdDeviation="3" result="coloredBlur" />
                    <feMerge>
                      <feMergeNode in="coloredBlur" />
                      <feMergeNode in="SourceGraphic" />
                    </feMerge>
                  </filter>
                </defs>

                {edges.map((edge, i) => {
                  const source = nodeMap[edge.source];
                  const target = nodeMap[edge.target];
                  if (!source || !target) return null;
                  const isHighlighted = selectedNode === edge.source || selectedNode === edge.target;
                  return (
                    <line
                      key={i}
                      x1={source.x}
                      y1={source.y}
                      x2={target.x}
                      y2={target.y}
                      stroke={edge.correlation > 0 ? "rgba(239,68,68,0.3)" : "rgba(59,130,246,0.3)"}
                      strokeWidth={isHighlighted ? edge.thickness * 2 : edge.thickness}
                      opacity={isHighlighted ? 1 : 0.4}
                    />
                  );
                })}

                {nodes.map(node => {
                  const isSelected = selectedNode === node.id;
                  return (
                    <g
                      key={node.id}
                      onClick={() => setSelectedNode(selectedNode === node.id ? null : node.id)}
                      className="cursor-pointer"
                      data-testid={`node-${node.id}`}
                    >
                      <circle
                        cx={node.x}
                        cy={node.y}
                        r={node.radius}
                        fill={node.color}
                        opacity={isSelected ? 1 : 0.7}
                        stroke={isSelected ? "white" : "transparent"}
                        strokeWidth={isSelected ? 2 : 0}
                        filter={isSelected ? "url(#glow)" : undefined}
                      />
                      <text
                        x={node.x}
                        y={node.y}
                        textAnchor="middle"
                        dominantBaseline="central"
                        className="text-[9px] font-mono-nums fill-white pointer-events-none"
                        style={{ fontFamily: "'JetBrains Mono', monospace" }}
                      >
                        {node.label}
                      </text>
                      <text
                        x={node.x}
                        y={node.y + node.radius + 12}
                        textAnchor="middle"
                        className="text-[8px] pointer-events-none"
                        fill="hsl(220,10%,55%)"
                        style={{ fontFamily: "'JetBrains Mono', monospace" }}
                      >
                        {((factorVolatilities[node.id] || 0) * 100).toFixed(1)}%
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="space-y-4">
        <Card className="bg-card" data-testid="panel-diversification">
          <CardHeader className="pb-2 pt-3 px-4">
            <CardTitle className="text-sm font-medium"><InfoLabel term="Diversification Score"><span>Diversification Score</span></InfoLabel></CardTitle>
          </CardHeader>
          <CardContent className="px-4 pb-3">
            <div className="flex items-center gap-4">
              <div className="relative w-20 h-20">
                <svg viewBox="0 0 36 36" className="w-full h-full">
                  <path
                    d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                    fill="none"
                    stroke="hsl(220,14%,20%)"
                    strokeWidth="3"
                  />
                  <path
                    d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                    fill="none"
                    stroke={diversificationScore >= 70 ? "#10B981" : diversificationScore >= 50 ? "#F59E0B" : "#EF4444"}
                    strokeWidth="3"
                    strokeDasharray={`${diversificationScore}, 100`}
                    strokeLinecap="round"
                  />
                </svg>
                <div className="absolute inset-0 flex items-center justify-center">
                  <span className="text-lg font-mono-nums font-bold text-foreground">{diversificationScore}</span>
                </div>
              </div>
              <div className="flex-1 text-[10px] text-muted-foreground space-y-1">
                <div>Measures <InfoLabel term="Orthogonality" side="right"><span className="underline decoration-dotted cursor-help">orthogonality</span></InfoLabel> of selected factor set.</div>
                <div>0 = perfectly correlated, 100 = fully independent.</div>
                <div className="font-mono-nums text-foreground mt-2">
                  {factorsWithData.length} factors selected
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {selectedNodeInfo && (
          <Card className="bg-card" data-testid="panel-factor-detail">
            <CardHeader className="pb-2 pt-3 px-4">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <div className="w-3 h-3 rounded-full" style={{ backgroundColor: selectedNodeInfo.color }} />
                {selectedNodeInfo.name}
              </CardTitle>
            </CardHeader>
            <CardContent className="px-4 pb-3 space-y-3">
              <p className="text-[10px] text-muted-foreground leading-relaxed">{selectedNodeInfo.description}</p>
              <div className="flex items-center gap-2">
                <Badge variant="secondary" className="text-[9px]">{selectedNodeInfo.family}</Badge>
                <Badge variant="secondary" className="text-[9px] font-mono-nums">{selectedNodeInfo.observations} obs</Badge>
              </div>

              <div className="grid grid-cols-3 gap-2 text-[10px]">
                <div>
                  <InfoLabel term="Ann. Return" side="right"><span className="text-muted-foreground">Ann. Ret</span></InfoLabel>
                  <div className={`font-mono-nums font-medium ${selectedNodeInfo.annReturn >= 0 ? "text-emerald-400" : "text-red-400"}`}>
                    {selectedNodeInfo.annReturn.toFixed(1)}%
                  </div>
                </div>
                <div>
                  <InfoLabel term="Ann. Volatility" side="right"><span className="text-muted-foreground">Ann. Vol</span></InfoLabel>
                  <div className="font-mono-nums font-medium text-foreground">{selectedNodeInfo.annVol.toFixed(1)}%</div>
                </div>
                <div>
                  <InfoLabel term="Sharpe" side="right"><span className="text-muted-foreground">Sharpe</span></InfoLabel>
                  <div className="font-mono-nums font-medium text-foreground">{selectedNodeInfo.sharpe.toFixed(2)}</div>
                </div>
              </div>

              <div>
                <InfoLabel term="Top Correlations" side="right"><span className="text-[10px] text-muted-foreground font-medium mb-1">Top Correlations</span></InfoLabel>
                {selectedNodeInfo.correlations.map(c => (
                  <div key={c.factor} className="flex items-center gap-2 py-0.5 text-[10px]">
                    <div className="w-2 h-2 rounded-full" style={{ backgroundColor: FACTOR_META[c.factor]?.color || "#666" }} />
                    <span className="font-mono-nums text-foreground flex-1">{c.factor.replace("_", "-")}</span>
                    <span className={`font-mono-nums ${c.corr > 0.5 ? "text-red-400" : c.corr < -0.3 ? "text-blue-400" : "text-muted-foreground"}`}>
                      {c.corr.toFixed(3)}
                    </span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {!selectedNodeInfo && (
          <Card className="bg-card">
            <CardContent className="p-4 text-center">
              <p className="text-[11px] text-muted-foreground">Click a node in the graph to view factor details</p>
            </CardContent>
          </Card>
        )}

        <Card className="bg-card" data-testid="table-edge-list">
          <CardHeader className="pb-2 pt-3 px-4">
            <CardTitle className="text-sm font-medium"><InfoLabel term="Pairwise Correlations"><span>Pairwise Correlations</span></InfoLabel></CardTitle>
          </CardHeader>
          <CardContent className="px-4 pb-3 max-h-64 overflow-y-auto">
            <div className="space-y-1">
              {edges
                .sort((a, b) => Math.abs(b.correlation) - Math.abs(a.correlation))
                .map((edge, i) => (
                  <div key={i} className="flex items-center gap-2 text-[10px] py-0.5">
                    <span className="font-mono-nums text-muted-foreground w-16">{edge.source.replace("_", "-")}</span>
                    <span className="text-muted-foreground">-</span>
                    <span className="font-mono-nums text-muted-foreground w-16">{edge.target.replace("_", "-")}</span>
                    <div className="flex-1 h-1.5 bg-muted rounded-full overflow-visible">
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${Math.abs(edge.correlation) * 100}%`,
                          backgroundColor: edge.correlation > 0 ? "#EF4444" : "#3B82F6",
                        }}
                      />
                    </div>
                    <span className={`font-mono-nums w-12 text-right ${
                      Math.abs(edge.correlation) > 0.5 ? "text-amber-400" : "text-muted-foreground"
                    }`}>
                      {edge.correlation.toFixed(3)}
                    </span>
                  </div>
                ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
    </>
  );
});
