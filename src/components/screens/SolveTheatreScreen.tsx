import React from 'react';
import {
  Activity,
  ArrowRight,
  CheckCircle2,
  Loader2,
  Play,
  ShieldCheck,
  Sliders,
} from 'lucide-react';
import { useSeatingStore } from '../../store/useSeatingStore';
import { SolveTheatreCanvas } from '../three/SolveTheatreCanvas';

function ObjectiveSparkline({ data }: { data: number[] }) {
  if (!data || data.length < 2) return null;
  const max = Math.max(...data, 1);
  const w = 260;
  const h = 64;
  const pts = data
    .map((v, i) => {
      const x = (i / (data.length - 1)) * w;
      const y = h - (v / max) * (h - 8) - 4;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="h-16 w-full overflow-visible">
      <polyline
        fill="none"
        stroke="var(--g-accent)"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
        points={pts}
      />
    </svg>
  );
}

export const SolveTheatreScreen: React.FC = () => {
  const venue = useSeatingStore((s) => s.venue);
  const theme = useSeatingStore((s) => s.theme);
  const seats = useSeatingStore((s) => s.seats);
  const guests = useSeatingStore((s) => s.guests);
  const weights = useSeatingStore((s) => s.weights);
  const solveResult = useSeatingStore((s) => s.solveResult);
  const pipeline = useSeatingStore((s) => s.pipeline);
  const isSolving = useSeatingStore((s) => s.isSolving);
  const solveAnimProgress = useSeatingStore((s) => s.solveAnimProgress);
  const lowPowerMode = useSeatingStore((s) => s.lowPowerMode);

  const updateWeights = useSeatingStore((s) => s.updateWeights);
  const triggerFullSolve = useSeatingStore((s) => s.triggerFullSolve);
  const setScreen = useSeatingStore((s) => s.setScreen);

  return (
    <div className="mx-auto max-w-7xl space-y-5 px-4 py-6 sm:px-6">
      <div className="flex flex-col justify-between gap-4 border-b border-[var(--g-border)] pb-4 sm:flex-row sm:items-end">
        <div>
          <div className="mb-1.5 inline-flex items-center gap-2 rounded-full border border-[var(--g-border)] bg-white/5 px-3 py-1 text-xs font-medium text-[var(--g-accent)]">
            Step 5 of 8 · Step Functions FullSolve Pipeline
          </div>
          <h1 className="font-display text-3xl font-semibold sm:text-4xl">Solve theatre</h1>
          <p className="mt-1 text-sm text-[var(--g-muted)]">
            Households lift off as atomic units, both strict & relaxed branches execute in parallel, and every guest settles with zero hard violations.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => triggerFullSolve()}
            disabled={isSolving}
            className="btn-accent inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm"
          >
            {isSolving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
            {isSolving ? 'Solving…' : 'Run FullSolve'}
          </button>
          <button
            onClick={() => setScreen('seats')}
            className="btn-ghost inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-sm"
          >
            Inspect seats <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-12">
        {/* 3D Weightless Solve Canvas */}
        <div className="space-y-4 lg:col-span-8">
          <div className="glass-panel h-[440px] overflow-hidden rounded-2xl p-2">
            {lowPowerMode ? (
              <div className="flex h-full flex-col items-center justify-center rounded-xl bg-black/30 p-8 text-center">
                <Activity className="mb-3 h-10 w-10 text-[var(--g-accent)]" />
                <p className="font-display text-2xl">
                  {isSolving ? 'Optimising seating plan…' : `${guests.length} guests settled`}
                </p>
                <p className="mt-1 text-xs text-[var(--g-muted)]">
                  3D theatre paused in low-power mode · solver ran in {solveResult?.solveTimeMs ?? 0} ms
                </p>
              </div>
            ) : (
              <SolveTheatreCanvas
                venue={venue}
                theme={theme}
                seats={seats}
                guests={guests}
                solveResult={solveResult}
                animProgress={solveAnimProgress}
                isSolving={isSolving}
              />
            )}
          </div>

          {/* KPI Strip */}
          {solveResult && (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="glass-panel rounded-2xl p-3.5">
                <div className="text-[11px] uppercase tracking-wider text-[var(--g-muted)]">
                  Hard Violations
                </div>
                <div className="mt-1 flex items-center gap-1.5 text-2xl font-semibold text-emerald-400">
                  <ShieldCheck className="h-5 w-5" />
                  {solveResult.hardViolations.length}
                </div>
              </div>
              <div className="glass-panel rounded-2xl p-3.5">
                <div className="text-[11px] uppercase tracking-wider text-[var(--g-muted)]">
                  Solve Time
                </div>
                <div className="mt-1 text-2xl font-semibold">{solveResult.solveTimeMs} ms</div>
              </div>
              <div className="glass-panel rounded-2xl p-3.5">
                <div className="text-[11px] uppercase tracking-wider text-[var(--g-muted)]">
                  Elder Sight Line
                </div>
                <div className="mt-1 text-2xl font-semibold text-[var(--g-accent)]">
                  {Math.round(solveResult.avgElderSightline * 100)}%
                </div>
              </div>
              <div className="glass-panel rounded-2xl p-3.5">
                <div className="text-[11px] uppercase tracking-wider text-[var(--g-muted)]">
                  Fairness Δ
                </div>
                <div className="mt-1 text-2xl font-semibold">
                  {solveResult.fairnessDelta.toFixed(3)}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Right: Step Functions Pipeline + Objective Weights */}
        <div className="space-y-4 lg:col-span-4">
          {/* Pipeline Status */}
          <div className="glass-panel rounded-2xl p-4">
            <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-[var(--g-muted)]">
              FullSolve Workflow
            </h3>
            <div className="space-y-2.5">
              {pipeline.map((st) => (
                <div
                  key={st.id}
                  className={`flex items-start gap-2.5 rounded-xl border p-2.5 text-xs transition ${
                    st.status === 'running'
                      ? 'border-[var(--g-accent)] bg-[var(--g-accent)]/10'
                      : st.status === 'done'
                      ? 'border-white/10 bg-white/5'
                      : 'border-white/5 opacity-55'
                  }`}
                >
                  {st.status === 'done' ? (
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                  ) : st.status === 'running' ? (
                    <Loader2 className="mt-0.5 h-4 w-4 shrink-0 animate-spin text-[var(--g-accent)]" />
                  ) : (
                    <span className="mt-1 h-3 w-3 shrink-0 rounded-full border border-white/30" />
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono font-medium">{st.label}</span>
                      {st.durationMs !== undefined && (
                        <span className="text-[10px] text-[var(--g-muted)]">{st.durationMs}ms</span>
                      )}
                    </div>
                    <p className="mt-0.5 text-[11px] text-[var(--g-muted)]">{st.detail}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Live Objective Sparkline */}
          {solveResult && (
            <div className="glass-panel rounded-2xl p-4">
              <div className="mb-1 flex items-center justify-between text-xs">
                <span className="uppercase tracking-wider text-[var(--g-muted)]">Live Objective</span>
                <span className="font-mono font-semibold text-[var(--g-accent)]">
                  {solveResult.objectiveScore.toFixed(0)}
                </span>
              </div>
              <ObjectiveSparkline data={solveResult.objectiveHistory} />
              <div className="mt-1 flex items-center gap-3 text-[10px] text-[var(--g-muted)]">
                <span className="inline-flex items-center gap-1">
                  <span className="h-2 w-2 rounded-full bg-rose-400" /> Bride
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="h-2 w-2 rounded-full bg-blue-400" /> Groom
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="h-2 w-2 rounded-full bg-[#F6A821]" /> VIP
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="h-2 w-2 rounded-full bg-sky-400" /> Wheelchair
                </span>
              </div>
            </div>
          )}

          {/* Tunable Soft Objective Weights */}
          <div className="glass-panel space-y-3 rounded-2xl p-4 text-xs">
            <div className="flex items-center gap-2 font-semibold uppercase tracking-wider text-[var(--g-muted)]">
              <Sliders className="h-3.5 w-3.5 text-[var(--g-accent)]" />
              Soft Objective Weights
            </div>
            {[
              { key: 'viewWeight', label: 'Sight-line quality (elders/VIP)' },
              { key: 'warmthWeight', label: 'Warmth priority' },
              { key: 'fairnessWeight', label: 'Bride/Groom fairness balance' },
              { key: 'draughtWeight', label: 'Draught avoidance' },
            ].map((item) => (
              <div key={item.key}>
                <div className="mb-1 flex justify-between">
                  <span>{item.label}</span>
                  <span className="font-mono text-[var(--g-accent)]">
                    {weights[item.key as keyof typeof weights].toFixed(2)}
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={2}
                  step={0.05}
                  value={weights[item.key as keyof typeof weights]}
                  onChange={(e) =>
                    updateWeights({ [item.key]: parseFloat(e.target.value) })
                  }
                  className="w-full accent-[var(--g-accent)]"
                />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
