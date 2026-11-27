import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Search,
  Terminal,
} from 'lucide-react';
import { WINDOWS_DATA_TRAPS } from '../../data/devices/windowsServerLab';

interface DataTrapsChecklistProps {
  onInspectNode: (nodeId: string) => void;
  onOpenReportSheet: (sheetNumber: number) => void;
}

export const DataTrapsChecklist: React.FC<DataTrapsChecklistProps> = ({
  onInspectNode,
  onOpenReportSheet,
}) => {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<string>('All');

  const categories = useMemo(
    () => ['All', ...Array.from(new Set(WINDOWS_DATA_TRAPS.map((t) => t.category)))],
    []
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return WINDOWS_DATA_TRAPS.filter((t) => {
      if (category !== 'All' && t.category !== category) return false;
      if (!q) return true;
      return `${t.title} ${t.detail} ${t.engineeringRule} ${t.category}`
        .toLowerCase()
        .includes(q);
    });
  }, [category, search]);

  return (
    <div className="flex h-full flex-col overflow-hidden bg-[#0b0f19] px-4 pb-4 pt-3">
      {/* Header & Filter Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800 bg-[#111827] p-2.5">
        <div className="flex flex-wrap items-center gap-1">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition ${
                category === cat
                  ? 'border-amber-400/70 bg-amber-500/20 text-amber-200'
                  : 'border-slate-800 bg-[#0b0f19] text-slate-300 hover:border-slate-600'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="flex items-center rounded-lg border border-slate-700 bg-[#0b0f19] px-2.5 py-1">
          <Search className="mr-1.5 h-3.5 w-3.5 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter 12 engineering traps..."
            className="w-48 bg-transparent text-xs text-slate-100 placeholder-slate-500 outline-none"
          />
        </div>
      </div>

      {/* Traps Grid */}
      <div className="mt-3 grid flex-1 grid-cols-1 gap-3 overflow-y-auto pr-1 lg:grid-cols-2">
        {filtered.map((trap) => {
          const isCritical = trap.severity === 'critical';
          return (
            <div
              key={trap.id}
              className={`flex flex-col justify-between rounded-2xl border p-4 ${
                isCritical
                  ? 'border-red-500/45 bg-red-950/15'
                  : 'border-amber-500/40 bg-amber-950/15'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <AlertTriangle
                      className={`h-4 w-4 shrink-0 ${
                        isCritical ? 'text-red-400' : 'text-amber-400'
                      }`}
                    />
                    <span
                      className={`rounded px-1.5 py-0.5 text-[9.5px] font-bold uppercase ${
                        isCritical ? 'bg-red-500/25 text-red-200' : 'bg-amber-500/25 text-amber-200'
                      }`}
                    >
                      {trap.severity}
                    </span>
                    <span className="font-mono text-[10px] text-slate-400">{trap.category}</span>
                  </div>
                </div>

                <h3 className="mt-2 text-sm font-bold text-white">{trap.title}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-200">{trap.detail}</p>

                <div className="mt-2.5 flex items-start gap-2 rounded-lg border border-emerald-500/35 bg-emerald-950/30 p-2.5 text-xs text-emerald-100">
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
                  <span>
                    <strong>Rule:</strong> {trap.engineeringRule}
                  </span>
                </div>

                <div className="mt-2 flex items-center gap-2 rounded-lg border border-slate-800 bg-[#0b0f19] px-2.5 py-1.5 font-mono text-[10.5px] text-emerald-300">
                  <Terminal className="h-3.5 w-3.5 shrink-0 text-blue-400" />
                  <span className="truncate">{trap.verificationCommand}</span>
                </div>
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-slate-800/80 pt-2.5">
                <button
                  type="button"
                  onClick={() => onInspectNode(trap.relatedNodeId)}
                  className="inline-flex items-center gap-1 rounded-lg border border-blue-500/40 bg-blue-500/15 px-2.5 py-1 text-[11px] font-semibold text-blue-200 hover:bg-blue-500/25"
                >
                  <span>Inspect in Architecture</span>
                  <ArrowRight className="h-3 w-3" />
                </button>
                <button
                  type="button"
                  onClick={() => onOpenReportSheet(trap.relatedSheetNumber)}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-[#0b0f19] px-2.5 py-1 text-[11px] font-semibold text-slate-200 hover:border-blue-400"
                >
                  <span>Open Sheet {trap.relatedSheetNumber}</span>
                  <ArrowRight className="h-3 w-3" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
