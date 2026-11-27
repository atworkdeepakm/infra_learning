import React, { useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  FileSearch,
  Wrench,
  XCircle,
} from 'lucide-react';
import {
  DISCREPANCY_CLASSIFICATION,
  FORWARD_PIPELINE_STAGES,
  REVERSE_PIPELINE_STAGES,
  WINDOWS_TROUBLESHOOTING_TICKETS,
} from '../../data/devices/windowsServerLab';
import { DiscrepancyType } from '../../types/infra';

export const ReverseTroubleshooter: React.FC = () => {
  const [activeTicketId, setActiveTicketId] = useState<string>(WINDOWS_TROUBLESHOOTING_TICKETS[0].id);
  const [stageIndex, setStageIndex] = useState<number>(0);
  const [selectedDiagnosis, setSelectedDiagnosis] = useState<Record<string, DiscrepancyType>>({});

  const ticket =
    WINDOWS_TROUBLESHOOTING_TICKETS.find((t) => t.id === activeTicketId) ??
    WINDOWS_TROUBLESHOOTING_TICKETS[0];

  const currentStage = ticket.stages[stageIndex] ?? ticket.stages[0];
  const userChoice = selectedDiagnosis[ticket.id];
  const isCorrect = userChoice === ticket.correctType;
  const solvedCount = WINDOWS_TROUBLESHOOTING_TICKETS.filter(
    (t) => selectedDiagnosis[t.id] === t.correctType
  ).length;

  const handleSelectTicket = (id: string) => {
    setActiveTicketId(id);
    setStageIndex(0);
  };

  const handleDiagnose = (type: DiscrepancyType) => {
    setSelectedDiagnosis((prev) => ({ ...prev, [ticket.id]: type }));
  };

  return (
    <div className="flex h-full flex-col overflow-hidden bg-[#0b0f19] px-4 pb-4 pt-3">
      {/* Forward Collection vs Reverse Troubleshooting Pipeline Banner */}
      <div className="grid grid-cols-1 gap-2 rounded-xl border border-slate-800 bg-[#111827] p-3 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <div className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-blue-400">
            Forward Data Collection Flow (11 Stages)
          </div>
          <div className="flex flex-wrap items-center gap-1">
            {FORWARD_PIPELINE_STAGES.map((st, idx) => (
              <React.Fragment key={st.step}>
                <span className="rounded border border-slate-700 bg-[#0b0f19] px-1.5 py-0.5 font-mono text-[9.5px] text-slate-200">
                  {st.step}. {st.label}
                </span>
                {idx < FORWARD_PIPELINE_STAGES.length - 1 && (
                  <ArrowRight className="h-3 w-3 text-slate-600" />
                )}
              </React.Fragment>
            ))}
          </div>
        </div>

        <div className="border-t border-slate-800 pt-2 lg:col-span-5 lg:border-l lg:border-t-0 lg:pl-3 lg:pt-0">
          <div className="mb-1.5 flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-amber-300">
            <span>Reverse Troubleshooting Flow (Always Walk Backward!)</span>
            <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 font-mono text-emerald-300">
              Solved {solvedCount}/{WINDOWS_TROUBLESHOOTING_TICKETS.length}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-1">
            {['Report', 'Database', 'Parser', 'Raw Output', 'Command'].map((lbl, idx) => (
              <React.Fragment key={lbl}>
                <button
                  type="button"
                  onClick={() => setStageIndex(idx)}
                  className={`rounded border px-2 py-0.5 font-mono text-[10px] font-semibold transition ${
                    stageIndex === idx
                      ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                      : 'border-slate-700 bg-[#0b0f19] text-slate-300 hover:border-slate-500'
                  }`}
                >
                  {lbl}
                </button>
                {idx < 4 && <ArrowLeft className="h-3 w-3 text-amber-500/70" />}
              </React.Fragment>
            ))}
          </div>
        </div>
      </div>

      {/* Main Split: 6 Ticket List + Active Interactive Reverse Workbench */}
      <div className="mt-3 grid flex-1 grid-cols-1 gap-3 overflow-hidden lg:grid-cols-12">
        {/* Left: 6 Bug Tickets */}
        <div className="flex flex-col space-y-1.5 overflow-y-auto pr-1 lg:col-span-4">
          <div className="px-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
            6 Real Windows Server Bug Tickets
          </div>
          {WINDOWS_TROUBLESHOOTING_TICKETS.map((t) => {
            const active = t.id === ticket.id;
            const solved = selectedDiagnosis[t.id] === t.correctType;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => handleSelectTicket(t.id)}
                className={`rounded-xl border p-3 text-left transition ${
                  active
                    ? 'border-blue-400/70 bg-blue-500/15'
                    : 'border-slate-800 bg-[#111827] hover:border-slate-600'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-white">{t.shortTitle}</span>
                  {solved ? (
                    <span className="inline-flex items-center gap-1 rounded bg-emerald-500/20 px-1.5 py-0.5 font-mono text-[9.5px] font-bold text-emerald-300">
                      <CheckCircle2 className="h-3 w-3" /> Type {t.correctType}
                    </span>
                  ) : (
                    <span className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[9.5px] text-slate-400">
                      Open
                    </span>
                  )}
                </div>
                <p className="mt-1 text-[11px] leading-snug text-slate-300">{t.symptom}</p>
              </button>
            );
          })}
        </div>

        {/* Right: Reverse Inspection Simulator */}
        <div className="flex flex-col space-y-3 overflow-y-auto rounded-2xl border border-slate-800 bg-[#111827] p-4 lg:col-span-8">
          <div className="border-b border-slate-800 pb-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="text-base font-bold text-white">{ticket.title}</h2>
                <p className="mt-1 text-xs italic text-amber-200">{ticket.clientComplaint}</p>
              </div>
              <div className="flex shrink-0 items-center gap-1.5">
                <button
                  type="button"
                  disabled={stageIndex === 0}
                  onClick={() => setStageIndex((i) => Math.max(0, i - 1))}
                  className="rounded-lg border border-slate-700 bg-[#0b0f19] px-2.5 py-1 text-xs font-semibold text-slate-200 disabled:opacity-35"
                >
                  ← Prev Stage
                </button>
                <button
                  type="button"
                  disabled={stageIndex >= ticket.stages.length - 1}
                  onClick={() => setStageIndex((i) => Math.min(ticket.stages.length - 1, i + 1))}
                  className="rounded-lg border border-amber-400/60 bg-amber-500/20 px-2.5 py-1 text-xs font-semibold text-amber-200 disabled:opacity-35"
                >
                  Walk Backward →
                </button>
              </div>
            </div>

            {/* 5 Stage Stepper Tabs */}
            <div className="mt-3 grid grid-cols-5 gap-1.5">
              {REVERSE_PIPELINE_STAGES.map((st, idx) => {
                const active = stageIndex === idx;
                const evidence = ticket.stages[idx];
                return (
                  <button
                    key={st.stage}
                    type="button"
                    onClick={() => setStageIndex(idx)}
                    className={`rounded-lg border p-2 text-left transition ${
                      active
                        ? 'border-blue-400 bg-blue-500/20 text-white'
                        : 'border-slate-800 bg-[#0b0f19] text-slate-400 hover:border-slate-600'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[10px] font-bold">
                      <span>{st.label}</span>
                      {evidence?.isRootCause && userChoice && (
                        <span className="h-2 w-2 rounded-full bg-red-400" />
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Evidence Viewer for Current Stage */}
          <div className="rounded-xl border border-slate-800 bg-[#0b0f19] p-3.5">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-xs font-bold text-cyan-300">
                <FileSearch className="h-4 w-4" />
                {currentStage.title} — {currentStage.artifactLabel}
              </span>
              <span className="font-mono text-[10px] text-slate-400">
                Reverse Step {stageIndex + 1} / 5
              </span>
            </div>
            <pre className="mt-2 overflow-x-auto rounded-lg border border-slate-800 bg-[#111827] p-3 font-mono text-[11px] leading-relaxed text-emerald-300 select-text">
              {currentStage.snippet}
            </pre>
            <div className="mt-2 flex items-start gap-2 text-xs text-slate-200">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-blue-400" />
              <span>{currentStage.finding}</span>
            </div>
          </div>

          {/* Discrepancy Classification Quiz (Type A / B / C / D) */}
          <div>
            <div className="mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-300">
              Classify This Bug (Type A / B / C / D):
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {(['A', 'B', 'C', 'D'] as DiscrepancyType[]).map((code) => {
                const meta = DISCREPANCY_CLASSIFICATION[code];
                const picked = userChoice === code;
                return (
                  <button
                    key={code}
                    type="button"
                    data-testid={`diagnose-type-${code}`}
                    onClick={() => handleDiagnose(code)}
                    className={`rounded-xl border p-2.5 text-left transition ${
                      picked
                        ? meta.colorClass
                        : 'border-slate-800 bg-[#0b0f19] text-slate-300 hover:border-slate-600'
                    }`}
                  >
                    <div className="text-xs font-bold">{meta.name}</div>
                    <div className="mt-0.5 text-[10.5px] opacity-85">{meta.summary}</div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Mentor Feedback */}
          {userChoice && (
            <div
              data-testid="troubleshooter-feedback"
              className={`rounded-xl border p-3.5 text-xs ${
                isCorrect
                  ? 'border-emerald-500/50 bg-emerald-950/30'
                  : 'border-red-500/50 bg-red-950/30'
              }`}
            >
              <div className="flex items-start gap-2">
                {isCorrect ? (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                ) : (
                  <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
                )}
                <div className="space-y-1.5">
                  <div className={`font-bold ${isCorrect ? 'text-emerald-300' : 'text-red-300'}`}>
                    {isCorrect
                      ? `Correct! Confirmed ${DISCREPANCY_CLASSIFICATION[ticket.correctType].name}.`
                      : `Not Type ${userChoice} — walk all 5 reverse stages to see where the data changed!`}
                  </div>
                  <p className="text-slate-200">{ticket.mentorExplanation}</p>
                  <p className="text-amber-200">
                    <strong>Why not check the script first?</strong> {ticket.whyNotFirstCheck}
                  </p>
                  <div className="flex items-center gap-1.5 rounded-lg border border-slate-700 bg-[#0b0f19] px-2.5 py-1.5 font-mono text-[10.5px] text-emerald-300">
                    <Wrench className="h-3.5 w-3.5 shrink-0" />
                    <span>Fix: {ticket.fixAction}</span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
