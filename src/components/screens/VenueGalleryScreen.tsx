import React from 'react';
import { ArrowRight, Check, Flame, Sparkles, Users } from 'lucide-react';
import { THEME_BY_ID, THEMES } from '../../data/themes';
import { generateSeatsForVenue, VENUES } from '../../data/venues';
import { useSeatingStore } from '../../store/useSeatingStore';
import { VenuePreviewCanvas } from '../three/VenuePreviewCanvas';

export const VenueGalleryScreen: React.FC = () => {
  const activeVenue = useSeatingStore((s) => s.venue);
  const selectVenue = useSeatingStore((s) => s.selectVenue);
  const selectTheme = useSeatingStore((s) => s.selectTheme);
  const setScreen = useSeatingStore((s) => s.setScreen);
  const lowPowerMode = useSeatingStore((s) => s.lowPowerMode);

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-6 sm:px-6">
      {/* Editorial Hero */}
      <div className="flex flex-col justify-between gap-4 border-b border-[var(--g-border)] pb-6 md:flex-row md:items-end">
        <div className="max-w-3xl">
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-2 rounded-full border border-[var(--g-border)] bg-white/5 px-3 py-1 text-xs font-medium text-[var(--g-accent)]">
              <Sparkles className="h-3.5 w-3.5" />
              Winter Wedding Seating Optimizer
            </span>
            <span className="rounded-full border border-white/15 bg-black/25 px-2.5 py-1 text-[11px] font-mono text-[var(--g-muted)]">
              Amplify
            </span>
            <span className="rounded-full border border-white/15 bg-black/25 px-2.5 py-1 text-[11px] font-mono text-[var(--g-muted)]">
              Step Functions
            </span>
            <span className="rounded-full border border-white/15 bg-black/25 px-2.5 py-1 text-[11px] font-mono text-[var(--g-muted)]">
              Lambda
            </span>
          </div>
          <h1 className="font-display text-4xl font-semibold tracking-tight sm:text-5xl">
            Shaadi Seating Solver
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-[var(--g-text)]/90 sm:text-base">
            Seat 400 guests at a winter wedding. Give grandparents a spot away from the draught,
            leave space for wheelchairs, and keep those two uncles at separate tables.
          </p>
          <p className="mt-1.5 text-xs leading-relaxed text-[var(--g-muted)] sm:text-sm">
            <strong className="text-[var(--g-accent)]">The hard part:</strong> Finding a workable
            seating plan when everyone wants the same warm tables, then adjusting it when a family
            RSVPs at the last minute.
          </p>
        </div>
        <button
          onClick={() => setScreen('colour')}
          className="btn-accent inline-flex shrink-0 items-center justify-center gap-2 rounded-full px-6 py-3 text-sm"
        >
          Customize colour story
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>

      {/* 3 Venue Cards with Live 3D Previews */}
      <div className="grid gap-6 lg:grid-cols-3">
        {VENUES.map((v) => {
          const isSelected = v.id === activeVenue.id;
          const cardTheme = THEME_BY_ID[v.defaultThemeId];
          const previewSeats = generateSeatsForVenue(v.tables);

          return (
            <article
              key={v.id}
              className={`glass-panel group flex flex-col overflow-hidden rounded-2xl transition-all duration-300 ${
                isSelected
                  ? 'ring-2 ring-[var(--g-accent)] shadow-2xl shadow-black/40'
                  : 'hover:border-[var(--g-accent)]/60 hover:-translate-y-1'
              }`}
            >
              {/* 3D Preview Window */}
              <div className="relative h-56 w-full overflow-hidden border-b border-[var(--g-border)]">
                {lowPowerMode ? (
                  <div
                    className="flex h-full w-full flex-col items-center justify-center p-6 text-center"
                    style={{
                      background: `radial-gradient(circle at 50% 35%, ${cardTheme.tokens.primary}, ${cardTheme.tokens.wall})`,
                    }}
                  >
                    <p className="font-display text-3xl" style={{ color: cardTheme.tokens.text }}>
                      {v.shortName}
                    </p>
                    <p className="mt-1 text-xs" style={{ color: cardTheme.tokens.accent }}>
                      2D low-power preview active
                    </p>
                  </div>
                ) : (
                  <VenuePreviewCanvas venue={v} theme={cardTheme} seats={previewSeats} />
                )}

                <div className="pointer-events-none absolute left-3 top-3 flex items-center gap-2">
                  <span className="rounded-full bg-black/60 px-2.5 py-1 text-[11px] font-medium uppercase tracking-wider text-white backdrop-blur-md">
                    {v.stageType}
                  </span>
                  {isSelected && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[var(--g-accent)] px-2.5 py-1 text-[11px] font-semibold text-[#1a100c]">
                      <Check className="h-3 w-3" /> Selected
                    </span>
                  )}
                </div>
              </div>

              {/* Card Body */}
              <div className="flex flex-1 flex-col p-5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h2 className="font-display text-2xl font-semibold leading-tight">{v.name}</h2>
                    <p className="text-xs text-[var(--g-muted)]">{v.location}</p>
                  </div>
                </div>

                <p className="mt-3 text-sm leading-relaxed text-[var(--g-muted)]">{v.description}</p>

                {/* Metrics */}
                <div className="mt-4 grid grid-cols-2 gap-2.5 text-xs">
                  <div className="flex items-center gap-2 rounded-xl bg-white/5 px-3 py-2">
                    <Users className="h-4 w-4 text-[var(--g-accent)]" />
                    <div>
                      <div className="font-semibold text-[var(--g-text)]">{v.capacity} guests</div>
                      <div className="text-[11px] text-[var(--g-muted)]">{v.tables.length} tables</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 rounded-xl bg-white/5 px-3 py-2">
                    <Flame className="h-4 w-4 text-[var(--g-accent)]" />
                    <div>
                      <div className="font-semibold text-[var(--g-text)]">{v.ambientTempC}°C base</div>
                      <div className="truncate text-[11px] text-[var(--g-muted)]">
                        {v.indoor ? 'Indoor HVAC' : 'Heaters'}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Palette Swatches */}
                <div className="mt-4">
                  <div className="mb-1.5 text-[11px] uppercase tracking-wider text-[var(--g-muted)]">
                    Colour stories available
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {THEMES.map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => {
                          selectVenue(v.id, true);
                          selectTheme(t.id);
                        }}
                        title={`Preview ${v.shortName} in ${t.name}`}
                        className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-black/25 px-2 py-1 text-[11px] transition hover:border-[var(--g-accent)]"
                      >
                        <span className="flex -space-x-1">
                          <span
                            className="h-3 w-3 rounded-full ring-1 ring-black/40"
                            style={{ background: t.tokens.primary }}
                          />
                          <span
                            className="h-3 w-3 rounded-full ring-1 ring-black/40"
                            style={{ background: t.tokens.accent }}
                          />
                          <span
                            className="h-3 w-3 rounded-full ring-1 ring-black/40"
                            style={{ background: t.tokens.cloth }}
                          />
                        </span>
                        <span className="hidden xl:inline">{t.name.split(' ')[0]}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Actions */}
                <div className="mt-5 flex items-center gap-2 pt-2">
                  <button
                    onClick={() => {
                      selectVenue(v.id);
                      setScreen('plan');
                    }}
                    className={`${
                      isSelected ? 'btn-accent' : 'btn-ghost'
                    } inline-flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium`}
                  >
                    {isSelected ? 'Lay out hall' : 'Choose this venue'}
                    <ArrowRight className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => {
                      selectVenue(v.id);
                      setScreen('seats');
                    }}
                    className="btn-ghost rounded-xl px-3.5 py-2.5 text-sm"
                    title="Jump straight to first-person seat view"
                  >
                    Seat view
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {/* Quick Demo Walkthrough Banner */}
      <div className="glass-panel flex flex-col items-start justify-between gap-4 rounded-2xl p-5 sm:flex-row sm:items-center">
        <div>
          <h3 className="font-display text-xl font-semibold">Ready-to-run 400-guest seed loaded</h3>
          <p className="text-sm text-[var(--g-muted)]">
            Jump directly to <strong className="text-[var(--g-text)]">Table 9, Seat 4</strong> to experience the
            first-person mandap view, or drag a heater on the Plan View to watch warmth update live.
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap gap-2">
          <button
            onClick={() => setScreen('seats')}
            className="btn-ghost rounded-full px-4 py-2 text-xs font-medium"
          >
            Preview Table 9, Seat 4
          </button>
          <button
            onClick={() => setScreen('solve')}
            className="btn-accent rounded-full px-4 py-2 text-xs font-semibold"
          >
            Watch Solve Theatre
          </button>
        </div>
      </div>
    </div>
  );
};
