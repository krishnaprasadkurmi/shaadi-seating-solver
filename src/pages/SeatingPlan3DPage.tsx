import React, { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Check, Download, Eye, EyeOff, Share2, Tag } from 'lucide-react';
import { AppShell } from '../layouts/AppShell';
import { WeddingHall3D, ZONE_COLORS } from '../components/three/WeddingHall3D';
import { usePlatformStore, type PlatformTable } from '../store/usePlatformStore';

export const SeatingPlan3DPage: React.FC = () => {
  const { id } = useParams();
  const weddings = usePlatformStore((s) => s.weddings);
  const wedding = weddings.find((w) => w.weddingId === id) ?? weddings[0];
  const showToast = usePlatformStore((s) => s.showToast);

  const [viewMode, setViewMode] = useState<'3d' | '2d'>('3d');
  const [showLabels, setShowLabels] = useState(true);
  const [showGuests, setShowGuests] = useState(true);
  const [selectedTableId, setSelectedTableId] = useState<string>(wedding.tables[0]?.tableId ?? 'T1');

  const selectedTable = wedding.tables.find((t) => t.tableId === selectedTableId) ?? wedding.tables[0];
  const tableGuests = useMemo(
    () =>
      wedding.guests
        .filter((g) => g.tableId === selectedTable?.tableId && g.rsvpStatus === 'Confirmed')
        .sort((a, b) => (a.seatNumber ?? 0) - (b.seatNumber ?? 0)),
    [wedding.guests, selectedTable]
  );

  const seatedTotal = wedding.guests.filter((g) => g.tableId && g.rsvpStatus === 'Confirmed').length;
  const confirmedTotal = wedding.guests.filter((g) => g.rsvpStatus === 'Confirmed').length;

  return (
    <AppShell
      title="Interactive 3D Seating Plan"
      subtitle={`${wedding.venueName} · Live database assignments (${seatedTotal} / ${confirmedTotal} guests seated)`}
      actions={
        <>
          <div className="glass-item inline-flex rounded-full p-1 text-xs">
            <button onClick={() => setViewMode('3d')} className={`rounded-full px-3.5 py-1.5 font-semibold ${viewMode === '3d' ? 'bg-[#783CEB] text-white' : ''}`}>3D View</button>
            <button onClick={() => setViewMode('2d')} className={`rounded-full px-3.5 py-1.5 font-semibold ${viewMode === '2d' ? 'bg-[#783CEB] text-white' : ''}`}>2D View</button>
          </div>
          <button onClick={() => setShowLabels(!showLabels)} className="btn-cream inline-flex items-center gap-1 rounded-full px-3 py-2 text-xs">
            <Tag className="h-3.5 w-3.5" /> {showLabels ? 'Hide Labels' : 'Show Labels'}
          </button>
          <button onClick={() => setShowGuests(!showGuests)} className="btn-cream inline-flex items-center gap-1 rounded-full px-3 py-2 text-xs">
            {showGuests ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
            {showGuests ? 'Hide Guests' : 'Show Guests'}
          </button>
          <Link to={`/weddings/${wedding.weddingId}/report`} className="btn-cream inline-flex items-center gap-1 rounded-full px-3.5 py-2 text-xs">
            <Download className="h-3.5 w-3.5" /> Report
          </Link>
          <button
            onClick={() => {
              navigator.clipboard?.writeText(window.location.href).catch(() => {});
              showToast('3D seating plan share link copied!', 'success');
            }}
            className="btn-purple inline-flex items-center gap-1 rounded-full px-4 py-2 text-xs"
          >
            <Share2 className="h-3.5 w-3.5" /> Share
          </button>
        </>
      }
    >
      <div className="grid gap-5 lg:grid-cols-12">
        {/* Main Interactive 3D / 2D Hall */}
        <div className="glass-card relative h-[600px] overflow-hidden rounded-[28px] p-3 lg:col-span-8">
          {viewMode === '3d' ? (
            <WeddingHall3D
              wedding={wedding}
              selectedTableId={selectedTable?.tableId}
              onSelectTable={(t: PlatformTable) => setSelectedTableId(t.tableId)}
              showLabels={showLabels}
              showGuests={showGuests}
            />
          ) : (
            <svg viewBox="-19 -17 38 38" className="h-full w-full rounded-[20px] bg-[#FAF2E9]">
              <rect x={-1.4} y={-10} width={2.8} height={27} fill="#DC2626" opacity={0.85} />
              {wedding.stages.map((st) => (
                <g key={st.id}>
                  <rect
                    x={st.x - st.width / 2}
                    y={st.z - st.depth / 2}
                    width={st.width}
                    height={st.depth}
                    rx={0.5}
                    fill={st.kind === 'haldi' ? '#FBBF24' : st.kind === 'reception' ? '#9333EA' : '#FFF8F0'}
                    stroke="#783CEB"
                    strokeWidth={0.14}
                  />
                  <text x={st.x} y={st.z + 0.3} textAnchor="middle" fontSize={0.9} fontWeight={700} fill={st.kind === 'reception' ? '#FFF' : '#21152E'}>
                    {st.name}
                  </text>
                </g>
              ))}
              {wedding.tables.map((t) => {
                const zc = ZONE_COLORS[t.zone];
                const occ = wedding.guests.filter((g) => g.tableId === t.tableId).length;
                const active = selectedTable?.tableId === t.tableId;
                return (
                  <g key={t.tableId} transform={`translate(${t.x}, ${t.z})`} style={{ cursor: 'pointer' }} onClick={() => setSelectedTableId(t.tableId)}>
                    <circle r={1.32} fill={zc.cloth} stroke={active ? '#21152E' : '#FFF'} strokeWidth={active ? 0.28 : 0.14} />
                    <text y={0.12} textAnchor="middle" fontSize={0.7} fontWeight={700} fill="#FFF">{t.number}</text>
                    <text y={0.78} textAnchor="middle" fontSize={0.44} fill="#FFF">{occ}/{t.capacity}</text>
                  </g>
                );
              })}
            </svg>
          )}

          {/* Legend */}
          <div className="glass-item pointer-events-none absolute left-6 top-6 space-y-1.5 rounded-2xl p-3 text-[11px] font-medium backdrop-blur-md">
            {(['family', 'grandparents', 'wheelchair', 'restricted', 'vip'] as const).map((zk) => (
              <div key={zk} className="flex items-center gap-2">
                <span className={`h-3 w-3 rounded-full ${ZONE_COLORS[zk].badge}`} />
                <span>{ZONE_COLORS[zk].label}</span>
              </div>
            ))}
          </div>

          <div className="glass-item pointer-events-none absolute bottom-6 left-6 flex items-center gap-2 rounded-2xl bg-white/95 px-4 py-2 text-xs font-semibold">
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#31A66B] text-white">
              <Check className="h-3.5 w-3.5" />
            </span>
            {seatedTotal} / {confirmedTotal} Seated · Click any table
          </div>
        </div>

        {/* Side Panel: Table Details */}
        <div className="glass-card flex flex-col rounded-[28px] p-5 lg:col-span-4">
          {selectedTable && (
            <>
              <div className="mb-3 border-b border-purple-100 pb-3">
                <div className="flex items-center justify-between">
                  <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold text-white ${ZONE_COLORS[selectedTable.zone].badge}`}>
                    {ZONE_COLORS[selectedTable.zone].label}
                  </span>
                  <span className="font-mono text-xs font-semibold text-[#783CEB]">
                    {selectedTable.tableId}
                  </span>
                </div>
                <h2 className="mt-2 text-2xl font-bold text-[#21152E]">{selectedTable.label}</h2>
                <p className="text-xs text-[#6B5B78]">
                  {tableGuests.length} occupied · {Math.max(0, selectedTable.capacity - tableGuests.length)} available ·{' '}
                  {selectedTable.isWarm ? 'Warm Zone' : 'Standard'} · {selectedTable.stepFree ? 'Step-Free' : 'Standard Access'}
                </p>
              </div>

              <div className="flex-1 space-y-2 overflow-y-auto pr-1">
                {tableGuests.length === 0 ? (
                  <p className="rounded-xl bg-white/70 p-4 text-center text-xs text-[#6B5B78]">
                    All {selectedTable.capacity} seats are currently open.
                  </p>
                ) : (
                  tableGuests.map((g) => (
                    <div key={g.guestId} className="rounded-xl bg-white/85 px-3 py-2.5 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-[#21152E]">
                          Seat {g.seatNumber}: {g.fullName}
                        </span>
                        {g.vip && (
                          <span className="rounded-full bg-[#D9B66F]/30 px-2 py-0.5 text-[9px] font-bold text-[#7A5410]">
                            VIP
                          </span>
                        )}
                      </div>
                      <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[10px] text-[#6B5B78]">
                        <span>{g.familyName}</span>
                        {g.specialRequirements.map((r) => (
                          <span key={r} className="rounded bg-[#E9D9FF] px-1.5 py-0.5 text-[#5B21B6]">
                            {r.replace('_', ' ')}
                          </span>
                        ))}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </AppShell>
  );
};
