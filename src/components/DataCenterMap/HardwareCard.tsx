import React from 'react';
import { AlertTriangle, ChevronRight } from 'lucide-react';
import { DepthLevel, HardwareIconKey, InfraDomain, PortSpec } from '../../types/infra';
import { DOMAIN_THEME } from '../../utils/domainColors';
import { HardwareIcon } from './HardwareIcon';

interface HardwareCardProps {
  id: string;
  name: string;
  subtitle: string;
  domain: InfraDomain;
  iconKey: HardwareIconKey;
  x: number;
  y: number;
  w: number;
  h: number;
  depth: DepthLevel;
  ports?: PortSpec[];
  statusLabel?: string;
  collectionBadge?: string;
  rawOutputTag?: string;
  trapBadge?: string;
  isFullDeepDive?: boolean;
  isSelected?: boolean;
  isDimmed?: boolean;
  isFaultAffected?: boolean;
  showZoomHint?: boolean;
  onClick: () => void;
}

function PortStrip({ ports, domainHex }: { ports: PortSpec[]; domainHex: string }) {
  return (
    <div className="flex flex-wrap items-center gap-1 rounded-md border border-slate-800/90 bg-[#090d16] px-1.5 py-1">
      {ports.map((p) => {
        const ledColor =
          p.status === 'down'
            ? 'bg-red-500 shadow-[0_0_6px_#ef4444]'
            : p.status === 'standby'
              ? 'bg-amber-400 shadow-[0_0_5px_#f59e0b]'
              : 'bg-emerald-400 shadow-[0_0_6px_#10b981]';
        const kindShape =
          p.kind === 'fc'
            ? 'border-amber-500/40 bg-amber-950/30'
            : p.kind === 'cloud'
              ? 'border-purple-500/40 bg-purple-950/30'
              : 'border-slate-700/80 bg-slate-900/90';

        return (
          <div
            key={p.id}
            className={`flex items-center gap-1 rounded border px-1.5 py-0.5 font-mono text-[8.5px] text-slate-300 ${kindShape}`}
            title={`${p.label} · ${p.speed} · ${p.status.toUpperCase()}`}
          >
            <span className={`h-1.5 w-1.5 rounded-full ${ledColor}`} />
            <span>{p.label}</span>
            <span style={{ color: domainHex }} className="opacity-80">
              {p.speed}
            </span>
          </div>
        );
      })}
    </div>
  );
}

export const HardwareCard: React.FC<HardwareCardProps> = ({
  name,
  subtitle,
  domain,
  iconKey,
  x,
  y,
  w,
  h,
  depth,
  ports,
  statusLabel,
  collectionBadge,
  rawOutputTag,
  trapBadge,
  isFullDeepDive = false,
  isSelected = false,
  isDimmed = false,
  isFaultAffected = false,
  showZoomHint = true,
  onClick,
}) => {
  const theme = DOMAIN_THEME[domain];
  const borderColor = isFaultAffected
    ? '#ef4444'
    : isSelected
      ? '#f8fafc'
      : `${theme.hex}75`;

  return (
    <button
      type="button"
      data-hw-card="true"
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      style={{
        left: x,
        top: y,
        width: w,
        height: h,
        borderColor,
        boxShadow: isSelected
          ? `0 0 22px ${theme.hex}44, inset 0 1px 0 rgba(255,255,255,0.08)`
          : isFaultAffected
            ? '0 0 18px rgba(239, 68, 68, 0.35)'
            : `0 8px 20px rgba(0, 0, 0, 0.45), 0 0 12px ${theme.hex}14`,
        opacity: isDimmed ? 0.35 : 1,
      }}
      className="group absolute flex flex-col justify-between overflow-hidden rounded-xl border bg-[#111827]/95 p-2.5 text-left transition-all duration-150 hover:-translate-y-0.5 hover:bg-[#151e30]"
    >
      {/* Top Bezel Domain Accent Strip */}
      <div
        style={{ backgroundColor: isFaultAffected ? '#ef4444' : theme.hex }}
        className="absolute left-0 right-0 top-0 h-1"
      />

      {/* Card Header */}
      <div className="flex items-start justify-between gap-1.5 pt-0.5">
        <div className="flex min-w-0 items-center gap-2">
          <div
            style={{ backgroundColor: `${theme.hex}20`, color: theme.hex }}
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-white/10"
          >
            <HardwareIcon iconKey={iconKey} className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <div className="line-clamp-2 text-[11.5px] font-bold leading-tight text-slate-100">
              {name}
            </div>
            <div className="mt-0.5 line-clamp-1 font-mono text-[9px] text-slate-400">
              {subtitle}
            </div>
          </div>
        </div>

        {/* Status LED + Zoom Hint */}
        <div className="flex shrink-0 items-center gap-1">
          <span
            className={`h-2 w-2 rounded-full ${
              isFaultAffected
                ? 'bg-red-500 shadow-[0_0_8px_#ef4444]'
                : 'bg-emerald-400 shadow-[0_0_8px_#10b981]'
            }`}
          />
          {showZoomHint && (
            <ChevronRight className="h-3.5 w-3.5 text-slate-500 transition group-hover:translate-x-0.5 group-hover:text-slate-200" />
          )}
        </div>
      </div>

      {/* Port Strip (Vantage Hardware Bezel) */}
      {ports && ports.length > 0 && <PortStrip ports={ports} domainHex={theme.hex} />}

      {/* Footer Status or Depth 3 Collection/Trap Metadata */}
      {depth === 3 ? (
        <div className="flex flex-wrap items-center justify-between gap-1 pt-0.5 font-mono text-[8.5px]">
          {collectionBadge && (
            <span className={`rounded border px-1.5 py-0.5 font-semibold ${theme.badgeClass}`}>
              {collectionBadge}
            </span>
          )}
          {rawOutputTag && (
            <span className="rounded border border-slate-700 bg-slate-900 px-1.5 py-0.5 text-slate-300">
              {rawOutputTag}
            </span>
          )}
          {trapBadge && (
            <span className="inline-flex items-center gap-0.5 rounded border border-amber-500/45 bg-amber-500/15 px-1.5 py-0.5 text-amber-300">
              <AlertTriangle className="h-2.5 w-2.5" />
              {trapBadge}
            </span>
          )}
        </div>
      ) : (
        <div className="flex items-center justify-between gap-1 font-mono text-[9px] text-slate-400">
          <span
            className={
              isFaultAffected
                ? 'font-semibold text-red-400'
                : isFullDeepDive
                  ? 'font-semibold text-blue-300'
                  : ''
            }
          >
            {statusLabel ?? 'Online'}
          </span>
          {showZoomHint && (
            <span
              className={`text-[8.5px] transition ${
                isFullDeepDive
                  ? 'rounded bg-blue-500/20 px-1.5 py-0.5 font-bold text-blue-200'
                  : 'text-slate-500 opacity-0 group-hover:opacity-100'
              }`}
            >
              {isFullDeepDive ? 'Full Deep Dive →' : 'Overview →'}
            </span>
          )}
        </div>
      )}
    </button>
  );
};
