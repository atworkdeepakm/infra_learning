import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Maximize2,
  RotateCcw,
  Tag,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { SIMPLE_OBJECT_MODELS } from '../../data/objectModels';
import { ObjectModelNode } from '../../types/infra';
import { DOMAIN_THEME } from '../../utils/domainColors';

function computeEdgeGeometry(
  from: { x: number; y: number },
  to: { x: number; y: number },
  curve = 0
): { d: string; labelX: number; labelY: number } {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const dist = Math.hypot(dx, dy) || 1;
  const radius = 36;

  const ux = dx / dist;
  const uy = dy / dist;
  const sx = from.x + ux * radius;
  const sy = from.y + uy * radius;
  const ex = to.x - ux * (radius + 6);
  const ey = to.y - uy * (radius + 6);

  const nx = -uy;
  const ny = ux;
  const cx = (sx + ex) / 2 + nx * curve;
  const cy = (sy + ey) / 2 + ny * curve;

  const d =
    curve !== 0
      ? `M ${sx} ${sy} Q ${cx} ${cy}, ${ex} ${ey}`
      : `M ${sx} ${sy} L ${ex} ${ey}`;

  const labelX = curve !== 0 ? 0.25 * sx + 0.5 * cx + 0.25 * ex : (sx + ex) / 2;
  const labelY = curve !== 0 ? 0.25 * sy + 0.5 * cy + 0.25 * ey : (sy + ey) / 2;

  return { d, labelX, labelY };
}

