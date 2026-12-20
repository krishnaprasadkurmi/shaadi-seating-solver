import React from 'react';
import { ArrowRight, Check, Palette, ShieldCheck } from 'lucide-react';
import { contrastRatio, THEMES } from '../../data/themes';
import { useSeatingStore } from '../../store/useSeatingStore';
import { VenuePreviewCanvas } from '../three/VenuePreviewCanvas';

export const ColourStoryScreen: React.FC = () => {
  const venue = useSeatingStore((s) => s.venue);
  const seats = useSeatingStore((s) => s.seats);
  const activeTheme = useSeatingStore((s) => s.theme);
  const selectTheme = useSeatingStore((s) => s.selectTheme);
  const setScreen = useSeatingStore((s) => s.setScreen);
  const lowPowerMode = useSeatingStore((s) => s.lowPowerMode);

  const bodyContrast = contrastRatio(activeTheme.tokens.text, activeTheme.tokens.wall);
  const mutedContrast = contrastRatio(activeTheme.tokens.muted, activeTheme.tokens.surface);
  const accentOnWall = contrastRatio(activeTheme.tokens.accent, activeTheme.tokens.wall);

  const tokenList = [
    { label: 'Wall', hex: activeTheme.tokens.wall },
    { label: 'Primary', hex: activeTheme.tokens.primary },
    { label: 'Accent', hex: activeTheme.tokens.accent },
    { label: 'Table Cloth (Ivory)', hex: activeTheme.tokens.cloth },
    { label: 'Aisle Carpet', hex: activeTheme.tokens.carpet },
  ];

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6">
      <div className="flex flex-col justify-between gap-4 border-b border-[var(--g-border)] pb-5 sm:flex-row sm:items-end">
        <div>
          <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-[var(--g-border)] bg-white/5 px-3 py-1 text-xs font-medium text-[var(--g-accent)]">
            <Palette className="h-3.5 w-3.5" />
            Step 2 of 8 · Design Tokens
          </div>
          <h1 className="font-display text-4xl font-semibold">Colour story</h1>
          <p className="mt-1 text-sm text-[var(--g-muted)]">
            One palette drives the 3D stage, table runners, florals, carpet, lighting, and UI contrast everywhere.
          </p>
        </div>
        <button
          onClick={() => setScreen('plan')}
          className="btn-accent inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm"
        >
          Continue to Hall Layout
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Live 3D Stage Preview */}
        <div className="lg:col-span-7">
          <div className="glass-panel overflow-hidden rounded-2xl">
            <div className="flex items-center justify-between border-b border-[var(--g-border)] px-4 py-3 text-xs">
              <span className="font-medium">
                Live Stage Preview · {venue.name} ({venue.stageType})
              </span>
              <span className="text-[var(--g-accent)]">{activeTheme.name}</span>
            </div>
            <div className="h-[420px] w-full">
              {lowPowerMode ? (
                <div
                  className="flex h-full flex-col items-center justify-center p-8 text-center"
                  style={{
                    background: `radial-gradient(circle, ${activeTheme.tokens.primary}, ${activeTheme.tokens.wall})`,
                  }}
                >
                  <p className="font-display text-4xl">{activeTheme.name}</p>
                  <p className="mt-2 text-sm text-[var(--g-muted)]">{activeTheme.tagline}</p>
                </div>
              ) : (
                <VenuePreviewCanvas venue={venue} theme={activeTheme} seats={seats} stageMode />
              )}
            </div>
          </div>
        </div>

        {/* Palette Picker + Token Inspector + WCAG Contrast Check */}
        <div className="space-y-4 lg:col-span-5">
          <div className="space-y-3">
            {THEMES.map((t) => {
              const selected = t.id === activeTheme.id;
              return (
                <button
                  key={t.id}
                  onClick={() => selectTheme(t.id)}
                  className={`glass-panel w-full rounded-2xl p-4 text-left transition ${
                    selected
                      ? 'ring-2 ring-[var(--g-accent)] bg-white/10'
                      : 'hover:border-[var(--g-accent)]/60'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="font-display text-2xl font-semibold leading-none">{t.name}</div>
                      <div className="mt-1 text-xs text-[var(--g-muted)]">{t.tagline}</div>
                    </div>
                    {selected && (
                      <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-[var(--g-accent)] text-[#1A100C]">
                        <Check className="h-4 w-4" />
                      </span>
                    )}
                  </div>

                  {/* Swatch Bar */}
                  <div className="mt-3 flex gap-1.5">
                    {[t.tokens.wall, t.tokens.primary, t.tokens.accent, t.tokens.cloth, t.tokens.carpet].map(
                      (hex, i) => (
                        <div
                          key={i}
                          className="h-7 flex-1 rounded-lg border border-white/15"
                          style={{ background: hex }}
                          title={hex}
                        />
                      )
                    )}
                  </div>
                  <div className="mt-2 flex items-center gap-1.5">
                    <span className="text-[10px] uppercase tracking-wider text-[var(--g-muted)]">
                      Florals:
                    </span>
                    {t.tokens.florals.map((hex, i) => (
                      <span
                        key={i}
                        className="h-4 w-4 rounded-full border border-white/25"
                        style={{ background: hex }}
                        title={hex}
                      />
                    ))}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Token Hex Table */}
          <div className="glass-panel rounded-2xl p-4">
            <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-[var(--g-muted)]">
              Active Theme Tokens
            </h3>
            <div className="space-y-2 text-xs">
              {tokenList.map((tk) => (
                <div key={tk.label} className="flex items-center justify-between rounded-lg bg-white/5 px-3 py-2">
                  <span className="flex items-center gap-2">
                    <span
                      className="h-4 w-4 rounded border border-white/20"
                      style={{ background: tk.hex }}
                    />
                    {tk.label}
                  </span>
                  <code className="font-mono text-[11px] text-[var(--g-accent)]">{tk.hex}</code>
                </div>
              ))}
            </div>
          </div>

          {/* Contrast Check */}
          <div className="glass-panel rounded-2xl p-4">
            <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--g-muted)]">
              <ShieldCheck className="h-4 w-4 text-emerald-400" />
              WCAG Text Contrast Audit
            </div>
            <div className="grid grid-cols-3 gap-2 text-center text-xs">
              {[
                { label: 'Body / Wall', val: bodyContrast },
                { label: 'Muted / Card', val: mutedContrast },
                { label: 'Accent / Wall', val: accentOnWall },
              ].map((c) => (
                <div key={c.label} className="rounded-xl bg-white/5 p-2.5">
                  <div className="font-mono text-base font-semibold text-emerald-300">{c.val}:1</div>
                  <div className="mt-0.5 text-[10px] text-[var(--g-muted)]">{c.label}</div>
                  <div className="mt-1 text-[10px] font-medium text-emerald-400">
                    {c.val >= 4.5 ? 'AA Pass ✓' : 'Check'}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
