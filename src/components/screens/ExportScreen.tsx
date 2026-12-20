import React, { useMemo, useState } from 'react';
import { Download, Eye, Printer, Search, Share2 } from 'lucide-react';
import { useSeatingStore } from '../../store/useSeatingStore';
import { SeatViewCanvas } from '../three/SeatViewCanvas';

export const ExportScreen: React.FC = () => {
  const venue = useSeatingStore((s) => s.venue);
  const theme = useSeatingStore((s) => s.theme);
  const seats = useSeatingStore((s) => s.seats);
  const seatViews = useSeatingStore((s) => s.seatViews);
  const guests = useSeatingStore((s) => s.guests);
  const households = useSeatingStore((s) => s.households);
  const solveResult = useSeatingStore((s) => s.solveResult);
  const lowPowerMode = useSeatingStore((s) => s.lowPowerMode);

  const setSelectedSeat = useSeatingStore((s) => s.setSelectedSeat);
  const setScreen = useSeatingStore((s) => s.setScreen);
  const showToast = useSeatingStore((s) => s.showToast);

  const [query, setQuery] = useState('Mehta');
  const [pickedGuestId, setPickedGuestId] = useState<string | null>(guests[0]?.id ?? null);
  const [tab, setTab] = useState<'find' | 'cards'>('find');

  const hhById = useMemo(() => new Map(households.map((h) => [h.id, h])), [households]);
  const seatById = useMemo(() => new Map(seats.map((s) => [s.id, s])), [seats]);
  const guestById = useMemo(() => new Map(guests.map((g) => [g.id, g])), [guests]);

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return guests.slice(0, 14);
    return guests
      .filter(
        (g) =>
          g.name.toLowerCase().includes(q) ||
          (hhById.get(g.householdId)?.name ?? '').toLowerCase().includes(q)
      )
      .slice(0, 18);
  }, [query, guests, hhById]);

  const pickedGuest = (pickedGuestId ? guestById.get(pickedGuestId) : null) ?? matches[0] ?? guests[0];
  const pickedSeatId = pickedGuest ? solveResult?.assignments[pickedGuest.id] : null;
  const pickedSeat = pickedSeatId ? seatById.get(pickedSeatId) : null;
  const pickedView = pickedSeat ? seatViews[pickedSeat.id] : null;

  const downloadCsv = () => {
    const header = 'guest_id,name,household,family,table,seat,sightline_pct,temp_c,status,dietary\n';
    const rows = guests.map((g) => {
      const sid = solveResult?.assignments[g.id] ?? '';
      const seat = sid ? seatById.get(sid) : null;
      const sv = sid ? seatViews[sid] : null;
      return [
        g.id,
        `"${g.name}"`,
        `"${hhById.get(g.householdId)?.name ?? ''}"`,
        g.family,
        seat ? `Table ${seat.tableNumber}` : '',
        seat ? seat.index : '',
        sv ? Math.round(sv.sightline * 100) : '',
        sv ? sv.tempC : '',
        seat?.status ?? 'AVAILABLE',
        g.dietary ?? '',
      ].join(',');
    });
    const blob = new Blob([header + rows.join('\n')], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `shaadi-seating-solver-${venue.id}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Exported seating chart CSV', 'success');
  };

  return (
    <div className="mx-auto max-w-7xl space-y-5 px-4 py-6 sm:px-6">
      <div className="no-print flex flex-col justify-between gap-4 border-b border-[var(--g-border)] pb-4 sm:flex-row sm:items-end">
        <div>
          <div className="mb-1.5 inline-flex items-center gap-2 rounded-full border border-[var(--g-border)] bg-white/5 px-3 py-1 text-xs font-medium text-[var(--g-accent)]">
            <Share2 className="h-3.5 w-3.5" />
            Step 8 of 8 · Export & Guest Share Page
          </div>
          <h1 className="font-display text-3xl font-semibold sm:text-4xl">
            Export & &ldquo;Find My Seat&rdquo;
          </h1>
          <p className="mt-1 text-sm text-[var(--g-muted)]">
            Print table cards or PDF seating chart, export CSV, or share the interactive guest lookup with their first-person seat view.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={downloadCsv}
            className="btn-ghost inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs"
          >
            <Download className="h-3.5 w-3.5" /> Export CSV
          </button>
          <button
            onClick={() => window.print()}
            className="btn-accent inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold"
          >
            <Printer className="h-3.5 w-3.5" /> Print PDF / Table Cards
          </button>
        </div>
      </div>

      {/* Mode Switch */}
      <div className="no-print glass-panel inline-flex gap-1 rounded-xl p-1 text-xs">
        <button
          onClick={() => setTab('find')}
          className={`rounded-lg px-4 py-2 font-medium transition ${
            tab === 'find' ? 'bg-[var(--g-accent)] text-[#1a100c]' : 'hover:bg-white/5'
          }`}
        >
          Guest &ldquo;Find My Seat&rdquo; Page
        </button>
        <button
          onClick={() => setTab('cards')}
          className={`rounded-lg px-4 py-2 font-medium transition ${
            tab === 'cards' ? 'bg-[var(--g-accent)] text-[#1a100c]' : 'hover:bg-white/5'
          }`}
        >
          Table Cards ({venue.tables.length})
        </button>
      </div>

      {tab === 'find' && (
        <div className="grid gap-5 lg:grid-cols-12">
          <div className="glass-panel space-y-3 rounded-2xl p-4 lg:col-span-5">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[var(--g-muted)]" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search guest name or family (e.g. Mehta, Sharma, Nair)…"
                className="w-full rounded-xl border border-white/15 bg-black/35 py-2 pl-9 pr-3 text-sm outline-none focus:border-[var(--g-accent)]"
              />
            </div>
            <div className="max-h-[380px] space-y-1.5 overflow-y-auto pr-1">
              {matches.map((g) => {
                const sid = solveResult?.assignments[g.id];
                const st = sid ? seatById.get(sid) : null;
                const active = pickedGuest?.id === g.id;
                return (
                  <button
                    key={g.id}
                    onClick={() => setPickedGuestId(g.id)}
                    className={`flex w-full items-center justify-between rounded-xl border px-3 py-2.5 text-left text-xs transition ${
                      active
                        ? 'border-[var(--g-accent)] bg-[var(--g-accent)]/15'
                        : 'border-white/5 bg-white/5 hover:border-white/20'
                    }`}
                  >
                    <div>
                      <div className="font-semibold text-[var(--g-text)]">{g.name}</div>
                      <div className="text-[11px] text-[var(--g-muted)]">
                        {hhById.get(g.householdId)?.name}
                      </div>
                    </div>
                    <span className="rounded-full bg-black/35 px-2.5 py-1 font-mono text-[11px] text-[var(--g-accent)]">
                      {st ? `T${st.tableNumber} · S${st.index}` : '—'}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="glass-panel flex flex-col overflow-hidden rounded-2xl lg:col-span-7">
            {pickedGuest && pickedSeat && pickedView ? (
              <>
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--g-border)] p-4">
                  <div>
                    <div className="text-[11px] uppercase tracking-wider text-[var(--g-accent)]">
                      Welcome to {venue.name}
                    </div>
                    <h2 className="font-display text-3xl font-semibold">{pickedGuest.name}</h2>
                    <p className="text-sm text-[var(--g-muted)]">
                      Table {pickedSeat.tableNumber}, Seat {pickedSeat.index} · {pickedView.summary}
                    </p>
                  </div>
                  <button
                    onClick={() => {
                      setSelectedSeat(pickedSeat.id);
                      setScreen('seats');
                    }}
                    className="btn-accent inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold"
                  >
                    <Eye className="h-3.5 w-3.5" /> Open full view
                  </button>
                </div>
                <div className="h-[340px] w-full p-2">
                  {lowPowerMode ? (
                    <div className="flex h-full items-center justify-center rounded-xl bg-black/30 p-6 text-center text-sm text-[var(--g-muted)]">
                      {pickedView.summary} · {pickedView.tempC}°C
                    </div>
                  ) : (
                    <SeatViewCanvas
                      venue={venue}
                      theme={theme}
                      seats={seats}
                      seatView={pickedView}
                      compact
                    />
                  )}
                </div>
              </>
            ) : (
              <div className="p-10 text-center text-sm text-[var(--g-muted)]">
                Select a guest to preview their personalized Find My Seat card.
              </div>
            )}
          </div>
        </div>
      )}

      {/* Printable Table Cards Grid */}
      <div className={`${tab === 'cards' ? 'grid' : 'hidden print-only'} gap-4 sm:grid-cols-2 lg:grid-cols-3`}>
        {venue.tables.map((t) => {
          const tSeats = seats.filter((s) => s.tableId === t.id && s.guestId);
          return (
            <div
              key={t.id}
              className="break-inside-avoid rounded-2xl border p-4"
              style={{
                background: theme.tokens.cloth,
                color: '#221414',
                borderColor: theme.tokens.accent,
              }}
            >
              <div className="flex items-center justify-between border-b pb-2" style={{ borderColor: '#d6c6b0' }}>
                <h3 className="font-display text-2xl font-bold">{t.label}</h3>
                <span className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: theme.tokens.primary }}>
                  {theme.name}
                </span>
              </div>
              <ul className="mt-2.5 space-y-1 text-xs">
                {tSeats.length === 0 ? (
                  <li className="opacity-60">Open reserve table</li>
                ) : (
                  tSeats.map((s) => {
                    const g = s.guestId ? guestById.get(s.guestId) : null;
                    return (
                      <li key={s.id} className="flex justify-between gap-2">
                        <span className="truncate font-medium">
                          {s.index}. {g?.name ?? 'Guest'}
                        </span>
                        <span className="shrink-0 opacity-65">{g?.dietary ?? 'Veg'}</span>
                      </li>
                    );
                  })
                )}
              </ul>
            </div>
          );
        })}
      </div>
    </div>
  );
};
