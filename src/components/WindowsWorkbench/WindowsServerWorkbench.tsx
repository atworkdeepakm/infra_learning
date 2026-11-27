import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  FileSpreadsheet,
  GitBranch,
  Layers,
  Maximize2,
  Network,
  Pause,
  Play,
  Route,
  Scissors,
  ShieldAlert,
  Wrench,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  StorageProtocol,
  WinArchNode,
  WinNode5TabData,
  WinSubView,
} from '../../types/infra';
import {
  WIN_ARCH_GROUPS,
  WIN_ARCH_LINKS,
  WIN_ARCH_NODES,
  WIN_CANVAS_HEIGHT,
  WIN_CANVAS_WIDTH,
  WIN_FLOW_TOURS,
} from '../../data/devices/windowsServer';
import { DOMAIN_THEME } from '../../utils/domainColors';
import { AnimatedFlowLine } from '../DataCenterMap/AnimatedFlowLine';
import { HardwareIcon } from '../DataCenterMap/HardwareIcon';
import { WinInspectorDrawer } from './WinInspectorDrawer';
import { ReportHeadersExplorer } from './ReportHeadersExplorer';
import { ReverseTroubleshooter } from './ReverseTroubleshooter';
import { DataTrapsChecklist } from './DataTrapsChecklist';

interface WindowsServerWorkbenchProps {
  storageProtocol: StorageProtocol;
  onChangeStorageProtocol: (protocol: StorageProtocol) => void;
}

