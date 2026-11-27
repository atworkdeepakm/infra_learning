import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowDownLeft,
  ArrowUpRight,
  Check,
  ClipboardList,
  Copy,
  Network,
  Terminal,
  X,
} from 'lucide-react';
import { DepthLevel, DeviceInspectionData } from '../../types/infra';
import { DOMAIN_THEME } from '../../utils/domainColors';

type InspectorTab = 'inventory' | 'flows' | 'collection';

interface InventoryDrawerProps {
  device: DeviceInspectionData | null;
  depth: DepthLevel;
  onClose: () => void;
}

export const InventoryDrawer: React.FC<InventoryDrawerProps> = ({
  device,
  depth,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<InspectorTab>('inventory');
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);

  useEffect(() => {
    setActiveTab('inventory');
    setCopiedIdx(null);
  }, [device?.id]);

  if (!device) return null;

  const theme = DOMAIN_THEME[device.domain];

  const handleCopy = async (idx: number, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Ignore clipboard permission restrictions
    }
    setCopiedIdx(idx);
    setTimeout(() => setCopiedIdx(null), 1600);
  };

  return (
    <aside
      data-testid="device-inspector"
      className="pointer-events-auto fixed bottom-3 right-3 top-[60px] z-40 flex w-[410px] max-w-[94vw] flex-col overflow-hidden rounded-2xl border border-slate-700/90 bg-[#0f172a]/95 shadow-2xl backdrop-blur-xl"
    >
      {/* Header */}
      <div className="border-b border-slate-800 px-4 pb-3 pt-3.5">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <span
              className={`inline-block rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${theme.badgeClass}`}
            >
              {theme.label}
            </span>
            <h2 className="mt-1.5 text-base font-bold leading-snug text-white">{device.name}</h2>
            <p className="mt-0.5 font-mono text-[10.5px] text-slate-400">{device.subtitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close device inspector"
            className="rounded-lg border border-slate-700/80 bg-slate-900 p-1.5 text-slate-400 transition hover:border-slate-500 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* 3 Concise Tabs */}
        <div className="mt-3 grid grid-cols-3 gap-1 rounded-xl border border-slate-800 bg-[#0b0f19] p-1">
          <button
            type="button"
            onClick={() => setActiveTab('inventory')}
            className={`flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-[11px] font-semibold transition ${
              activeTab === 'inventory'
                ? 'bg-blue-500/20 text-blue-200'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <ClipboardList className="h-3.5 w-3.5" />
            <span>Inventory</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('flows')}
            className={`flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-[11px] font-semibold transition ${
              activeTab === 'flows'
                ? 'bg-emerald-500/20 text-emerald-200'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Network className="h-3.5 w-3.5" />
            <span>Flows</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('collection')}
            className={`flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-[11px] font-semibold transition ${
              activeTab === 'collection'
                ? 'bg-amber-500/20 text-amber-200'
                : depth === 3
                  ? 'text-amber-300/90 hover:text-amber-200'
                  : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Terminal className="h-3.5 w-3.5" />
            <span>Collect & Traps</span>
          </button>
        </div>
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 space-y-3 overflow-y-auto p-4 text-xs">
        {activeTab === 'inventory' && (
          <>
            {device.comingNextNote && (
              <div className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-[11px] font-medium text-amber-200">
                {device.comingNextNote}
              </div>
            )}
            <div className="rounded-lg border border-blue-500/30 bg-blue-500/10 px-3 py-2 text-[11px] text-blue-200">
              What inventory does this device/service have?
            </div>

            {device.inventory.map((grp) => (
              <div
                key={grp.groupName}
                className="rounded-xl border border-slate-800 bg-[#111827] p-3"
              >
                <div className="mb-1.5 text-[10.5px] font-bold uppercase tracking-wider text-slate-200">
                  {grp.groupName}
                </div>
                <ul className="space-y-1">
                  {grp.items.map((item) => (
                    <li key={item} className="flex items-start gap-2 text-slate-300">
                      <span
                        style={{ backgroundColor: theme.hex }}
                        className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full"
                      />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </>
        )}

        {activeTab === 'flows' && (
          <>
            <div className="rounded-xl border border-slate-800 bg-[#111827] p-3.5">
              <div className="mb-1 text-[10px] font-bold uppercase tracking-wider text-emerald-400">
                How It Connects & Flows
              </div>
              <p className="leading-relaxed text-slate-200">{device.connectionsSummary.overview}</p>
            </div>

            <div className="rounded-xl border border-slate-800 bg-[#111827] p-3">
              <div className="mb-1.5 flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-blue-300">
                <ArrowUpRight className="h-3.5 w-3.5" />
                Upstream / Inbound Connections
              </div>
              <ul className="space-y-1 text-slate-300">
                {device.connectionsSummary.upstream.map((u) => (
                  <li key={u} className="flex items-center gap-2">
                    <span className="h-1.5 w-1.5 rounded-full bg-blue-400" />
                    <span>{u}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-xl border border-slate-800 bg-[#111827] p-3">
              <div className="mb-1.5 flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-amber-300">
                <ArrowDownLeft className="h-3.5 w-3.5" />
                Downstream / Target Connections
              </div>
              <ul className="space-y-1 text-slate-300">
                {device.connectionsSummary.downstream.map((d) => (
                  <li key={d} className="flex items-center gap-2">
                    <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
                    <span>{d}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-xl border border-slate-800 bg-[#111827] p-3">
              <div className="mb-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Protocols, Ports & Cable Types
              </div>
              <div className="flex flex-wrap gap-1.5">
                {device.connectionsSummary.protocolsAndPorts.map((p) => (
                  <span
                    key={p}
                    className="rounded-md border border-emerald-500/35 bg-emerald-500/10 px-2 py-1 font-mono text-[10.5px] text-emerald-200"
                  >
                    {p}
                  </span>
                ))}
              </div>
            </div>
          </>
        )}

        {activeTab === 'collection' && (
          <>
            <div className="rounded-xl border border-slate-800 bg-[#111827] p-3">
              <div className="text-[10px] font-bold uppercase tracking-wider text-blue-400">
                Primary Collection Method
              </div>
              <div className="mt-1 font-medium text-slate-100">
                {device.collectionDetails.primaryMethod}
              </div>
              <div className="mt-1.5 font-mono text-[10px] text-slate-400">
                Output Format: {device.collectionDetails.rawFormat}
              </div>
            </div>

            {device.collectionDetails.commandsOrEndpoints.map((cmd, idx) => (
              <div
                key={cmd.label}
                className="overflow-hidden rounded-xl border border-slate-800 bg-[#111827]"
              >
                <div className="flex items-center justify-between border-b border-slate-800 px-3 py-1.5">
                  <span className="font-semibold text-slate-200">{cmd.label}</span>
                  <button
                    type="button"
                    onClick={() => handleCopy(idx, cmd.value)}
                    className="flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] text-slate-400 transition hover:bg-slate-800 hover:text-white"
                  >
                    {copiedIdx === idx ? (
                      <>
                        <Check className="h-3 w-3 text-emerald-400" />
                        <span className="text-emerald-300">Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3 w-3" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                </div>
                <pre className="overflow-x-auto bg-[#0b0f19] p-2.5 font-mono text-[10.5px] text-emerald-300 select-text">
                  {cmd.value}
                </pre>
              </div>
            ))}

            <div className="pt-1 text-[10px] font-bold uppercase tracking-wider text-amber-400">
              Critical Collection Traps
            </div>

            {device.collectionDetails.traps.map((trap) => (
              <div
                key={trap.title}
                className="rounded-xl border border-amber-500/40 bg-amber-950/20 p-3"
              >
                <div className="flex items-start gap-2">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                  <div>
                    <div className="font-bold text-amber-200">{trap.title}</div>
                    <p className="mt-1 leading-relaxed text-slate-200">{trap.detail}</p>
                  </div>
                </div>
              </div>
            ))}
          </>
        )}
      </div>
    </aside>
  );
};
