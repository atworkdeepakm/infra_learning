import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Maximize2,
  RotateCcw,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  DataCenterDevice,
  DepthLevel,
  FlowCategory,
  StorageProtocol,
} from '../../types/infra';
import {
  DATACENTER_DEVICES,
  DATACENTER_HEIGHT,
  DATACENTER_LINKS,
  DATACENTER_PILLAR_FLOWS,
  DATACENTER_WIDTH,
  DATACENTER_ZONES,
} from '../../data/datacenter';
import { DOMAIN_THEME, FLOW_THEME } from '../../utils/domainColors';
import { AnimatedFlowLine } from './AnimatedFlowLine';
import { HardwareCard } from './HardwareCard';
import { HardwareIcon } from './HardwareIcon';

interface DataCenterCanvasProps {
  depth: DepthLevel;
  storageProtocol: StorageProtocol;
  selectedDeviceId: string | null;
  inspectorOpen: boolean;
  onDrillIntoComponent: (drillDownId: string, device: DataCenterDevice) => void;
  onClearSelection: () => void;
}

export const DataCenterCanvas: React.FC<DataCenterCanvasProps> = ({
  depth,
  storageProtocol,
  selectedDeviceId,
  inspectorOpen,
  onDrillIntoComponent,
  onClearSelection,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 1440, h: 900 });
  const [transform, setTransform] = useState({ tx: 20, ty: 60, scale: 0.88 });
  const transformRef = useRef(transform);
  transformRef.current = transform;

  const [hoveredLinkId, setHoveredLinkId] = useState<string | null>(null);
  const [downLinkIds, setDownLinkIds] = useState<Set<string>>(() => new Set());
  const [lastFaultAlert, setLastFaultAlert] = useState<{
    id: string;
    label: string;
    failoverNote: string;
  } | null>(null);

  const [enabledFlows, setEnabledFlows] = useState<Record<FlowCategory, boolean>>({
    network: true,
    storage: true,
    backup: true,
    identity: true,
  });

  const dragRef = useRef({
    dragging: false,
    startX: 0,
    startY: 0,
    origTx: 0,
    origTy: 0,
    moved: false,
  });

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
    const leftSafe = 16;
    const rightSafe = inspectorOpen ? 426 : 16;
    const topSafe = 62;
    const bottomSafe = 60;
    const usableW = Math.max(320, size.w - leftSafe - rightSafe);
    const usableH = Math.max(240, size.h - topSafe - bottomSafe);
    const scale = Math.max(
      0.42,
      Math.min(1.35, Math.min(usableW / DATACENTER_WIDTH, usableH / DATACENTER_HEIGHT))
    );
    const tx = leftSafe + usableW / 2 - (DATACENTER_WIDTH / 2) * scale;
    const ty = topSafe + usableH / 2 - (DATACENTER_HEIGHT / 2) * scale;
    setTransform({ tx, ty, scale });
  }, [inspectorOpen, size.h, size.w]);

  const didInitRef = useRef(false);
  useEffect(() => {
    if (!didInitRef.current && size.w > 100) {
      didInitRef.current = true;
      fitView();
    }
  }, [fitView, size.w]);

  // Refit smoothly when container resizes noticeably or inspector opens/closes
  useEffect(() => {
    if (didInitRef.current) {
      fitView();
    }
  }, [fitView]);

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

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button, [data-hw-card="true"], path')) return;
    dragRef.current = {
      dragging: true,
      startX: e.clientX,
      startY: e.clientY,
      origTx: transformRef.current.tx,
      origTy: transformRef.current.ty,
      moved: false,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.dragging) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    if (Math.hypot(dx, dy) > 4) dragRef.current.moved = true;
    setTransform((cur) => ({
      ...cur,
      tx: dragRef.current.origTx + dx,
      ty: dragRef.current.origTy + dy,
    }));
  };

  const handlePointerUp = () => {
    if (dragRef.current.dragging && !dragRef.current.moved) {
      onClearSelection();
    }
    dragRef.current.dragging = false;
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

  const deviceMap = useMemo(() => {
    const map = new Map<string, DataCenterDevice>();
    DATACENTER_DEVICES.forEach((d) => map.set(d.id, d));
    return map;
  }, []);

  const zoneMap = useMemo(() => {
    const map = new Map<string, (typeof DATACENTER_ZONES)[number]>();
    DATACENTER_ZONES.forEach((z) => map.set(z.id, z));
    return map;
  }, []);

  const toggleLinkFault = (linkId: string) => {
    const link = DATACENTER_LINKS.find((l) => l.id === linkId);
    setDownLinkIds((prev) => {
      const next = new Set(prev);
      if (next.has(linkId)) {
        next.delete(linkId);
        if (lastFaultAlert?.id === linkId) setLastFaultAlert(null);
      } else {
        next.add(linkId);
        if (link) {
          setLastFaultAlert({
            id: link.id,
            label: link.protocolLabel,
            failoverNote: link.failoverNote,
          });
        }
      }
      return next;
    });
  };

  // Visible hardware links (Depth 2 shows active FC; Depth 3 respects storageProtocol switch)
  const visibleHardwareLinks = useMemo(() => {
    const activeProto: StorageProtocol = depth === 3 ? storageProtocol : 'fc';
    return DATACENTER_LINKS.filter((l) => {
      if (!enabledFlows[l.flowCategory]) return false;
      if (l.protocolMode !== 'always' && l.protocolMode !== activeProto) return false;
      return true;
    });
  }, [depth, enabledFlows, storageProtocol]);

  const faultAffectedDeviceIds = useMemo(() => {
    const affected = new Set<string>();
    downLinkIds.forEach((id) => {
      const link = DATACENTER_LINKS.find((l) => l.id === id);
      if (link) {
        affected.add(link.fromId);
        affected.add(link.toId);
      }
    });
    return affected;
  }, [downLinkIds]);

  return (
    <div
      ref={containerRef}
      onWheel={handleWheel}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerLeave={handlePointerUp}
      className="vantage-grid relative h-full w-full cursor-grab overflow-hidden active:cursor-grabbing"
    >
      {/* Pan & Zoom Stage */}
      <div
        style={{
          width: DATACENTER_WIDTH,
          height: DATACENTER_HEIGHT,
          transform: `translate(${transform.tx}px, ${transform.ty}px) scale(${transform.scale})`,
          transformOrigin: '0 0',
        }}
        className="relative"
      >
        {/* ================= DEPTH 1: CLEAN MACRO PILLAR VIEW ================= */}
        {depth === 1 ? (
          <>
            {DATACENTER_ZONES.map((zone) => {
              const theme = DOMAIN_THEME[zone.id];
              const leadDev = DATACENTER_DEVICES.find(
                (d) => d.id === zone.leadDeviceId
              );
              const insetX = 28;
              const insetY = 26;
              return (
                <button
                  key={zone.id}
                  type="button"
                  data-hw-card="true"
                  onClick={() => {
                    if (leadDev) onDrillIntoComponent(leadDev.drillDownId, leadDev);
                  }}
                  style={{
                    left: zone.x + insetX,
                    top: zone.y + insetY,
                    width: zone.w - insetX * 2,
                    height: zone.h - insetY * 2,
                    borderColor: theme.border,
                    backgroundColor: '#111827',
                    boxShadow: `0 16px 36px rgba(0,0,0,0.45), inset 0 1px 0 rgba(255,255,255,0.05)`,
                  }}
                  className="group absolute flex flex-col justify-between rounded-2xl border p-5 text-left transition-all hover:-translate-y-0.5 hover:bg-[#151e30]"
                >
                  <div
                    style={{ backgroundColor: theme.hex }}
                    className="absolute left-0 right-0 top-0 h-1.5 rounded-t-2xl"
                  />

                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div
                        style={{ backgroundColor: `${theme.hex}22`, color: theme.hex }}
                        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-white/10"
                      >
                        <HardwareIcon
                          iconKey={leadDev?.iconKey ?? 'windows'}
                          className="h-5 w-5"
                        />
                      </div>
                      <div>
                        <span
                          className={`rounded-full border px-2 py-0.5 text-[9.5px] font-bold uppercase tracking-wider ${theme.badgeClass}`}
                        >
                          {theme.label} Pillar
                        </span>
                        <h2 className="mt-1 text-lg font-bold text-white">{zone.pillarTitle}</h2>
                      </div>
                    </div>

                    <span className="flex shrink-0 items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 text-[11px] font-semibold text-slate-300 transition group-hover:border-blue-400 group-hover:text-white">
                      Explore <ArrowRight className="h-3.5 w-3.5" />
                    </span>
                  </div>

                  <p className="max-w-lg text-xs leading-relaxed text-slate-300">
                    {zone.pillarSummary}
                  </p>

                  <div className="flex flex-wrap gap-1.5">
                    {zone.pillarExamples.map((ex) => (
                      <span
                        key={ex}
                        className="rounded-lg border border-slate-700/90 bg-[#0b0f19] px-2.5 py-1 font-mono text-[11px] text-slate-200"
                      >
                        {ex}
                      </span>
                    ))}
                  </div>
                </button>
              );
            })}

            <svg
              width={DATACENTER_WIDTH}
              height={DATACENTER_HEIGHT}
              className="pointer-events-none absolute inset-0 overflow-visible"
            >
              {DATACENTER_PILLAR_FLOWS.filter((f) => enabledFlows[f.flowCategory]).map((flow) => {
                const fromZ = zoneMap.get(flow.fromZone);
                const toZ = zoneMap.get(flow.toZone);
                if (!fromZ || !toZ) return null;
                const fromBox = {
                  x: fromZ.x + 28,
                  y: fromZ.y + 26,
                  w: fromZ.w - 56,
                  h: fromZ.h - 52,
                };
                const toBox = {
                  x: toZ.x + 28,
                  y: toZ.y + 26,
                  w: toZ.w - 56,
                  h: toZ.h - 52,
                };
                return (
                  <AnimatedFlowLine
                    key={flow.id}
                    id={flow.id}
                    from={fromBox}
                    to={toBox}
                    curveOffset={flow.curveOffset}
                    flowCategory={flow.flowCategory}
                    label={flow.label}
                    depth={1}
                    bidirectional={flow.bidirectional}
                  />
                );
              })}
            </svg>
          </>
        ) : (
          /* ================= DEPTH 2 & 3: VANTAGE HARDWARE CARDS + PORT STRIPS ================= */
          <>
            {/* Grouped Vantage Zone Frames */}
            {DATACENTER_ZONES.map((zone) => {
              const theme = DOMAIN_THEME[zone.id];
              return (
                <div
                  key={zone.id}
                  style={{
                    left: zone.x,
                    top: zone.y,
                    width: zone.w,
                    height: zone.h,
                    borderColor: theme.border,
                    backgroundColor: theme.softBg,
                  }}
                  className="absolute rounded-2xl border"
                >
                  <div
                    style={{ borderColor: theme.border }}
                    className="flex items-center justify-between gap-2 rounded-t-2xl border-b bg-[#0b0f19]/70 px-3.5 py-2"
                  >
                    <span
                      style={{ color: theme.hex }}
                      className="shrink-0 whitespace-nowrap text-[11px] font-bold tracking-wider"
                    >
                      {zone.title}
                    </span>
                    <span className="truncate font-mono text-[10px] text-slate-400">
                      {zone.subtitle}
                    </span>
                  </div>
                </div>
              );
            })}

            {/* SVG Animated Port-to-Port Live Flows */}
            <svg
              width={DATACENTER_WIDTH}
              height={DATACENTER_HEIGHT}
              className="pointer-events-none absolute inset-0 overflow-visible"
            >
              {visibleHardwareLinks.map((link) => {
                const fromDev = deviceMap.get(link.fromId);
                const toDev = deviceMap.get(link.toId);
                if (!fromDev || !toDev) return null;

                const isDown = downLinkIds.has(link.id);
                const isHovered = hoveredLinkId === link.id;
                const label =
                  depth === 3 && link.deepCollectionTag
                    ? link.deepCollectionTag
                    : storageProtocol === 'iscsi' && depth === 3 && link.iscsiProtocolLabel
                      ? link.iscsiProtocolLabel
                      : `${link.protocolLabel} · ${link.speed}`;

                return (
                  <AnimatedFlowLine
                    key={link.id}
                    id={link.id}
                    from={fromDev}
                    to={toDev}
                    fromSide={link.fromSide}
                    toSide={link.toSide}
                    curveOffset={link.curveOffset}
                    flowCategory={link.flowCategory}
                    label={label}
                    depth={depth}
                    bidirectional={link.bidirectional}
                    isDown={isDown}
                    isHovered={isHovered}
                    onHover={(h) => setHoveredLinkId(h ? link.id : null)}
                    onClick={() => toggleLinkFault(link.id)}
                  />
                );
              })}
            </svg>

            {/* Vantage Hardware Cards */}
            {DATACENTER_DEVICES.map((dev) => {
              const activeProto: StorageProtocol = depth === 3 ? storageProtocol : 'fc';
              const isDimmed = dev.dimInProtocol === activeProto;
              const isFaultAffected = faultAffectedDeviceIds.has(dev.id);
              const patchedPorts = dev.ports.map((p, idx) =>
                isFaultAffected && idx === 0 ? { ...p, status: 'down' as const } : p
              );

              return (
                <HardwareCard
                  key={dev.id}
                  id={dev.id}
                  name={dev.name}
                  subtitle={dev.subtitle}
                  domain={dev.domain}
                  iconKey={dev.iconKey}
                  x={dev.x}
                  y={dev.y}
                  w={dev.w}
                  h={dev.h}
                  depth={depth}
                  ports={patchedPorts}
                  statusLabel={
                    isFaultAffected ? 'Port Down — Failover Active' : dev.statusLabel
                  }
                  collectionBadge={dev.collectionBadge}
                  rawOutputTag={dev.rawOutputTag}
                  trapBadge={dev.trapBadge}
                  isFullDeepDive={dev.isFullDeepDive}
                  isSelected={selectedDeviceId === dev.id}
                  isDimmed={isDimmed}
                  isFaultAffected={isFaultAffected}
                  onClick={() => onDrillIntoComponent(dev.drillDownId, dev)}
                />
              );
            })}
          </>
        )}
      </div>

      {/* Cable Link-Down Failover Toast (Depth 2 & 3) */}
      {depth >= 2 && lastFaultAlert && (
        <div
          className={`pointer-events-auto fixed top-[62px] z-30 flex max-w-lg items-center gap-3 rounded-xl border border-red-500/50 bg-[#111827]/95 px-3.5 py-2 text-xs shadow-2xl backdrop-blur-xl ${
            inspectorOpen ? 'left-4' : 'right-4'
          }`}
        >
          <AlertCircle className="h-4 w-4 shrink-0 text-red-400" />
          <div className="min-w-0 flex-1">
            <div className="font-bold text-red-300">
              Simulated Link Down: {lastFaultAlert.label}
            </div>
            <div className="text-[11px] text-slate-300">{lastFaultAlert.failoverNote}</div>
          </div>
          <button
            type="button"
            onClick={() => {
              setDownLinkIds(new Set());
              setLastFaultAlert(null);
            }}
            className="flex shrink-0 items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2 py-1 text-[10.5px] font-semibold text-slate-200 hover:border-slate-500"
          >
            <RotateCcw className="h-3 w-3" /> Restore
          </button>
        </div>
      )}

      {/* Bottom-Left Zoom HUD */}
      <div className="pointer-events-auto fixed bottom-3 left-3 z-30 flex items-center gap-1 rounded-xl border border-slate-800 bg-[#0f172a]/95 p-1 text-xs shadow-xl backdrop-blur-xl">
        <button
          type="button"
          onClick={() => zoomBy(0.85)}
          className="rounded-lg p-1.5 text-slate-300 transition hover:bg-slate-800 hover:text-white"
          title="Zoom out"
        >
          <ZoomOut className="h-3.5 w-3.5" />
        </button>
        <span className="min-w-[42px] text-center font-mono text-[10.5px] font-semibold text-blue-300">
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
          className="flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2 py-1 text-[10.5px] font-medium text-slate-200 transition hover:border-blue-400"
          title="Fit Data Center to screen"
        >
          <Maximize2 className="h-3 w-3 text-blue-400" />
          <span>Fit</span>
        </button>
      </div>

      {/* Bottom-Center Toggleable Flow Legend */}
      <div
        className={`pointer-events-auto fixed bottom-3 z-30 flex flex-wrap items-center gap-1.5 rounded-xl border border-slate-800 bg-[#0f172a]/95 px-2.5 py-1.5 text-[11px] shadow-xl backdrop-blur-xl ${
          inspectorOpen ? 'left-[220px] hidden lg:flex' : 'left-1/2 -translate-x-1/2'
        }`}
      >
        {(Object.keys(FLOW_THEME) as FlowCategory[]).map((cat) => {
          const info = FLOW_THEME[cat];
          const active = enabledFlows[cat];
          return (
            <button
              key={cat}
              type="button"
              onClick={() =>
                setEnabledFlows((prev) => ({
                  ...prev,
                  [cat]: !prev[cat],
                }))
              }
              className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1 font-medium transition ${
                active
                  ? info.pillClass
                  : 'border-slate-800 bg-slate-900/60 text-slate-500 line-through'
              }`}
            >
              <span
                style={{ backgroundColor: active ? info.hex : '#475569' }}
                className="h-2 w-2 rounded-full"
              />
              <span>{info.label}</span>
            </button>
          );
        })}
        {depth >= 2 && (
          <span className="hidden border-l border-slate-800 pl-2 font-mono text-[10px] text-slate-400 xl:inline">
            Click cable = Link Down · Click card = Zoom In
          </span>
        )}
      </div>
    </div>
  );
};
