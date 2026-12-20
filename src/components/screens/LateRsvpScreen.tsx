import React from 'react';
import { ArrowRight, GitCompare, Sparkles, UserPlus } from 'lucide-react';
import { useSeatingStore } from '../../store/useSeatingStore';
import { SolveTheatreCanvas } from '../three/SolveTheatreCanvas';

export const LateRsvpScreen: React.FC = () => {
  const venue = useSeatingStore((s) => s.venue);
  const theme = useSeatingStore((s) => s.theme);
  const seats = useSeatingStore((s) => s.seats);
  const guests = useSeatingStore((s) => s.guests);
  const solveResult = useSeatingStore((s) => s.solveResult);
  const lowPowerMode = useSeatingStore((s) => s.lowPowerMode);

  const triggerLateRsvp = useSeatingStore((s) => s.triggerLateRsvp);
  const setSelectedSeat = useSeatingStore((s) => s.setSelectedSeat);
  const setScreen = useSeatingStore((s) => s.setScreen);

  const moved = solveResult?.movedGuests ?? [];
  const stayed = solveResult?.stayedCount ?? guests.length;

  return (
    <div className="mx-auto max-w-7xl space-y-5 px-4 py-6 sm:px-6">
      <div className="flex flex-col justify-between gap-4 border-b border-[var(--g-border)] pb-4 sm:flex-row sm:items-end">
        <div>
          <div className="mb-1.5 inline-flex items-center gap-2 rounded-full border border-[var(--g-border)] bg-white/5 px-3 py-1 text-xs font-medium text-[var(--g-accent)]">
            <GitCompare className="h-3.5 w-3.5" />
            Step 7 of 8 · Minimal-Move Re-Solve
          </div>
          <h1 className="font-display text-3xl font-semibold sm:text-4xl">Late RSVP ripple</h1>
          <p className="mt-1 text-sm text-[var(--g-muted)]">
            Unaffected households stay frozen. Only the guests who need to shift illuminate with gold trails.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => triggerLateRsvp()}
            className="btn-accent animate-gold-pulse inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold"
          >
            <UserPlus className="h-4 w-4" />
            Add Late RSVP Household (4 guests)
          </button>
          <button
            onClick={() => setScreen('export')}
            className="btn-ghost inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-sm"
          >
            Export cards <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Headline Impact Banner */}
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="glass-panel rounded-2xl p-4">
          <div className="text-[11px] uppercase tracking-wider text-[var(--g-muted)]">Guests Moved</div>
          <div className="mt-1 font-display text-4xl font-semibold text-[var(--g-accent)]">
            {moved.length}
          </div>
          <div className="text-xs text-[var(--g-muted)]">Highlighted with gold ripple arcs</div>
        </div>
        <div className="glass-panel rounded-2xl p-4">
          <div className="text-[11px] uppercase tracking-wider text-[var(--g-muted)]">Stayed Put</div>
          <div className="mt-1 font-display text-4xl font-semibold text-emerald-300">
            {stayed}
          </div>
          <div className="text-xs text-[var(--g-muted)]">Frozen in place — zero disruption</div>
        </div>
        <div className="glass-panel rounded-2xl p-4">
          <div className="text-[11px] uppercase tracking-wider text-[var(--g-muted)]">Re-solve Time</div>
          <div className="mt-1 font-display text-4xl font-semibold">
            {solveResult?.solveTimeMs ?? 0} ms
          </div>
          <div className="text-xs text-[var(--g-muted)]">Branch: {solveResult?.branchWon}</div>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-12">
        {/* 3D Ripple View */}
        <div className="glass-panel h-[440px] overflow-hidden rounded-2xl p-2 lg:col-span-7">
          {lowPowerMode ? (
            <div className="flex h-full flex-col items-center justify-center rounded-xl bg-black/30 p-8 text-center">
              <Sparkles className="mb-3 h-10 w-10 text-[var(--g-accent)]" />
              <p className="font-display text-2xl">
                {moved.length} guests moved · {stayed} stayed put
              </p>
            </div>
          ) : (
            <SolveTheatreCanvas
              venue={venue}
              theme={theme}
              seats={seats}
              guests={guests}
              solveResult={solveResult}
              animProgress={1}
              isSolving={false}
              rippleMode={true}
            />
          )}
        </div>

        {/* Move Diff Table */}
        <div className="glass-panel flex flex-col rounded-2xl p-4 lg:col-span-5">
          <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-[var(--g-muted)]">
            Minimal-Move Diff
          </h3>
          {moved.length === 0 ? (
            <div className="flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-white/15 p-8 text-center">
              <UserPlus className="mb-2 h-8 w-8 text-[var(--g-accent)] opacity-80" />
              <p className="text-sm font-medium">No late RSVP triggered yet</p>
              <p className="mt-1 text-xs text-[var(--g-muted)]">
                Click &ldquo;Add Late RSVP Household&rdquo; above to add the Bansal family from Mumbai and watch only affected guests shift.
              </p>
            </div>
          ) : (
            <div className="max-h-[370px] space-y-2.5 overflow-y-auto pr-1">
              {moved.map((m) => (
                <div
                  key={m.guestId}
                  className="rounded-xl border border-[var(--g-accent)]/35 bg-[var(--g-accent)]/10 p-3 text-xs"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="font-semibold text-[var(--g-text)]">{m.guestName}</div>
                      <div className="text-[11px] text-[var(--g-muted)]">{m.householdName}</div>
                    </div>
                    <button
                      onClick={() => {
                        setSelectedSeat(m.toSeatId);
                        setScreen('seats');
                      }}
                      className="rounded-full bg-white/10 px-2.5 py-1 text-[10px] font-medium hover:bg-[var(--g-accent)] hover:text-[#1A100C]"
                    >
                      View seat
                    </button>
                  </div>
                  <div className="mt-2 flex items-center gap-2 font-mono text-[11px]">
                    <span className="rounded bg-black/30 px-1.5 py-0.5 text-white/75">
                      {m.fromSeatId ?? 'NEW RSVP'}
                    </span>
                    <ArrowRight className="h-3 w-3 text-[var(--g-accent)]" />
                    <span className="rounded bg-[var(--g-accent)]/25 px-1.5 py-0.5 text-[var(--g-accent)]">
                      {m.toSeatId}
                    </span>
                  </div>
                  <p className="mt-1.5 text-[11px] text-[var(--g-muted)]">{m.reason}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