export const WindowsServerWorkbench: React.FC<WindowsServerWorkbenchProps> = ({
  storageProtocol,
  onChangeStorageProtocol,
}) => {
  const [subView, setSubView] = useState<WinSubView>('architecture');
  const [activeSheetNumber, setActiveSheetNumber] = useState<number>(1);
  const [inspectedItem, setInspectedItem] = useState<WinNode5TabData | null>(null);
  const [selectedPortNote, setSelectedPortNote] = useState<string | null>(null);

  // Break-a-Cable Failure Simulation
  const [cutLinkIds, setCutLinkIds] = useState<Set<string>>(() => new Set());
  const [hoveredLinkId, setHoveredLinkId] = useState<string | null>(null);

  // 5 Playable Guided Flow Tours
  const [activeTourId, setActiveTourId] = useState<string | null>(null);
  const [tourStepIdx, setTourStepIdx] = useState<number>(0);
  const [tourPlaying, setTourPlaying] = useState<boolean>(false);

  const activeTour = useMemo(
    () => WIN_FLOW_TOURS.find((t) => t.id === activeTourId) ?? null,
    [activeTourId]
  );
  const activeStep = activeTour ? activeTour.steps[tourStepIdx] : null;

  // Pan & Zoom state for Sub-View 3A canvas
  const containerRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 1440, h: 800 });
  const [transform, setTransform] = useState({ tx: 16, ty: 16, scale: 0.88 });
  const transformRef = useRef(transform);
  transformRef.current = transform;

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
    if (!el || subView !== 'architecture') return;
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
  }, [subView]);

  const fitView = useCallback(() => {
    const leftSafe = 16;
    const rightSafe = inspectedItem ? 470 : 16;
    const topSafe = 54;
    const bottomSafe = 68;
    const usableW = Math.max(320, size.w - leftSafe - rightSafe);
    const usableH = Math.max(240, size.h - topSafe - bottomSafe);
    const scale = Math.max(
      0.42,
      Math.min(1.25, Math.min(usableW / WIN_CANVAS_WIDTH, usableH / WIN_CANVAS_HEIGHT))
    );
    const tx = leftSafe + usableW / 2 - (WIN_CANVAS_WIDTH / 2) * scale;
    const ty = topSafe + usableH / 2 - (WIN_CANVAS_HEIGHT / 2) * scale;
    setTransform({ tx, ty, scale });
  }, [inspectedItem, size.h, size.w]);

  useEffect(() => {
    if (subView === 'architecture' && size.w > 100) {
      fitView();
    }
  }, [fitView, size.w, subView]);

  // Auto-advance active Flow Tour
  useEffect(() => {
    if (!activeTour || !tourPlaying) return;
    const timer = window.setInterval(() => {
      setTourStepIdx((prev) => {
        if (prev >= activeTour.steps.length - 1) {
          setTourPlaying(false);
          return prev;
        }
        const next = prev + 1;
        const step = activeTour.steps[next];
        if (step?.protocolOverride) onChangeStorageProtocol(step.protocolOverride);
        return next;
      });
    }, 5500);
    return () => window.clearInterval(timer);
  }, [activeTour, onChangeStorageProtocol, tourPlaying]);

  const handleStartTour = (tourId: string) => {
    const t = WIN_FLOW_TOURS.find((x) => x.id === tourId);
    if (!t) return;
    if (activeTourId === tourId) {
      setActiveTourId(null);
      setTourPlaying(false);
      return;
    }
    setActiveTourId(tourId);
    setTourStepIdx(0);
    setTourPlaying(true);
    const firstProto = t.steps[0]?.protocolOverride ?? t.defaultProtocol;
    if (firstProto) onChangeStorageProtocol(firstProto);
  };

  const handleStepChange = (nextIdx: number) => {
    if (!activeTour) return;
    const clamped = Math.max(0, Math.min(activeTour.steps.length - 1, nextIdx));
    setTourStepIdx(clamped);
    const step = activeTour.steps[clamped];
    if (step?.protocolOverride) onChangeStorageProtocol(step.protocolOverride);
  };

  const toggleCut = (linkId: string) => {
    setCutLinkIds((prev) => {
      const next = new Set(prev);
      if (next.has(linkId)) next.delete(linkId);
      else next.add(linkId);
      return next;
    });
  };

  const pathADown = storageProtocol === 'fc' && cutLinkIds.has('wl-hba-sana');
  const pathBDown = storageProtocol === 'fc' && cutLinkIds.has('wl-hba-sanb');
  const bothPathsDown = pathADown && pathBDown;
  const onePathDown = (pathADown || pathBDown) && !bothPathsDown;

  const nodeMap = useMemo(() => {
    const m = new Map<string, WinArchNode>();
    WIN_ARCH_NODES.forEach((n) => m.set(n.id, n));
    return m;
  }, []);

  const visibleLinks = useMemo(
    () =>
      WIN_ARCH_LINKS.filter(
        (l) => l.protocolMode === 'always' || l.protocolMode === storageProtocol
      ),
    [storageProtocol]
  );

  const activeTourNodeSet = useMemo(
    () => new Set(activeStep?.activeNodeIds ?? []),
    [activeStep]
  );
  const activeTourLinkSet = useMemo(
    () => new Set(activeStep?.activeLinkIds ?? []),
    [activeStep]
  );

  const handleJumpToReportSheet = (sheetNum: number) => {
    setActiveSheetNumber(sheetNum);
    setSubView('reports');
  };

  const handleInspectNodeId = (nodeId: string) => {
    const found = WIN_ARCH_NODES.find((n) => n.id === nodeId);
    if (found) {
      setSubView('architecture');
      setInspectedItem(found.inspection);
    }
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    e.preventDefault();
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;
    const factor = e.deltaY < 0 ? 1.12 : 0.89;
    const cur = transformRef.current;
    const nextScale = Math.max(0.42, Math.min(2.2, cur.scale * factor));
    const ratio = nextScale / cur.scale;
    setTransform({
      scale: nextScale,
      tx: mx - (mx - cur.tx) * ratio,
      ty: my - (my - cur.ty) * ratio,
    });
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button, [data-win-card="true"], path')) return;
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
      setInspectedItem(null);
      setSelectedPortNote(null);
    }
    dragRef.current.dragging = false;
  };

  const zoomBy = (factor: number) => {
    const cur = transformRef.current;
    const cx = size.w / 2;
    const cy = size.h / 2;
    const nextScale = Math.max(0.42, Math.min(2.2, cur.scale * factor));
    const ratio = nextScale / cur.scale;
    setTransform({
      scale: nextScale,
      tx: cx - (cx - cur.tx) * ratio,
      ty: cy - (cy - cur.ty) * ratio,
    });
  };

  return (
    <div className="flex h-full w-full flex-col bg-[#0b0f19] pt-[52px]">
      {/* ================= 4-SUB-VIEW WORKBENCH BAR ================= */}
      <div className="z-30 flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-slate-800 bg-[#0f172a] px-4 py-1.5">
        <div className="flex flex-wrap items-center gap-1" role="tablist">
          <button
            type="button"
            onClick={() => setSubView('architecture')}
            className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${
              subView === 'architecture'
                ? 'border-blue-400/70 bg-blue-500/20 text-blue-100'
                : 'border-slate-800 bg-[#0b0f19] text-slate-300 hover:border-slate-600'
            }`}
          >
            <Layers className="h-3.5 w-3.5" />
            <span>Architecture & Live Flow</span>
          </button>
          <button
            type="button"
            onClick={() => setSubView('reports')}
            className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${
              subView === 'reports'
                ? 'border-emerald-400/70 bg-emerald-500/20 text-emerald-100'
                : 'border-slate-800 bg-[#0b0f19] text-slate-300 hover:border-slate-600'
            }`}
          >
            <FileSpreadsheet className="h-3.5 w-3.5" />
            <span>8-Sheet Clickable Reports</span>
          </button>
          <button
            type="button"
            onClick={() => setSubView('troubleshooter')}
            className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${
              subView === 'troubleshooter'
                ? 'border-cyan-400/70 bg-cyan-500/20 text-cyan-100'
                : 'border-slate-800 bg-[#0b0f19] text-slate-300 hover:border-slate-600'
            }`}
          >
            <Wrench className="h-3.5 w-3.5" />
            <span>Reverse Troubleshooter (Types A–D)</span>
          </button>
          <button
            type="button"
            onClick={() => setSubView('traps')}
            className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${
              subView === 'traps'
                ? 'border-amber-400/70 bg-amber-500/20 text-amber-100'
                : 'border-slate-800 bg-[#0b0f19] text-slate-300 hover:border-slate-600'
            }`}
          >
            <ShieldAlert className="h-3.5 w-3.5" />
            <span>Data Traps Checklist (12)</span>
          </button>
        </div>

        {/* Sub-View 3A Quick Controls (FC vs iSCSI + Cable Cut Simulation) */}
        {subView === 'architecture' && (
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center rounded-lg border border-slate-800 bg-[#0b0f19] p-0.5 text-[11px]">
              <button
                type="button"
                onClick={() => onChangeStorageProtocol('fc')}
                className={`flex items-center gap-1 rounded px-2 py-0.5 font-semibold transition ${
                  storageProtocol === 'fc'
                    ? 'bg-amber-500/20 text-amber-200'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <GitBranch className="h-3 w-3" />
                <span>Fibre Channel [FC]</span>
              </button>
              <button
                type="button"
                onClick={() => onChangeStorageProtocol('iscsi')}
                className={`flex items-center gap-1 rounded px-2 py-0.5 font-semibold transition ${
                  storageProtocol === 'iscsi'
                    ? 'bg-cyan-500/20 text-cyan-200'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Network className="h-3 w-3" />
                <span>iSCSI over Ethernet</span>
              </button>
            </div>

            {storageProtocol === 'fc' && (
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => toggleCut('wl-hba-sana')}
                  className={`flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-semibold transition ${
                    pathADown
                      ? 'border-red-500/70 bg-red-500/20 text-red-200'
                      : 'border-amber-500/45 bg-amber-500/10 text-amber-200 hover:bg-amber-500/20'
                  }`}
                >
                  <Scissors className="h-3 w-3" />
                  <span>{pathADown ? 'Restore HBA-P1' : 'Cut HBA-P1'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => toggleCut('wl-hba-sanb')}
                  className={`flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-semibold transition ${
                    pathBDown
                      ? 'border-red-500/70 bg-red-500/20 text-red-200'
                      : 'border-slate-700 bg-[#0b0f19] text-slate-300 hover:border-amber-500/45'
                  }`}
                >
                  <Scissors className="h-3 w-3" />
                  <span>{pathBDown ? 'Restore HBA-P2' : 'Cut HBA-P2'}</span>
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* ================= SUB-VIEW CONTENT ================= */}
      {subView === 'reports' ? (
        <ReportHeadersExplorer
          activeSheetNumber={activeSheetNumber}
          onSelectSheet={setActiveSheetNumber}
        />
      ) : subView === 'troubleshooter' ? (
        <ReverseTroubleshooter />
      ) : subView === 'traps' ? (
        <DataTrapsChecklist
          onInspectNode={handleInspectNodeId}
          onOpenReportSheet={handleJumpToReportSheet}
        />
      ) : (
        /* ================= SUB-VIEW 3A: INTERACTIVE ARCHITECTURE & LIVE FLOWS ================= */
        <div
          ref={containerRef}
          onWheel={handleWheel}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerLeave={handlePointerUp}
          className="vantage-grid relative flex-1 cursor-grab overflow-hidden active:cursor-grabbing"
        >
          {/* Live Storage Failure Alert Banner */}
          {(bothPathsDown || onePathDown) && (
            <div
              data-testid="mpio-status-banner"
              className={`pointer-events-auto fixed top-[102px] z-30 flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs shadow-2xl ${
                bothPathsDown
                  ? 'left-4 border-red-500/70 bg-red-950/90 text-red-100'
                  : 'left-4 border-amber-500/60 bg-[#111827]/95 text-amber-100'
              }`}
            >
              <AlertTriangle
                className={`h-4 w-4 ${bothPathsDown ? 'text-red-400' : 'text-amber-400'}`}
              />
              <span className="font-bold">
                {bothPathsDown
                  ? '0/2 Storage Path Lost!'
                  : '1/2 Degraded — SPOF Warning:'}
              </span>
              <span>
                {bothPathsDown
                  ? 'Both HBA-P1 and HBA-P2 links are down — SQL E:\\SQLData\\ LUN 104 I/O halted.'
                  : `${pathADown ? 'HBA-P1' : 'HBA-P2'} is Link Down — MPIO keeps LUN 104 alive over surviving Path ${pathADown ? 'B' : 'A'}.`}
              </span>
            </div>
          )}

          {/* Stage */}
          <div
            style={{
              width: WIN_CANVAS_WIDTH,
              height: WIN_CANVAS_HEIGHT,
              transform: `translate(${transform.tx}px, ${transform.ty}px) scale(${transform.scale})`,
              transformOrigin: '0 0',
            }}
            className="relative"
          >
            {/* Layer & Zone Frames */}
            {WIN_ARCH_GROUPS.map((grp) => {
              const theme = DOMAIN_THEME[grp.domain];
              return (
                <div
                  key={grp.id}
                  style={{
                    left: grp.x,
                    top: grp.y,
                    width: grp.w,
                    height: grp.h,
                    borderColor: theme.border,
                    backgroundColor: theme.softBg,
                  }}
                  className="absolute rounded-2xl border"
                >
                  <div
                    style={{ borderColor: theme.border }}
                    className="flex items-center justify-between gap-2 rounded-t-2xl border-b bg-[#0b0f19]/75 px-3.5 py-1.5"
                  >
                    <span
                      style={{ color: theme.hex }}
                      className="shrink-0 whitespace-nowrap text-[10.5px] font-bold tracking-wider"
                    >
                      {grp.title}
                    </span>
                    <span className="truncate font-mono text-[9.5px] text-slate-400">
                      {grp.subtitle}
                    </span>
                  </div>
                </div>
              );
            })}

            {/* Animated Port-to-Port Cables */}
            <svg
              width={WIN_CANVAS_WIDTH}
              height={WIN_CANVAS_HEIGHT}
              className="pointer-events-none absolute inset-0 overflow-visible"
            >
              {visibleLinks.map((link) => {
                const fromNode = nodeMap.get(link.fromId);
                const toNode = nodeMap.get(link.toId);
                if (!fromNode || !toNode) return null;

                const isDown =
                  cutLinkIds.has(link.id) ||
                  (bothPathsDown &&
                    (link.id === 'wl-apps-vol' ||
                      link.id === 'wl-vol-pdisk' ||
                      link.id === 'wl-pdisk-mpio' ||
                      link.id === 'wl-mpio-hba'));
                const isTourFocus = Boolean(activeTour && activeTourLinkSet.has(link.id));
                const isDimmed = Boolean(activeTour && !isTourFocus);
                const label =
                  storageProtocol === 'iscsi' && link.iscsiLabel ? link.iscsiLabel : link.label;

                return (
                  <AnimatedFlowLine
                    key={link.id}
                    id={link.id}
                    from={fromNode}
                    to={toNode}
                    fromSide={link.fromSide}
                    toSide={link.toSide}
                    curveOffset={link.curveOffset}
                    flowCategory={link.flowCategory}
                    label={label}
                    depth={isTourFocus ? 1 : 2}
                    bidirectional={link.bidirectional}
                    isDown={isDown}
                    isHovered={hoveredLinkId === link.id || isTourFocus}
                    isDimmed={isDimmed}
                    onHover={(h) => setHoveredLinkId(h ? link.id : null)}
                    onClick={() => {
                      if (link.cuttable) {
                        toggleCut(link.id);
                      }
                      setInspectedItem(link.inspection);
                    }}
                  />
                );
              })}
            </svg>

            {/* Interactive Hardware / OS / Port Cards */}
            {WIN_ARCH_NODES.map((node) => {
              const theme = DOMAIN_THEME[node.domain];
              const isSelected = inspectedItem?.id === node.id;
              const isTourFocus = activeTour ? activeTourNodeSet.has(node.id) : true;
              const isProtocolDim = node.dimInProtocol === storageProtocol;

              let displayBadge =
                storageProtocol === 'iscsi' && node.iscsiBadge ? node.iscsiBadge : node.badge;
              let isFault = false;

              if (node.isMpioNode && storageProtocol === 'fc') {
                if (bothPathsDown) {
                  displayBadge = '0/2 Storage Path Lost';
                  isFault = true;
                } else if (onePathDown) {
                  displayBadge = '1/2 Degraded — SPOF Warning';
                  isFault = true;
                }
              }

              if (node.isHbaNode && storageProtocol === 'fc' && (pathADown || pathBDown)) {
                isFault = true;
              }

              const patchedPorts = node.ports?.map((p) => {
                if (p.id === 'HBA-P1' && pathADown) return { ...p, status: 'down' as const };
                if (p.id === 'HBA-P2' && pathBDown) return { ...p, status: 'down' as const };
                if (storageProtocol === 'iscsi' && (p.id === 'HBA-P1' || p.id === 'HBA-P2' || p.id === 'sw-a-f4' || p.id === 'sw-b-f4')) {
                  return { ...p, status: 'standby' as const };
                }
                return p;
              });

              return (
                <div
                  key={node.id}
                  data-win-card="true"
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedPortNote(null);
                    setInspectedItem(node.inspection);
                  }}
                  style={{
                    left: node.x,
                    top: node.y,
                    width: node.w,
                    height: node.h,
                    borderColor: isFault
                      ? '#ef4444'
                      : isSelected
                        ? '#ffffff'
                        : `${theme.hex}75`,
                    boxShadow: isSelected
                      ? `0 0 22px ${theme.hex}55`
                      : isFault
                        ? '0 0 18px rgba(239, 68, 68, 0.35)'
                        : '0 6px 16px rgba(0, 0, 0, 0.45)',
                    opacity: !isTourFocus || isProtocolDim ? 0.28 : 1,
                  }}
                  className="group absolute flex cursor-pointer flex-col justify-between overflow-hidden rounded-xl border bg-[#111827]/95 p-2 text-left transition-all duration-150 hover:-translate-y-0.5 hover:bg-[#151e30]"
                >
                  <div
                    style={{ backgroundColor: isFault ? '#ef4444' : theme.hex }}
                    className="absolute left-0 right-0 top-0 h-1"
                  />

                  <div className="flex items-start justify-between gap-1.5 pt-0.5">
                    <div className="flex min-w-0 items-center gap-1.5">
                      <div
                        style={{ backgroundColor: `${theme.hex}20`, color: theme.hex }}
                        className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-white/10"
                      >
                        <HardwareIcon iconKey={node.iconKey} className="h-3.5 w-3.5" />
                      </div>
                      <span className="line-clamp-2 text-[10.5px] font-bold leading-tight text-slate-100">
                        {node.name}
                      </span>
                    </div>
                    <span
                      className={`mt-1 h-2 w-2 shrink-0 rounded-full ${
                        isFault
                          ? 'bg-red-500 shadow-[0_0_8px_#ef4444]'
                          : 'bg-emerald-400 shadow-[0_0_6px_#10b981]'
                      }`}
                    />
                  </div>

                  {/* Clickable Rear Ports (if any) */}
                  {patchedPorts && patchedPorts.length > 0 && (
                    <div className="flex flex-wrap gap-1 rounded border border-slate-800 bg-[#090d16] p-1">
                      {patchedPorts.map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setInspectedItem(node.inspection);
                            if (p.id === 'HBA-P1' || p.id === 'HBA-P2') {
                              const linkId = p.id === 'HBA-P1' ? 'wl-hba-sana' : 'wl-hba-sanb';
                              toggleCut(linkId);
                              setSelectedPortNote(
                                `${p.label} clicked — toggled Link State (${p.status === 'down' ? 'UP' : 'DOWN'})`
                              );
                            } else {
                              setSelectedPortNote(
                                `${p.label} (${p.speed}) inspected on ${node.name}`
                              );
                            }
                          }}
                          className="flex items-center gap-1 rounded border border-slate-700/80 bg-slate-900 px-1 py-0.5 font-mono text-[8px] text-slate-200 transition hover:border-blue-400"
                          title={`Click ${p.label} port to inspect or toggle HBA link`}
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              p.status === 'down'
                                ? 'bg-red-500'
                                : p.status === 'standby'
                                  ? 'bg-amber-400'
                                  : 'bg-emerald-400'
                            }`}
                          />
                          <span>{p.label}</span>
                        </button>
                      ))}
                    </div>
                  )}

                  <div
                    className={`truncate font-mono text-[9px] font-semibold ${
                      isFault ? 'text-red-300' : 'text-slate-300'
                    }`}
                  >
                    {displayBadge}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Port Click Quick Feedback */}
          {selectedPortNote && (
            <div className="pointer-events-auto fixed bottom-16 left-4 z-30 rounded-lg border border-blue-500/40 bg-[#0f172a]/95 px-3 py-1.5 font-mono text-[10.5px] text-blue-200 shadow-lg">
              {selectedPortNote}
            </div>
          )}

          {/* Bottom-Left Zoom HUD */}
          <div className="pointer-events-auto fixed bottom-3 left-3 z-30 flex items-center gap-1 rounded-xl border border-slate-800 bg-[#0f172a]/95 p-1 text-xs shadow-xl">
            <button
              type="button"
              onClick={() => zoomBy(0.85)}
              className="rounded-lg p-1.5 text-slate-300 hover:bg-slate-800"
              title="Zoom out"
            >
              <ZoomOut className="h-3.5 w-3.5" />
            </button>
            <span className="min-w-[40px] text-center font-mono text-[10.5px] text-blue-300">
              {Math.round(transform.scale * 100)}%
            </span>
            <button
              type="button"
              onClick={() => zoomBy(1.18)}
              className="rounded-lg p-1.5 text-slate-300 hover:bg-slate-800"
              title="Zoom in"
            >
              <ZoomIn className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={fitView}
              className="flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2 py-1 text-[10.5px] font-medium text-slate-200 hover:border-blue-400"
              title="Fit architecture"
            >
              <Maximize2 className="h-3 w-3 text-blue-400" />
              <span>Fit</span>
            </button>
          </div>

          {/* ================= 5 PLAYABLE ANIMATED FLOW TOURS (BOTTOM DOCK) ================= */}
          <div
            className={`pointer-events-auto fixed bottom-3 z-30 flex max-w-[95vw] flex-col items-center ${
              inspectedItem ? 'left-44 hidden xl:flex' : 'left-1/2 -translate-x-1/2'
            }`}
          >
            {activeTour && activeStep && (
              <div className="mb-2 w-[660px] max-w-full rounded-2xl border border-blue-500/45 bg-[#0f172a]/95 p-3 shadow-2xl backdrop-blur-xl">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span
                      className={`rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase ${DOMAIN_THEME[activeTour.domain].badgeClass}`}
                    >
                      Step {tourStepIdx + 1} / {activeTour.steps.length}
                    </span>
                    <span className="text-xs font-bold text-white">{activeStep.title}</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={tourStepIdx === 0}
                      onClick={() => handleStepChange(tourStepIdx - 1)}
                      className="rounded border border-slate-700 bg-slate-900 p-1 text-slate-200 disabled:opacity-35"
                    >
                      <ChevronLeft className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setTourPlaying((p) => !p)}
                      className="flex items-center gap-1 rounded border border-blue-400/60 bg-blue-500/20 px-2 py-0.5 text-[11px] font-semibold text-blue-200"
                    >
                      {tourPlaying ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
                      <span>{tourPlaying ? 'Pause' : 'Play'}</span>
                    </button>
                    <button
                      type="button"
                      disabled={tourStepIdx >= activeTour.steps.length - 1}
                      onClick={() => handleStepChange(tourStepIdx + 1)}
                      className="rounded border border-slate-700 bg-slate-900 p-1 text-slate-200 disabled:opacity-35"
                    >
                      <ChevronRight className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveTourId(null);
                        setTourPlaying(false);
                      }}
                      className="ml-1 rounded border border-slate-700 bg-slate-900 p-1 text-slate-400 hover:text-white"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
                <p className="mt-1.5 text-xs text-slate-200">{activeStep.narration}</p>
                <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-800 bg-[#0b0f19] px-2.5 py-1 font-mono text-[10px]">
                  <span className="font-semibold text-amber-300">{activeStep.badgeText}</span>
                  <span className="text-emerald-300">{activeStep.keyCommandOrFormula}</span>
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-1 rounded-xl border border-slate-800 bg-[#0f172a]/95 px-2 py-1 text-[10.5px] shadow-2xl xl:flex-nowrap">
              <span className="hidden items-center gap-1 pr-1 text-[10px] font-bold uppercase tracking-wider text-slate-400 xl:flex">
                <Route className="h-3.5 w-3.5 text-blue-400" /> Tours
              </span>
              {WIN_FLOW_TOURS.map((t) => {
                const active = t.id === activeTourId;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => handleStartTour(t.id)}
                    className={`whitespace-nowrap rounded-lg border px-2 py-1 font-semibold transition ${
                      active
                        ? 'border-blue-400/70 bg-blue-500/20 text-white'
                        : 'border-slate-800 bg-[#0b0f19] text-slate-300 hover:border-slate-600'
                    }`}
                  >
                    {t.shortTitle}
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => setInspectedItem(WIN_ARCH_NODES[12].inspection)}
                className="hidden items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2 py-1 text-[10.5px] font-medium text-blue-300 hover:border-blue-400 2xl:flex"
              >
                <ClipboardList className="h-3 w-3" />
                <span>Inspect Any Box</span>
              </button>
            </div>
          </div>

          {/* 5-Tab Job Inspector Drawer */}
          <WinInspectorDrawer
            data={inspectedItem}
            onClose={() => setInspectedItem(null)}
            onJumpToReportSheet={handleJumpToReportSheet}
          />
        </div>
      )}
    </div>
  );
};
