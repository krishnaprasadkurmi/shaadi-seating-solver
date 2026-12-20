import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Eye,
  Flame,
  Plus,
  ShieldAlert,
  Trash2,
  Upload,
  Users,
  Wind,
} from 'lucide-react';
import { draughtToColor, sampleComfortAt, warmthToColor } from '../../lib/comfort';
import { useSeatingStore } from '../../store/useSeatingStore';
import type { Guest } from '../../types';

type DragItem =
  | { kind: 'heater'; id: string }
  | { kind: 'table'; id: string }
  | { kind: 'door'; id: string };

export const PlanViewScreen: React.FC = () => {
  const venue = useSeatingStore((s) => s.venue);
  const theme = useSeatingStore((s) => s.theme);
  const seats = useSeatingStore((s) => s.seats);
  const seatViews = useSeatingStore((s) => s.seatViews);
  const tableComfort = useSeatingStore((s) => s.tableComfort);
  const guests = useSeatingStore((s) => s.guests);
  const households = useSeatingStore((s) => s.households);
  const keepApartPairs = useSeatingStore((s) => s.keepApartPairs);
  const solveResult = useSeatingStore((s) => s.solveResult);
  const selectedTableId = useSeatingStore((s) => s.selectedTableId);
  const selectedSeatId = useSeatingStore((s) => s.selectedSeatId);
  const showWarmthLayer = useSeatingStore((s) => s.showWarmthLayer);
  const showDraughtLayer = useSeatingStore((s) => s.showDraughtLayer);

  const setSelectedTable = useSeatingStore((s) => s.setSelectedTable);
  const setSelectedSeat = useSeatingStore((s) => s.setSelectedSeat);
  const setShowWarmthLayer = useSeatingStore((s) => s.setShowWarmthLayer);
  const setShowDraughtLayer = useSeatingStore((s) => s.setShowDraughtLayer);
  const moveHeater = useSeatingStore((s) => s.moveHeater);
  const addHeater = useSeatingStore((s) => s.addHeater);
  const removeHeater = useSeatingStore((s) => s.removeHeater);
  const moveTable = useSeatingStore((s) => s.moveTable);
  const moveDoorWindow = useSeatingStore((s) => s.moveDoorWindow);
  const toggleTableTallCentrepiece = useSeatingStore((s) => s.toggleTableTallCentrepiece);
  const toggleTableStepFree = useSeatingStore((s) => s.toggleTableStepFree);
  const addKeepApartPair = useSeatingStore((s) => s.addKeepApartPair);
  const removeKeepApartPair = useSeatingStore((s) => s.removeKeepApartPair);
  const importGuestsJson = useSeatingStore((s) => s.importGuestsJson);
  const setScreen = useSeatingStore((s) => s.setScreen);

  const svgRef = useRef<SVGSVGElement>(null);
  const [dragging, setDragging] = useState<DragItem | null>(null);
  const [activeTab, setActiveTab] = useState<'why' | 'constraints' | 'import'>('why');
  const [newKaA, setNewKaA] = useState(households[0]?.id ?? '');
  const [newKaB, setNewKaB] = useState(households[2]?.id ?? '');
  const [newKaReason, setNewKaReason] = useState('Keep apart across the aisle');

  const pad = 2.6;
  const vbX = -venue.hallDims.width / 2 - pad;
  const vbY = -venue.hallDims.length / 2 - pad;
  const vbW = venue.hallDims.width + pad * 2;
  const vbH = venue.hallDims.length + pad * 2;

  const clientToWorld = (clientX: number, clientY: number) => {
    const svg = svgRef.current;
    if (!svg) return { x: 0, z: 0 };
    const rect = svg.getBoundingClientRect();
    const nx = (clientX - rect.left) / rect.width;
    const ny = (clientY - rect.top) / rect.height;
    return { x: vbX + nx * vbW, z: vbY + ny * vbH };
  };

  // Warmth & draught heatmap cells
  const heatCells = useMemo(() => {
    const step = 2.6;
    const cells: { x: number; z: number; warmth: number; draught: number }[] = [];
    for (let z = -venue.hallDims.length / 2 + 1; z <= venue.hallDims.length / 2 - 1; z += step) {
      for (let x = -venue.hallDims.width / 2 + 1; x <= venue.hallDims.width / 2 - 1; x += step) {
        const c = sampleComfortAt(venue, x, z);
        cells.push({ x, z, warmth: c.warmth, draught: c.draught });
      }
    }
    return cells;
  }, [venue]);

  const guestById = useMemo(() => new Map(guests.map((g) => [g.id, g])), [guests]);
  const hhById = useMemo(() => new Map(households.map((h) => [h.id, h])), [households]);

  const selectedTable = venue.tables.find((t) => t.id === selectedTableId) ?? venue.tables[0];
  const selectedTableSeats = seats.filter((s) => s.tableId === selectedTable.id);
  const selectedSeat = seats.find((s) => s.id === selectedSeatId) ?? selectedTableSeats[0];
  const selectedSeatView = selectedSeat ? seatViews[selectedSeat.id] : undefined;
  const selectedGuest = selectedSeat?.guestId ? guestById.get(selectedSeat.guestId) : undefined;
  const selectedReason =
    selectedGuest && solveResult ? solveResult.reasons[selectedGuest.id] : undefined;
  const selComfort = tableComfort[selectedTable.id];

  // Lines connecting keep-apart household tables
  const keepApartLines = useMemo(() => {
    if (!solveResult) return [];
    const lines: { id: string; ax: number; az: number; bx: number; bz: number; distM: number; ok: boolean }[] = [];
    const findHhTable = (hhId: string) => {
      const hh = hhById.get(hhId);
      if (!hh) return null;
      const sid = solveResult.assignments[hh.memberIds[0]];
      const seat = seats.find((s) => s.id === sid);
      return seat ? venue.tables.find((t) => t.id === seat.tableId) ?? null : null;
    };
    for (const pair of keepApartPairs) {
      const ta = findHhTable(pair.householdA);
      const tb = findHhTable(pair.householdB);
      if (ta && tb) {
        const d = Math.hypot(ta.x - tb.x, ta.z - tb.z);
        lines.push({ id: pair.id, ax: ta.x, az: ta.z, bx: tb.x, bz: tb.z, distM: d, ok: d >= 8.0 });
      }
    }
    return lines;
  }, [keepApartPairs, solveResult, hhById, seats, venue.tables]);

  const handleImportCsv = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result || '');
      const lines = text.split(/\r?\n/).filter(Boolean).slice(1);
      const imported: Guest[] = lines.map((line, i) => {
        const [name, family, isElder, wheelchair] = line.split(',').map((p) => p.trim());
        return {
          id: `G-IMP-${Date.now().toString(36)}-${i}`,
          name: name || `Guest ${i + 1}`,
          householdId: `HH-IMP-${Math.floor(i / 2)}`,
          family: family === 'groom' ? 'groom' : family === 'mutual' ? 'mutual' : 'bride',
          role: isElder === 'true' ? 'elder' : 'guest',
          isElder: isElder === 'true',
          isVip: false,
          needsWheelchair: wheelchair === 'true',
          prefersWarm: isElder === 'true',
        };
      });
      if (imported.length > 0) importGuestsJson(imported);
    };
    reader.readAsText(file);
  };

  return (
    <div className="mx-auto max-w-7xl space-y-5 px-4 py-6 sm:px-6">
      <div className="flex flex-col justify-between gap-4 border-b border-[var(--g-border)] pb-4 md:flex-row md:items-end">
        <div>
          <div className="mb-1.5 inline-flex items-center gap-2 rounded-full border border-[var(--g-border)] bg-white/5 px-3 py-1 text-xs font-medium text-[var(--g-accent)]">
            Steps 3–4 · Interactive Hall Plan & Comfort Field
          </div>
          <h1 className="font-display text-3xl font-semibold sm:text-4xl">Plan view</h1>
          <p className="mt-1 text-sm text-[var(--g-muted)]">
            Drag glowing heaters, draught doors, or tables directly on the floorplan — warmth, draught, and sight-line scores recalculate live.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setShowWarmthLayer(!showWarmthLayer)}
            className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-medium transition ${
              showWarmthLayer ? 'bg-amber-500/25 text-amber-200 border border-amber-400/50' : 'btn-ghost'
            }`}
          >
            <Flame className="h-3.5 w-3.5" /> Warmth
          </button>
          <button
            onClick={() => setShowDraughtLayer(!showDraughtLayer)}
            className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-medium transition ${
              showDraughtLayer ? 'bg-sky-500/25 text-sky-200 border border-sky-400/50' : 'btn-ghost'
            }`}
          >
            <Wind className="h-3.5 w-3.5" /> Draught
          </button>
          <button
            onClick={() => addHeater(0, 1.5)}
            className="btn-ghost inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs"
          >
            <Plus className="h-3.5 w-3.5" /> Add Heater
          </button>
          <button
            onClick={() => setScreen('solve')}
            className="btn-accent inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold"
          >
            Run Solver <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-12">
        {/* Interactive Floorplan SVG */}
        <div className="lg:col-span-8">
          <div className="glass-panel relative overflow-hidden rounded-2xl p-3">
            <svg
              ref={svgRef}
              viewBox={`${vbX} ${vbY} ${vbW} ${vbH}`}
              className="h-[520px] w-full select-none rounded-xl"
              style={{ background: '#180E10', touchAction: 'none' }}
              onPointerMove={(e) => {
                if (!dragging) return;
                const pt = clientToWorld(e.clientX, e.clientY);
                if (dragging.kind === 'heater') moveHeater(dragging.id, pt.x, pt.z);
                if (dragging.kind === 'table') moveTable(dragging.id, pt.x, pt.z);
                if (dragging.kind === 'door') moveDoorWindow(dragging.id, pt.x, pt.z);
              }}
              onPointerUp={() => setDragging(null)}
              onPointerLeave={() => setDragging(null)}
            >
              {/* Hall perimeter */}
              <rect
                x={-venue.hallDims.width / 2}
                y={-venue.hallDims.length / 2}
                width={venue.hallDims.width}
                height={venue.hallDims.length}
                rx={0.6}
                fill={theme.tokens.wall}
                stroke={theme.tokens.accent}
                strokeOpacity={0.35}
                strokeWidth={0.18}
              />

              {/* Warmth heatmap */}
              {showWarmthLayer &&
                heatCells.map((c, i) => (
                  <rect
                    key={`w-${i}`}
                    x={c.x - 1.35}
                    y={c.z - 1.35}
                    width={2.7}
                    height={2.7}
                    fill={warmthToColor(c.warmth)}
                    opacity={0.28}
                  />
                ))}

              {/* Draught overlay */}
              {showDraughtLayer &&
                heatCells.map((c, i) =>
                  c.draught > 0.25 ? (
                    <rect
                      key={`d-${i}`}
                      x={c.x - 1.3}
                      y={c.z - 1.3}
                      width={2.6}
                      height={2.6}
                      fill={draughtToColor(c.draught)}
                      opacity={0.45}
                    />
                  ) : null
                )}

              {/* Aisle carpet */}
              <rect
                x={-venue.aisleWidth / 2}
                y={venue.stage.z + venue.stage.depth / 2}
                width={venue.aisleWidth}
                height={venue.hallDims.length / 2 - (venue.stage.z + venue.stage.depth / 2) - 0.5}
                fill={theme.tokens.carpet}
                opacity={0.72}
              />

              {/* Stage */}
              <rect
                x={venue.stage.x - venue.stage.width / 2}
                y={venue.stage.z - venue.stage.depth / 2}
                width={venue.stage.width}
                height={venue.stage.depth}
                rx={0.35}
                fill={theme.tokens.primary}
                stroke={theme.tokens.accent}
                strokeWidth={0.16}
              />
              <text
                x={venue.stage.x}
                y={venue.stage.z + 0.35}
                textAnchor="middle"
                fill={theme.tokens.text}
                fontSize={1.05}
                fontWeight="600"
              >
                {venue.stageType.toUpperCase()} STAGE
              </text>

              {/* Keep-apart separation lines */}
              {keepApartLines.map((l) => (
                <g key={l.id}>
                  <line
                    x1={l.ax}
                    y1={l.az}
                    x2={l.bx}
                    y2={l.bz}
                    stroke={l.ok ? '#34D399' : '#F87171'}
                    strokeWidth={0.14}
                    strokeDasharray="0.45 0.35"
                    opacity={0.78}
                  />
                  <text
                    x={(l.ax + l.bx) / 2}
                    y={(l.az + l.bz) / 2 - 0.3}
                    textAnchor="middle"
                    fill={l.ok ? '#6EE7B7' : '#FCA5A5'}
                    fontSize={0.72}
                    fontWeight={600}
                  >
                    {l.distM.toFixed(1)}m apart
                  </text>
                </g>
              ))}

              {/* Pillars & Speaker Stacks */}
              {venue.pillars.map((p) => (
                <circle
                  key={p.id}
                  cx={p.x}
                  cy={p.z}
                  r={p.radius + 0.14}
                  fill="#B99878"
                  stroke="#1C1917"
                  strokeWidth={0.12}
                />
              ))}
              {venue.speakers.map((sp) => (
                <rect
                  key={sp.id}
                  x={sp.x - sp.radius}
                  y={sp.z - sp.radius * 0.8}
                  width={sp.radius * 2}
                  height={sp.radius * 1.6}
                  rx={0.1}
                  fill="#18181B"
                  stroke="#F87171"
                  strokeWidth={0.1}
                />
              ))}

              {/* Doors & Windows (draggable) */}
              {venue.doorsWindows.map((dw) => (
                <g
                  key={dw.id}
                  transform={`translate(${dw.x}, ${dw.z})`}
                  style={{ cursor: 'grab' }}
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    setDragging({ kind: 'door', id: dw.id });
                  }}
                >
                  <rect
                    x={-0.85}
                    y={-0.42}
                    width={1.7}
                    height={0.84}
                    rx={0.2}
                    fill={dw.kind === 'door' ? '#0EA5E9' : '#38BDF8'}
                    stroke="#FFFFFF"
                    strokeWidth={0.08}
                  />
                  <text y={0.25} textAnchor="middle" fontSize={0.62} fill="#082F49" fontWeight={700}>
                    {dw.kind === 'door' ? 'DOOR' : 'WIN'}
                  </text>
                </g>
              ))}

              {/* Tables (draggable + selectable) */}
              {venue.tables.map((t) => {
                const isSel = t.id === selectedTable.id;
                const tc = tableComfort[t.id];
                const sight = tc?.avgSightline ?? 0.8;
                const fill =
                  sight >= 0.8 ? theme.tokens.cloth : sight >= 0.62 ? '#E8C589' : '#D98C8C';

                return (
                  <g
                    key={t.id}
                    transform={`translate(${t.x}, ${t.z})`}
                    style={{ cursor: 'pointer' }}
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      setSelectedTable(t.id);
                      setDragging({ kind: 'table', id: t.id });
                    }}
                  >
                    {t.shape === 'round' ? (
                      <circle
                        r={t.radius + 0.12}
                        fill={fill}
                        stroke={isSel ? '#F6A821' : t.stepFree ? '#1A100C' : '#F87171'}
                        strokeWidth={isSel ? 0.28 : 0.1}
                      />
                    ) : (
                      <rect
                        x={-(t.length ?? 3.4) / 2}
                        y={-t.radius}
                        width={t.length ?? 3.4}
                        height={t.radius * 2}
                        rx={0.28}
                        fill={fill}
                        stroke={isSel ? '#F6A821' : '#1A100C'}
                        strokeWidth={isSel ? 0.28 : 0.1}
                      />
                    )}
                    {t.tallCentrepiece && (
                      <circle r={0.28} fill={theme.tokens.primary} stroke="#FFF" strokeWidth={0.05} />
                    )}
                    <text
                      y={0.25}
                      textAnchor="middle"
                      fontSize={0.78}
                      fontWeight={700}
                      fill="#1B1210"
                    >
                      {t.number}
                    </text>
                  </g>
                );
              })}

              {/* Heaters (draggable!) */}
              {venue.heaters.map((h) => (
                <g
                  key={h.id}
                  transform={`translate(${h.x}, ${h.z})`}
                  style={{ cursor: 'grab' }}
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    setDragging({ kind: 'heater', id: h.id });
                  }}
                >
                  <circle r={1.05} fill="rgba(255,140,40,0.22)" stroke="#F6A821" strokeWidth={0.08} strokeDasharray="0.25 0.2" />
                  <circle r={0.56} fill="#FF7A1A" stroke="#FFF4D6" strokeWidth={0.1} />
                  <text y={0.22} textAnchor="middle" fontSize={0.65} fontWeight={800} fill="#1A0C00">
                    H
                  </text>
                </g>
              ))}
            </svg>

            {/* Legend */}
            <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 px-1 text-[11px] text-[var(--g-muted)]">
              <div className="flex flex-wrap items-center gap-3">
                <span className="inline-flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#FF7A1A]" /> Heater (drag)
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded-sm bg-sky-400" /> Door / Window (drag)
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#B99878]" /> Pillar
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded-sm bg-zinc-900 ring-1 ring-red-400" /> Speaker
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded-full border border-emerald-400" /> Keep-apart OK
                </span>
              </div>
              <span>{venue.heaters.length} heaters active</span>
            </div>
          </div>
        </div>

        {/* Right Inspector Panel: Why They Sit Here / Constraints / Import */}
        <div className="flex flex-col gap-4 lg:col-span-4">
          <div className="glass-panel flex gap-1 rounded-xl p-1 text-xs">
            {[
              { id: 'why', label: 'Why here' },
              { id: 'constraints', label: `Keep-apart (${keepApartPairs.length})` },
              { id: 'import', label: 'Import' },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as typeof activeTab)}
                className={`flex-1 rounded-lg py-2 font-medium transition ${
                  activeTab === tab.id ? 'bg-[var(--g-accent)] text-[#1a100c]' : 'hover:bg-white/5'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {activeTab === 'why' && (
            <div className="glass-panel flex-1 space-y-4 rounded-2xl p-4">
              <div className="flex items-start justify-between">
                <div>
                  <h2 className="font-display text-2xl font-semibold">{selectedTable.label}</h2>
                  <p className="text-xs text-[var(--g-muted)]">
                    {selComfort?.tempC ?? venue.ambientTempC}°C estimated ·{' '}
                    {Math.round((selComfort?.avgSightline ?? 0.8) * 100)}% avg sight line
                  </p>
                </div>
                <button
                  onClick={() => setScreen('seats')}
                  className="btn-accent inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs"
                >
                  <Eye className="h-3.5 w-3.5" /> 3D view
                </button>
              </div>

              {/* Layout Toggles for selected table */}
              <div className="grid grid-cols-2 gap-2 text-xs">
                <button
                  onClick={() => toggleTableTallCentrepiece(selectedTable.id)}
                  className={`rounded-xl border px-3 py-2 text-left transition ${
                    selectedTable.tallCentrepiece
                      ? 'border-amber-400/60 bg-amber-500/15 text-amber-100'
                      : 'border-white/10 bg-white/5'
                  }`}
                >
                  <div className="font-medium">Centrepiece</div>
                  <div className="text-[11px] opacity-80">
                    {selectedTable.tallCentrepiece ? 'Tall (blocks view)' : 'Low floral'}
                  </div>
                </button>
                <button
                  onClick={() => toggleTableStepFree(selectedTable.id)}
                  className={`rounded-xl border px-3 py-2 text-left transition ${
                    selectedTable.stepFree
                      ? 'border-emerald-400/50 bg-emerald-500/10 text-emerald-100'
                      : 'border-red-400/50 bg-red-500/15 text-red-100'
                  }`}
                >
                  <div className="font-medium">Access</div>
                  <div className="text-[11px] opacity-80">
                    {selectedTable.stepFree ? 'Step-free ✓' : 'Has step'}
                  </div>
                </button>
              </div>

              {/* Seat Picker within table */}
              <div>
                <div className="mb-1.5 text-[11px] uppercase tracking-wider text-[var(--g-muted)]">
                  Seats at {selectedTable.label}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {selectedTableSeats.map((s) => (
                    <button
                      key={s.id}
                      onClick={() => setSelectedSeat(s.id)}
                      className={`h-8 w-8 rounded-lg text-xs font-semibold transition ${
                        selectedSeat?.id === s.id
                          ? 'bg-[var(--g-accent)] text-[#1a100c]'
                          : 'bg-white/10 hover:bg-white/20'
                      }`}
                    >
                      {s.index}
                    </button>
                  ))}
                </div>
              </div>

              {/* "Why they sit here" card */}
              <div className="rounded-xl border border-[var(--g-border)] bg-black/25 p-3.5 text-sm">
                <div className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-[var(--g-accent)]">
                  Why they sit here
                </div>
                {selectedGuest ? (
                  <>
                    <div className="font-semibold">{selectedGuest.name}</div>
                    <div className="text-xs text-[var(--g-muted)]">
                      {hhById.get(selectedGuest.householdId)?.name} · {selectedGuest.family} side
                      {selectedGuest.dietary ? ` · ${selectedGuest.dietary}` : ''}
                    </div>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {(selectedReason?.tags ?? []).map((tag) => (
                        <span
                          key={tag}
                          className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-medium"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                    <p className="mt-2 text-xs leading-relaxed text-[var(--g-muted)]">
                      {selectedReason?.explanation ?? selectedSeatView?.summary}
                    </p>
                  </>
                ) : (
                  <p className="text-xs text-[var(--g-muted)]">
                    Open seat ready for late RSVP or booking. {selectedSeatView?.summary}.
                  </p>
                )}
              </div>

              {/* Heater Quick Remove */}
              {venue.heaters.length > 0 && (
                <div>
                  <div className="mb-1.5 text-[11px] uppercase tracking-wider text-[var(--g-muted)]">
                    Active Heaters
                  </div>
                  <div className="max-h-28 space-y-1 overflow-y-auto pr-1 text-xs">
                    {venue.heaters.map((h) => (
                      <div key={h.id} className="flex items-center justify-between rounded-lg bg-white/5 px-2.5 py-1.5">
                        <span>{h.label}</span>
                        <button
                          onClick={() => removeHeater(h.id)}
                          className="text-white/50 hover:text-red-300"
                          title="Remove heater"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === 'constraints' && (
            <div className="glass-panel flex-1 space-y-4 rounded-2xl p-4 text-xs">
              <div className="flex items-center gap-2 font-semibold text-[var(--g-accent)]">
                <ShieldAlert className="h-4 w-4" />
                Keep-Apart Rival Pairs
              </div>
              <div className="space-y-2">
                {keepApartPairs.map((pair) => (
                  <div key={pair.id} className="rounded-xl bg-white/5 p-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="font-medium">
                        {hhById.get(pair.householdA)?.name} ↔ {hhById.get(pair.householdB)?.name}
                      </div>
                      <button
                        onClick={() => removeKeepApartPair(pair.id)}
                        className="text-white/40 hover:text-red-300"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <p className="mt-1 text-[11px] text-[var(--g-muted)]">{pair.reason}</p>
                  </div>
                ))}
              </div>

              <div className="space-y-2 border-t border-[var(--g-border)] pt-3">
                <div className="font-medium">Add New Keep-Apart Rule</div>
                <select
                  value={newKaA}
                  onChange={(e) => setNewKaA(e.target.value)}
                  className="w-full rounded-lg border border-white/15 bg-black/40 px-2.5 py-2 text-xs"
                >
                  {households.slice(0, 25).map((h) => (
                    <option key={h.id} value={h.id}>
                      {h.name}
                    </option>
                  ))}
                </select>
                <select
                  value={newKaB}
                  onChange={(e) => setNewKaB(e.target.value)}
                  className="w-full rounded-lg border border-white/15 bg-black/40 px-2.5 py-2 text-xs"
                >
                  {households.slice(0, 25).map((h) => (
                    <option key={h.id} value={h.id}>
                      {h.name}
                    </option>
                  ))}
                </select>
                <input
                  value={newKaReason}
                  onChange={(e) => setNewKaReason(e.target.value)}
                  placeholder="Reason…"
                  className="w-full rounded-lg border border-white/15 bg-black/40 px-2.5 py-2 text-xs"
                />
                <button
                  onClick={() => addKeepApartPair(newKaA, newKaB, newKaReason)}
                  className="btn-accent w-full rounded-xl py-2 text-xs font-semibold"
                >
                  Add Constraint
                </button>
              </div>
            </div>
          )}

          {activeTab === 'import' && (
            <div className="glass-panel flex-1 space-y-4 rounded-2xl p-4 text-xs">
              <div className="flex items-center gap-2 font-semibold text-[var(--g-accent)]">
                <Users className="h-4 w-4" />
                Guest List ({guests.length} loaded)
              </div>
              <p className="leading-relaxed text-[var(--g-muted)]">
                Upload a CSV with columns: <code className="font-mono text-[var(--g-text)]">name,family,isElder,wheelchair</code>.
                Imported guests are grouped into households automatically.
              </p>
              <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--g-accent)]/50 bg-white/5 p-6 text-center transition hover:bg-white/10">
                <Upload className="mb-2 h-6 w-6 text-[var(--g-accent)]" />
                <span className="font-medium">Choose guest CSV file</span>
                <span className="mt-1 text-[11px] text-[var(--g-muted)]">or keep the 400-guest seed</span>
                <input type="file" accept=".csv" onChange={handleImportCsv} className="hidden" />
              </label>

              <div className="grid grid-cols-2 gap-2">
                <div className="rounded-xl bg-white/5 p-3">
                  <div className="text-lg font-semibold">{households.length}</div>
                  <div className="text-[11px] text-[var(--g-muted)]">Households</div>
                </div>
                <div className="rounded-xl bg-white/5 p-3">
                  <div className="text-lg font-semibold">
                    {guests.filter((g) => g.isElder).length}
                  </div>
                  <div className="text-[11px] text-[var(--g-muted)]">Elders</div>
                </div>
                <div className="rounded-xl bg-white/5 p-3">
                  <div className="text-lg font-semibold">
                    {guests.filter((g) => g.needsWheelchair).length}
                  </div>
                  <div className="text-[11px] text-[var(--g-muted)]">Wheelchair needs</div>
                </div>
                <div className="rounded-xl bg-white/5 p-3">
                  <div className="text-lg font-semibold">{keepApartPairs.length}</div>
                  <div className="text-[11px] text-[var(--g-muted)]">Keep-apart pairs</div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
