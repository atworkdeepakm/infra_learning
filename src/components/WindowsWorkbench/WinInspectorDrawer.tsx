import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  Calculator,
  Check,
  Copy,
  Database,
  FileText,
  ShieldAlert,
  Terminal,
  X,
} from 'lucide-react';
import { WinNode5TabData } from '../../types/infra';
import { DOMAIN_THEME } from '../../utils/domainColors';

type WinTab = 'inventory' | 'commands' | 'formulas' | 'report' | 'traps';

interface WinInspectorDrawerProps {
  data: WinNode5TabData | null;
  onClose: () => void;
  onJumpToReportSheet: (sheetNumber: number) => void;
}

export const WinInspectorDrawer: React.FC<WinInspectorDrawerProps> = ({
  data,
  onClose,
  onJumpToReportSheet,
}) => {
  const [tab, setTab] = useState<WinTab>('inventory');
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);

  useEffect(() => {
    setTab('inventory');
    setCopiedIdx(null);
  }, [data?.id]);

  if (!data) return null;

  const theme = DOMAIN_THEME[data.domain];

  const handleCopy = async (idx: number, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Clipboard fallback
    }
    setCopiedIdx(idx);
    setTimeout(() => setCopiedIdx(null), 1500);
  };

  const tabs: { id: WinTab; label: string; icon: React.ReactNode }[] = [
    { id: 'inventory', label: '1. Inventory', icon: <BookOpen className="h-3.5 w-3.5" /> },
    { id: 'commands', label: '2. Raw & Cmd', icon: <Terminal className="h-3.5 w-3.5" /> },
    { id: 'formulas', label: '3. Formulas', icon: <Calculator className="h-3.5 w-3.5" /> },
    { id: 'report', label: '4. Sheet', icon: <Database className="h-3.5 w-3.5" /> },
    { id: 'traps', label: '5. Traps', icon: <ShieldAlert className="h-3.5 w-3.5" /> },
  ];

  return (
    <aside
      data-testid="win-inspector-drawer"
      className="pointer-events-auto fixed bottom-3 right-3 top-[102px] z-40 flex w-[456px] max-w-[95vw] flex-col overflow-hidden rounded-2xl border border-slate-700/90 bg-[#0f172a]/96 shadow-2xl backdrop-blur-xl"
    >
      {/* Header */}
      <div className="border-b border-slate-800 px-4 pb-3 pt-3">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <span
                className={`rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase ${theme.badgeClass}`}
              >
                {theme.label}
              </span>
              {data.layerLabel && (
                <span className="rounded border border-slate-700 bg-slate-900 px-1.5 py-0.5 font-mono text-[9.5px] text-slate-300">
                  {data.layerLabel}
                </span>
              )}
            </div>
            <h2 className="mt-1.5 text-base font-bold leading-snug text-white">{data.name}</h2>
            <p className="mt-0.5 font-mono text-[10.5px] text-slate-400">{data.subtitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Windows inspector"
            className="rounded-lg border border-slate-700 bg-slate-900 p-1.5 text-slate-400 transition hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* 5 Job-Specific Tabs */}
        <div className="mt-3 grid grid-cols-5 gap-1 rounded-xl border border-slate-800 bg-[#0b0f19] p-1">
          {tabs.map((t) => {
            const active = tab === t.id;
            const isTrap = t.id === 'traps';
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`flex flex-col items-center justify-center gap-0.5 rounded-lg py-1.5 text-[10px] font-semibold transition ${
                  active
                    ? isTrap
                      ? 'bg-amber-500/20 text-amber-200'
                      : 'bg-blue-500/20 text-blue-200'
                    : isTrap
                      ? 'text-amber-300/80 hover:text-amber-200'
                      : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {t.icon}
                <span className="truncate">{t.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Body */}
      <div className="flex-1 space-y-3 overflow-y-auto p-4 text-xs">
        {/* TAB 1: WHAT IT IS & INVENTORY */}
        {tab === 'inventory' && (
          <>
            <div className="rounded-xl border border-slate-800 bg-[#111827] p-3.5">
              <div className="mb-1 text-[10px] font-bold uppercase tracking-wider text-blue-400">
                What It Is & Role
              </div>
              <p className="leading-relaxed text-slate-200">{data.whatItIs.summary}</p>
            </div>

            <div className="rounded-xl border border-slate-800 bg-[#111827] p-3.5">
              <div className="mb-2 text-[10px] font-bold uppercase tracking-wider text-emerald-400">
                Exact Attributes Collected
              </div>
              <ul className="space-y-1.5">
                {data.whatItIs.attributes.map((a) => (
                  <li key={a} className="flex items-start gap-2 text-slate-200">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-400" />
                    <span className="font-mono text-[11px]">{a}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-xl border border-purple-500/35 bg-purple-950/20 p-3.5">
              <div className="mb-1 flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider text-purple-300">
                  Client Insight ({data.whatItIs.insightCategory})
                </span>
              </div>
              <p className="leading-relaxed text-purple-100">{data.whatItIs.clientInsight}</p>
            </div>
          </>
        )}

        {/* TAB 2: COMMANDS & SYNTHETIC RAW LOG */}
        {tab === 'commands' && (
          <>
            {data.commandsAndRaw.commands.map((c, idx) => (
              <div
                key={c.label}
                className="overflow-hidden rounded-xl border border-slate-800 bg-[#111827]"
              >
                <div className="flex items-center justify-between border-b border-slate-800 px-3 py-1.5">
                  <span className="font-semibold text-slate-100">{c.label}</span>
                  <button
                    type="button"
                    onClick={() => handleCopy(idx, c.cmd)}
                    className="flex items-center gap-1 rounded px-2 py-0.5 text-[10px] text-slate-300 hover:bg-slate-800"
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
                  {c.cmd}
                </pre>
                <div className="border-t border-slate-800/80 px-3 py-1.5 text-[10.5px] text-amber-200/90">
                  Privilege: {c.privilege}
                  {c.scope ? ` · Scope: ${c.scope}` : ''}
                </div>
              </div>
            ))}

            <div className="overflow-hidden rounded-xl border border-cyan-500/40 bg-[#111827]">
              <div className="flex items-center justify-between border-b border-slate-800 bg-cyan-950/30 px-3 py-1.5">
                <span className="flex items-center gap-1.5 font-mono text-[10.5px] font-bold text-cyan-200">
                  <FileText className="h-3.5 w-3.5" />
                  {data.commandsAndRaw.syntheticFileName}
                </span>
                <span className="rounded bg-cyan-500/20 px-1.5 py-0.5 font-mono text-[9px] font-bold text-cyan-200">
                  SYNTHETIC SAMPLE
                </span>
              </div>
              <pre className="overflow-x-auto bg-[#0b0f19] p-3 font-mono text-[10.5px] leading-relaxed text-slate-200 select-text">
                {data.commandsAndRaw.syntheticRawSnippet}
              </pre>
            </div>
          </>
        )}

        {/* TAB 3: PARSING & FORMULAS */}
        {tab === 'formulas' && (
          <>
            <div className="space-y-2.5">
              {data.parsingAndFormulas.formulas.map((f) => (
                <div
                  key={f.name}
                  className="rounded-xl border border-slate-800 bg-[#111827] p-3"
                >
                  <div className="text-[10px] font-bold uppercase tracking-wider text-cyan-300">
                    {f.name}
                  </div>
                  <div className="mt-1.5 rounded-lg bg-[#0b0f19] p-2 font-mono text-[10.5px] text-amber-200">
                    {f.expression}
                  </div>
                  <div className="mt-1.5 font-mono text-[10.5px] text-emerald-300">
                    Example: {f.example}
                  </div>
                </div>
              ))}
            </div>

            <div className="rounded-xl border border-slate-800 bg-[#111827] p-3">
              <div className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Parser Normalization Rules
              </div>
              <ul className="space-y-1.5 text-slate-200">
                {data.parsingAndFormulas.normalizations.map((n) => (
                  <li key={n} className="flex items-start gap-2">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-blue-400" />
                    <span>{n}</span>
                  </li>
                ))}
              </ul>
            </div>
          </>
        )}

        {/* TAB 4: REPORT SHEET & JOIN KEYS */}
        {tab === 'report' && (
          <>
            <div className="rounded-xl border border-blue-500/40 bg-blue-950/20 p-3.5">
              <div className="text-[10px] font-bold uppercase tracking-wider text-blue-300">
                Target Report Destination
              </div>
              <div className="mt-1 text-sm font-bold text-white">
                {data.reportAndJoins.sheetName}
              </div>
              <div className="mt-1 font-mono text-[10.5px] text-slate-300">
                Drill-Down Filter: {data.reportAndJoins.filterKey}
              </div>
              <button
                type="button"
                onClick={() => onJumpToReportSheet(data.reportAndJoins.sheetNumber)}
                className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-blue-400/60 bg-blue-500/20 px-3 py-1.5 text-xs font-semibold text-blue-100 transition hover:bg-blue-500/30"
              >
                <span>Open Sheet {data.reportAndJoins.sheetNumber} Explorer</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="rounded-xl border border-purple-500/35 bg-purple-950/20 p-3">
              <div className="mb-2 text-[10px] font-bold uppercase tracking-wider text-purple-300">
                Relational Database Join Keys
              </div>
              <div className="flex flex-wrap gap-1.5">
                {data.reportAndJoins.joinKeys.map((jk) => (
                  <span
                    key={jk}
                    className="rounded-md border border-purple-400/40 bg-purple-500/15 px-2 py-0.5 font-mono text-[10.5px] text-purple-200"
                  >
                    {jk}
                  </span>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-2 rounded-xl border border-slate-800 bg-[#111827] p-3">
              <div>
                <div className="text-[10px] font-bold uppercase text-slate-400">Upstream</div>
                <div className="mt-1 text-slate-200">
                  {data.reportAndJoins.upstream.join(' · ')}
                </div>
              </div>
              <div>
                <div className="text-[10px] font-bold uppercase text-slate-400">Downstream</div>
                <div className="mt-1 text-slate-200">
                  {data.reportAndJoins.downstream.join(' · ')}
                </div>
              </div>
            </div>
          </>
        )}

        {/* TAB 5: DATA TRAPS */}
        {tab === 'traps' && (
          <div className="space-y-3">
            {data.traps.map((trap) => {
              const isCrit = trap.severity === 'critical';
              return (
                <div
                  key={trap.id}
                  className={`rounded-xl border p-3.5 ${
                    isCrit
                      ? 'border-red-500/50 bg-red-950/25'
                      : 'border-amber-500/45 bg-amber-950/20'
                  }`}
                >
                  <div className="flex items-start gap-2">
                    <AlertTriangle
                      className={`mt-0.5 h-4 w-4 shrink-0 ${
                        isCrit ? 'text-red-400' : 'text-amber-400'
                      }`}
                    />
                    <div>
                      <span
                        className={`rounded px-1.5 py-0.5 text-[9px] font-bold uppercase ${
                          isCrit ? 'bg-red-500/25 text-red-200' : 'bg-amber-500/25 text-amber-200'
                        }`}
                      >
                        {trap.severity}
                      </span>
                      <h3 className="mt-1 font-bold text-white">{trap.title}</h3>
                      <p className="mt-1 leading-relaxed text-slate-200">{trap.detail}</p>
                      <div className="mt-2 rounded-lg border border-emerald-500/35 bg-emerald-950/30 p-2 text-[11px] text-emerald-200">
                        <strong>Check:</strong> {trap.check}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </aside>
  );
};
