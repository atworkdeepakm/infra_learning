import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Calculator,
  Database,
  FileText,
  Filter,
  Search,
  Sparkles,
  Terminal,
} from 'lucide-react';
import { WINDOWS_REPORT_SHEETS } from '../../data/devices/windowsServer';
import { ReportHeaderRow } from '../../types/infra';

interface ReportHeadersExplorerProps {
  activeSheetNumber: number;
  onSelectSheet: (sheetNumber: number) => void;
}

export const ReportHeadersExplorer: React.FC<ReportHeadersExplorerProps> = ({
  activeSheetNumber,
  onSelectSheet,
}) => {
  const [filterText, setFilterText] = useState('');
  const [selectedHeaderId, setSelectedHeaderId] = useState<string | null>(null);
  const [activeDrillFilter, setActiveDrillFilter] = useState<string>('ServerName = SRV-PROD-01');

  const sheet =
    WINDOWS_REPORT_SHEETS.find((s) => s.sheetNumber === activeSheetNumber) ??
    WINDOWS_REPORT_SHEETS[0];

  const filteredHeaders = useMemo(() => {
    const q = filterText.trim().toLowerCase();
    if (!q) return sheet.headers;
    return sheet.headers.filter((h) =>
      `${h.reportColumnName} ${h.mainCategory} ${h.rawLogField} ${h.command} ${h.rawFileName} ${h.transformationLogic} ${h.clientInsight}`
        .toLowerCase()
        .includes(q)
    );
  }, [filterText, sheet.headers]);

  const activeHeader: ReportHeaderRow | null = useMemo(() => {
    if (selectedHeaderId) {
      const found = sheet.headers.find((h) => h.id === selectedHeaderId);
      if (found) return found;
    }
    return sheet.headers[0] ?? null;
  }, [selectedHeaderId, sheet.headers]);

  const handleCellDrill = (targetSheet: number, filterKey?: string) => {
    if (filterKey) setActiveDrillFilter(filterKey);
    onSelectSheet(targetSheet);
    setSelectedHeaderId(null);
  };

  return (
    <div className="flex h-full flex-col overflow-hidden bg-[#0b0f19] px-4 pb-4 pt-3">
      {/* Top 8-Sheet Selector Pills + Filter Banner */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800 bg-[#111827] p-2">
        <div className="flex flex-wrap items-center gap-1">
          {WINDOWS_REPORT_SHEETS.map((s) => {
            const active = s.sheetNumber === sheet.sheetNumber;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => {
                  onSelectSheet(s.sheetNumber);
                  setSelectedHeaderId(null);
                }}
                className={`rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold transition ${
                  active
                    ? 'border-blue-400/70 bg-blue-500/20 text-white shadow-sm'
                    : 'border-slate-800 bg-[#0b0f19] text-slate-300 hover:border-slate-600 hover:text-white'
                }`}
              >
                {s.shortName}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          <span className="flex items-center gap-1 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-2.5 py-1 font-mono text-[10.5px] text-emerald-300">
            <Filter className="h-3 w-3" />
            {activeDrillFilter}
          </span>
          <div className="flex items-center rounded-lg border border-slate-700 bg-[#0b0f19] px-2.5 py-1">
            <Search className="mr-1.5 h-3 w-3 text-slate-400" />
            <input
              type="text"
              value={filterText}
              onChange={(e) => setFilterText(e.target.value)}
              placeholder="Filter columns/commands..."
              className="w-40 bg-transparent text-[11px] text-slate-100 placeholder-slate-500 outline-none"
            />
          </div>
        </div>
      </div>

      {/* Scrollable Content */}
      <div className="mt-3 flex-1 space-y-3 overflow-y-auto pr-1">
        {/* Interactive Sheet Preview Table (With Clickable Drill-Down Links on Sheet 1) */}
        <div className="rounded-xl border border-slate-800 bg-[#111827] p-3">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-white">{sheet.name}</h2>
              <p className="text-xs text-slate-400">{sheet.description}</p>
            </div>
            <div className="flex flex-wrap gap-1.5 font-mono text-[10px]">
              {sheet.rawFiles.map((rf) => (
                <span
                  key={rf}
                  className="rounded border border-cyan-500/35 bg-cyan-500/10 px-2 py-0.5 text-cyan-200"
                >
                  {rf}
                </span>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto rounded-lg border border-slate-800 bg-[#0b0f19]">
            <table className="w-full border-collapse text-left text-[11px]">
              <thead>
                <tr className="border-b border-slate-800 bg-slate-900/70 text-[10px] uppercase tracking-wider text-slate-400">
                  {sheet.sampleColumns.map((col) => (
                    <th key={col.key} className="px-3 py-2 font-semibold whitespace-nowrap">
                      {col.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {sheet.sampleRows.map((row, idx) => (
                  <tr key={idx} className="border-b border-slate-800/60 last:border-0">
                    {sheet.sampleColumns.map((col) => {
                      const val = row[col.key] ?? '';
                      if (col.linkToSheet) {
                        return (
                          <td key={col.key} className="px-3 py-2">
                            <button
                              type="button"
                              onClick={() => handleCellDrill(col.linkToSheet!, col.filterKey)}
                              className="inline-flex items-center gap-1 text-left font-medium text-blue-400 underline decoration-blue-400/50 underline-offset-2 transition hover:text-blue-200"
                              title={`Click to drill down to Sheet ${col.linkToSheet}`}
                            >
                              <span>{val}</span>
                              <ArrowRight className="h-3 w-3 shrink-0" />
                            </button>
                          </td>
                        );
                      }
                      return (
                        <td key={col.key} className="px-3 py-2 font-mono text-slate-200">
                          {val}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Interactive Lineage Strip for Selected Header Row */}
        {activeHeader && (
          <div
            data-testid="report-lineage-strip"
            className="rounded-xl border border-blue-500/40 bg-[#111827] p-3"
          >
            <div className="mb-2 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-blue-400" />
                <span className="text-xs font-bold uppercase tracking-wider text-blue-200">
                  Data Lineage Strip — {activeHeader.reportColumnName}
                </span>
              </div>
              {activeHeader.drillDownSheet && (
                <button
                  type="button"
                  onClick={() => handleCellDrill(activeHeader.drillDownSheet!)}
                  className="inline-flex items-center gap-1 rounded-lg border border-blue-400/50 bg-blue-500/15 px-2.5 py-1 text-[11px] font-semibold text-blue-200 hover:bg-blue-500/25"
                >
                  Jump to Sheet {activeHeader.drillDownSheet} <ArrowRight className="h-3 w-3" />
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 gap-2 lg:grid-cols-5">
              <div className="rounded-lg border border-slate-800 bg-[#0b0f19] p-2.5">
                <div className="flex items-center gap-1 text-[10px] font-bold uppercase text-emerald-400">
                  <Terminal className="h-3 w-3" /> 1. Command
                </div>
                <pre className="mt-1 whitespace-pre-wrap font-mono text-[10px] text-emerald-200">
                  {activeHeader.command}
                </pre>
              </div>

              <div className="rounded-lg border border-slate-800 bg-[#0b0f19] p-2.5 lg:col-span-2">
                <div className="flex items-center justify-between text-[10px] font-bold uppercase text-cyan-300">
                  <span className="flex items-center gap-1">
                    <FileText className="h-3 w-3" /> 2. {activeHeader.rawFileName}
                  </span>
                  <span className="rounded bg-cyan-500/15 px-1 text-[8.5px]">SYNTHETIC</span>
                </div>
                <pre className="mt-1 max-h-28 overflow-auto font-mono text-[10px] text-slate-200 select-text">
                  {activeHeader.syntheticSnippet}
                </pre>
              </div>

              <div className="rounded-lg border border-slate-800 bg-[#0b0f19] p-2.5">
                <div className="flex items-center gap-1 text-[10px] font-bold uppercase text-amber-300">
                  <Calculator className="h-3 w-3" /> 3. Transformation Formula
                </div>
                <p className="mt-1 font-mono text-[10px] text-amber-100">
                  {activeHeader.transformationLogic}
                </p>
              </div>

              <div className="rounded-lg border border-slate-800 bg-[#0b0f19] p-2.5">
                <div className="flex items-center gap-1 text-[10px] font-bold uppercase text-purple-300">
                  <Database className="h-3 w-3" /> 4. Report Cell & Insight
                </div>
                <div className="mt-1 font-mono text-[10.5px] font-semibold text-white">
                  {activeHeader.sampleValue}
                </div>
                <p className="mt-1 text-[10.5px] text-slate-300">{activeHeader.clientInsight}</p>
              </div>
            </div>
          </div>
        )}

        {/* 9-Column Master Header Specification Table */}
        <div className="rounded-xl border border-slate-800 bg-[#111827] p-3">
          <div className="mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-300">
            9-Column Master Header Specification (Click Any Row to Inspect Lineage)
          </div>
          <div className="overflow-x-auto rounded-lg border border-slate-800 bg-[#0b0f19]">
            <table className="w-full border-collapse text-left text-[10.5px]">
              <thead>
                <tr className="border-b border-slate-800 bg-slate-900/80 text-[9.5px] uppercase tracking-wider text-slate-400">
                  <th className="px-2.5 py-2">Report Name</th>
                  <th className="px-2.5 py-2">Main Category</th>
                  <th className="px-2.5 py-2">Report Column Name</th>
                  <th className="px-2.5 py-2">Raw Log Field</th>
                  <th className="px-2.5 py-2">Command</th>
                  <th className="px-2.5 py-2">Raw File Name</th>
                  <th className="px-2.5 py-2">Transformation / Logic</th>
                  <th className="px-2.5 py-2">Clickable Drill-Down Target</th>
                  <th className="px-2.5 py-2">Client Insight</th>
                </tr>
              </thead>
              <tbody>
                {filteredHeaders.map((h) => {
                  const selected = activeHeader?.id === h.id;
                  return (
                    <tr
                      key={h.id}
                      onClick={() => setSelectedHeaderId(h.id)}
                      className={`cursor-pointer border-b border-slate-800/60 transition ${
                        selected ? 'bg-blue-500/15' : 'hover:bg-slate-900/70'
                      }`}
                    >
                      <td className="px-2.5 py-2 font-semibold text-slate-200 whitespace-nowrap">
                        {h.reportName}
                      </td>
                      <td className="px-2.5 py-2 text-slate-300 whitespace-nowrap">
                        {h.mainCategory}
                      </td>
                      <td className="px-2.5 py-2 font-semibold text-blue-300">
                        {h.reportColumnName}
                      </td>
                      <td className="px-2.5 py-2 font-mono text-slate-300">{h.rawLogField}</td>
                      <td className="px-2.5 py-2 font-mono text-emerald-300">{h.command}</td>
                      <td className="px-2.5 py-2 font-mono text-cyan-300">{h.rawFileName}</td>
                      <td className="px-2.5 py-2 font-mono text-amber-200">
                        {h.transformationLogic}
                      </td>
                      <td className="px-2.5 py-2 text-blue-300">{h.drillDownTarget}</td>
                      <td className="px-2.5 py-2 text-slate-300">{h.clientInsight}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