export const SimpleObjectModelView: React.FC = () => {
  const [activeModelId, setActiveModelId] = useState<string>(SIMPLE_OBJECT_MODELS[0].id);
  const [showCardinality, setShowCardinality] = useState<boolean>(false);

  const activeModel = useMemo(
    () => SIMPLE_OBJECT_MODELS.find((m) => m.id === activeModelId) ?? SIMPLE_OBJECT_MODELS[0],
    [activeModelId]
  );

  const [nodePositions, setNodePositions] = useState<Record<string, { x: number; y: number }>>(
    {}
  );
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);

  const containerRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 1440, h: 800 });
  const [transform, setTransform] = useState({ tx: 30, ty: 30, scale: 0.9 });
  const transformRef = useRef(transform);
  transformRef.current = transform;

  const panRef = useRef({
    panning: false,
    startX: 0,
    startY: 0,
    origTx: 0,
    origTy: 0,
    moved: false,
  });

  const nodeDragRef = useRef<{
    nodeId: string | null;
    startClientX: number;
    startClientY: number;
    origNodeX: number;
    origNodeY: number;
    moved: boolean;
  }>({
    nodeId: null,
    startClientX: 0,
    startClientY: 0,
    origNodeX: 0,
    origNodeY: 0,
    moved: false,
  });

  useEffect(() => {
    const initial: Record<string, { x: number; y: number }> = {};
    activeModel.nodes.forEach((n) => {
      initial[n.id] = { x: n.x, y: n.y };
    });
    setNodePositions(initial);
    setSelectedNodeId(null);
  }, [activeModel]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const update = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setSize({ w: rect.width, h: rect.height });
      }
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const fitView = useCallback(() => {
    const padX = 36;
    const topSafe = 54;
    const bottomSafe = 60;
    const usableW = Math.max(320, size.w - padX * 2);
    const usableH = Math.max(240, size.h - topSafe - bottomSafe);
    const scale = Math.max(
      0.42,
      Math.min(1.25, Math.min(usableW / activeModel.canvasWidth, usableH / activeModel.canvasHeight))
    );
    const tx = size.w / 2 - (activeModel.canvasWidth / 2) * scale;
    const ty = topSafe + usableH / 2 - (activeModel.canvasHeight / 2) * scale;
    setTransform({ tx, ty, scale });
  }, [activeModel.canvasHeight, activeModel.canvasWidth, size.h, size.w]);

  useEffect(() => {
    if (size.w > 100) fitView();
  }, [fitView, size.w]);

  const handleResetLayout = () => {
    const reset: Record<string, { x: number; y: number }> = {};
    activeModel.nodes.forEach((n) => {
      reset[n.id] = { x: n.x, y: n.y };
    });
    setNodePositions(reset);
    fitView();
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    e.preventDefault();
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;
    const factor = e.deltaY < 0 ? 1.12 : 0.89;
    const cur = transformRef.current;
    const nextScale = Math.max(0.4, Math.min(2.2, cur.scale * factor));
    const ratio = nextScale / cur.scale;
    setTransform({
      scale: nextScale,
      tx: mx - (mx - cur.tx) * ratio,
      ty: my - (my - cur.ty) * ratio,
    });
  };

  const handlePointerDownCanvas = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button, [data-om-node="true"]')) return;
    panRef.current = {
      panning: true,
      startX: e.clientX,
      startY: e.clientY,
      origTx: transformRef.current.tx,
      origTy: transformRef.current.ty,
      moved: false,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (nodeDragRef.current.nodeId) {
      const dx = (e.clientX - nodeDragRef.current.startClientX) / transformRef.current.scale;
      const dy = (e.clientY - nodeDragRef.current.startClientY) / transformRef.current.scale;
      if (Math.hypot(dx, dy) > 3) nodeDragRef.current.moved = true;
      const nid = nodeDragRef.current.nodeId;
      setNodePositions((prev) => ({
        ...prev,
        [nid]: {
          x: nodeDragRef.current.origNodeX + dx,
          y: nodeDragRef.current.origNodeY + dy,
        },
      }));
      return;
    }

    if (panRef.current.panning) {
      const dx = e.clientX - panRef.current.startX;
      const dy = e.clientY - panRef.current.startY;
      if (Math.hypot(dx, dy) > 4) panRef.current.moved = true;
      setTransform((cur) => ({
        ...cur,
        tx: panRef.current.origTx + dx,
        ty: panRef.current.origTy + dy,
      }));
    }
  };

  const handlePointerUp = () => {
    if (nodeDragRef.current.nodeId) {
      if (!nodeDragRef.current.moved) {
        const nid = nodeDragRef.current.nodeId;
        setSelectedNodeId((prev) => (prev === nid ? null : nid));
      }
      nodeDragRef.current.nodeId = null;
    } else if (panRef.current.panning) {
      if (!panRef.current.moved) {
        setSelectedNodeId(null);
      }
      panRef.current.panning = false;
    }
  };

  const zoomBy = (factor: number) => {
    const cur = transformRef.current;
    const cx = size.w / 2;
    const cy = size.h / 2;
    const nextScale = Math.max(0.4, Math.min(2.2, cur.scale * factor));
    const ratio = nextScale / cur.scale;
    setTransform({
      scale: nextScale,
      tx: cx - (cx - cur.tx) * ratio,
      ty: cy - (cy - cur.ty) * ratio,
    });
  };

  const { connectedNodeIds, connectedEdgeIds, selectedJoinKeys } = useMemo(() => {
    const cNodes = new Set<string>();
    const cEdges = new Set<string>();
    const keys = new Set<string>();
    if (!selectedNodeId) {
      return {
        connectedNodeIds: cNodes,
        connectedEdgeIds: cEdges,
        selectedJoinKeys: [] as string[],
      };
    }
    cNodes.add(selectedNodeId);
    activeModel.edges.forEach((edge) => {
      if (edge.from === selectedNodeId || edge.to === selectedNodeId) {
        cEdges.add(edge.id);
        cNodes.add(edge.from);
        cNodes.add(edge.to);
        keys.add(edge.joinKey);
      }
    });
    return {
      connectedNodeIds: cNodes,
      connectedEdgeIds: cEdges,
      selectedJoinKeys: Array.from(keys),
    };
  }, [activeModel.edges, selectedNodeId]);

  const selectedNode: ObjectModelNode | null = useMemo(
    () => activeModel.nodes.find((n) => n.id === selectedNodeId) ?? null,
    [activeModel.nodes, selectedNodeId]
  );

  return (
    <div className="flex h-full w-full flex-col bg-[#0b0f19] pt-[52px]">
      {/* Ultra-Clean Top Pill Selector Bar (No Cluttered Sidebars) */}
      <div className="z-20 flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-slate-800/90 bg-[#0f172a] px-4 py-1.5">
        <div className="flex flex-wrap items-center gap-1">
          {SIMPLE_OBJECT_MODELS.map((model) => {
            const active = model.id === activeModel.id;
            const theme = DOMAIN_THEME[model.domain];
            return (
              <button
                key={model.id}
                type="button"
                onClick={() => setActiveModelId(model.id)}
                className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${active
                  ? 'border-purple-400/70 bg-purple-500/20 text-white shadow-sm'
                  : 'border-slate-800 bg-[#0b0f19] text-slate-300 hover:border-slate-600 hover:text-white'
                  }`}
              >
                <span
                  style={{ backgroundColor: theme.hex }}
                  className="h-2 w-2 shrink-0 rounded-full"
                />
                <span>{model.shortName}</span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setShowCardinality((v) => !v)}
            className={`flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition ${showCardinality
              ? 'border-purple-400/65 bg-purple-500/20 text-purple-200'
              : 'border-slate-700 bg-[#0b0f19] text-slate-300 hover:border-slate-500'
              }`}
          >
            <Tag className="h-3 w-3" />
            <span>Show Cardinality</span>
          </button>

          <button
            type="button"
            onClick={handleResetLayout}
            className="flex items-center gap-1 rounded-lg border border-slate-700 bg-[#0b0f19] px-2.5 py-1 text-[11px] font-semibold text-slate-200 transition hover:border-purple-400 hover:text-white"
          >
            <RotateCcw className="h-3 w-3 text-purple-400" />
            <span>Reset Layout</span>
          </button>
        </div>
      </div>

      {/* Minimal Arrows.app-Style Node-and-Connector Graph Canvas */}
      <div
        ref={containerRef}
        onWheel={handleWheel}
        onPointerDown={handlePointerDownCanvas}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
        style={{
          backgroundImage: 'radial-gradient(rgba(148, 163, 184, 0.14) 1px, transparent 1px)',
          backgroundSize: '24px 24px',
        }}
        className="relative flex-1 cursor-grab overflow-hidden bg-[#0b0f19] active:cursor-grabbing"
      >
        <div
          style={{
            width: activeModel.canvasWidth,
            height: activeModel.canvasHeight,
            transform: `translate(${transform.tx}px, ${transform.ty}px) scale(${transform.scale})`,
            transformOrigin: '0 0',
          }}
          className="relative"
        >
          {/* Directed Join-Key Arrows ONLY */}
          <svg
            width={activeModel.canvasWidth}
            height={activeModel.canvasHeight}
            className="pointer-events-none absolute inset-0 overflow-visible"
          >
            <defs>
              <marker
                id="om-arrow"
                viewBox="0 0 10 10"
                refX="8"
                refY="5"
                markerWidth="6.5"
                markerHeight="6.5"
                orient="auto-start-reverse"
              >
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#64748b" />
              </marker>
              <marker
                id="om-arrow-active"
                viewBox="0 0 10 10"
                refX="8"
                refY="5"
                markerWidth="7"
                markerHeight="7"
                orient="auto-start-reverse"
              >
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#c084fc" />
              </marker>
            </defs>

            {activeModel.edges.map((edge) => {
              const fromPos = nodePositions[edge.from];
              const toPos = nodePositions[edge.to];
              if (!fromPos || !toPos) return null;

              const isHighlighted = !selectedNodeId || connectedEdgeIds.has(edge.id);
              const isFocus = Boolean(selectedNodeId && connectedEdgeIds.has(edge.id));
              const { d, labelX, labelY } = computeEdgeGeometry(fromPos, toPos, edge.curve ?? 0);
              const textLabel =
                showCardinality && edge.cardinality
                  ? `${edge.joinKey} (${edge.cardinality})`
                  : edge.joinKey;
              const pillW = Math.max(76, textLabel.length * 6.3 + 16);

              return (
                <g
                  key={edge.id}
                  style={{ opacity: isHighlighted ? 1 : 0.14 }}
                  className="transition-opacity duration-150"
                >
                  <path
                    d={d}
                    fill="none"
                    stroke={isFocus ? '#c084fc' : '#475569'}
                    strokeWidth={isFocus ? 2.4 : 1.7}
                    markerEnd={isFocus ? 'url(#om-arrow-active)' : 'url(#om-arrow)'}
                  />
                  <g transform={`translate(${labelX}, ${labelY})`}>
                    <rect
                      x={-pillW / 2}
                      y={-10}
                      width={pillW}
                      height={20}
                      rx={6}
                      fill="#0b0f19"
                      stroke={isFocus ? '#c084fc' : '#334155'}
                      strokeWidth={isFocus ? 1.2 : 0.8}
                    />
                    <text
                      x={0}
                      y={3.5}
                      textAnchor="middle"
                      fill={isFocus ? '#f3e8ff' : '#cbd5e1'}
                      fontSize={9.5}
                      fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                      fontWeight={600}
                    >
                      {textLabel}
                    </text>
                  </g>
                </g>
              );
            })}
          </svg>

          {/* Clean Circular / Pill Entity Nodes (ONLY Entity Name) */}
          {activeModel.nodes.map((node) => {
            const pos = nodePositions[node.id] ?? { x: node.x, y: node.y };
            const theme = DOMAIN_THEME[node.category];
            const isSelected = selectedNodeId === node.id;
            const isConnected = !selectedNodeId || connectedNodeIds.has(node.id);

            return (
              <div
                key={node.id}
                data-om-node="true"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  nodeDragRef.current = {
                    nodeId: node.id,
                    startClientX: e.clientX,
                    startClientY: e.clientY,
                    origNodeX: pos.x,
                    origNodeY: pos.y,
                    moved: false,
                  };
                }}
                style={{
                  left: pos.x,
                  top: pos.y,
                  transform: 'translate(-50%, -50%)',
                  borderColor: isSelected ? '#ffffff' : theme.hex,
                  boxShadow: isSelected
                    ? `0 0 24px ${theme.hex}66`
                    : '0 6px 18px rgba(0, 0, 0, 0.45)',
                  opacity: isConnected ? 1 : 0.18,
                }}
                className="absolute flex min-w-[104px] max-w-[152px] cursor-pointer items-center justify-center rounded-full border-2 bg-[#111827] px-3.5 py-2.5 text-center transition-opacity duration-150 hover:scale-105"
              >
                <span className="text-xs font-bold leading-tight text-slate-100">
                  {node.label}
                </span>
              </div>
            );
          })}
        </div>

        {/* Bottom Zoom Controls */}
        <div className="pointer-events-auto absolute bottom-3 left-3 z-20 flex items-center gap-1 rounded-xl border border-slate-800 bg-[#0f172a]/95 p-1 text-xs shadow-xl">
          <button
            type="button"
            onClick={() => zoomBy(0.85)}
            className="rounded-lg p-1.5 text-slate-300 transition hover:bg-slate-800 hover:text-white"
            title="Zoom out"
          >
            <ZoomOut className="h-3.5 w-3.5" />
          </button>
          <span className="min-w-[42px] text-center font-mono text-[10.5px] font-semibold text-purple-300">
            {Math.round(transform.scale * 100)}%
          </span>
          <button
            type="button"
            onClick={() => zoomBy(1.18)}
            className="rounded-lg p-1.5 text-slate-300 transition hover:bg-slate-800 hover:text-white"
            title="Zoom in"
          >
            <ZoomIn className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={fitView}
            className="flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2 py-1 text-[10.5px] font-medium text-slate-200 transition hover:border-purple-400"
            title="Fit graph"
          >
            <Maximize2 className="h-3 w-3 text-purple-400" />
            <span>Fit</span>
          </button>
        </div>

        {/* Tiny 1-Line Bottom Strip When Node Clicked */}
        {selectedNode && (
          <div
            data-testid="om-bottom-bar"
            className="pointer-events-auto absolute bottom-3 left-1/2 z-20 max-w-[90%] -translate-x-1/2 truncate rounded-xl border border-purple-500/45 bg-[#0f172a]/95 px-4 py-2 font-mono text-xs text-slate-100 shadow-2xl backdrop-blur-md"
          >
            <span className="font-bold text-white">{selectedNode.label}</span>
            <span className="text-purple-400"> -&gt; Connected via </span>
            <span className="text-purple-200">[{selectedJoinKeys.join(', ')}]</span>
          </div>
        )}
      </div>
    </div>
  );
};
