import React, { useState } from 'react';
import { useParams } from 'react-router-dom';
import { Plus, Trash2 } from 'lucide-react';
import { AppShell } from '../layouts/AppShell';
import { WeddingHall3D, ZONE_COLORS } from '../components/three/WeddingHall3D';
import { usePlatformStore, type PlatformTable, type TableZone } from '../store/usePlatformStore';

export const VenueDesignerPage: React.FC = () => {
  const { id } = useParams();
  const weddings = usePlatformStore((s) => s.weddings);
  const wedding = weddings.find((w) => w.weddingId === id) ?? weddings[0];
  const updateTable = usePlatformStore((s) => s.updateTable);
  const addTable = usePlatformStore((s) => s.addTable);
  const removeTable = usePlatformStore((s) => s.removeTable);

  const [mode, setMode] = useState<'2d' | '3d'>('2d');
  const [selectedId, setSelectedId] = useState<string>(wedding.tables[0]?.tableId ?? '');
  const selected = wedding.tables.find((t) => t.tableId === selectedId) ?? wedding.tables[0];

  return (
    <AppShell
      title="Venue Designer"
      subtitle={`${wedding.venueName} · Mandap, Reception Stage, Haldi Stage, Aisle & ${wedding.tables.length} Tables (${wedding.capacity} seats)`}
      actions={
        <>
          <div className="glass-item inline-flex rounded-full p-1 text-xs">
            <button onClick={() => setMode('2d')} className={`rounded-full px-3.5 py-1.5 font-semibold ${mode === '2d' ? 'bg-[#783CEB] text-white' : ''}`}>2D Editor</button>
            <button onClick={() => setMode('3d')} className={`rounded-full px-3.5 py-1.5 font-semibold ${mode === '3d' ? 'bg-[#783CEB] text-white' : ''}`}>3D Preview</button>
          </div>
          <button onClick={() => addTable(wedding.weddingId, 'family')} className="btn-purple inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs">
            <Plus className="h-3.5 w-3.5" /> Add Table
          </button>
        </>
      }
    >
      <div className="grid gap-5 lg:grid-cols-12">
        <div className="glass-card h-[540px] overflow-hidden rounded-[28px] p-3 lg:col-span-8">
          {mode === '3d' ? (
            <WeddingHall3D
              wedding={wedding}
              selectedTableId={selected?.tableId}
              onSelectTable={(t: PlatformTable) => setSelectedId(t.tableId)}
              showLabels
            />
          ) : (
            <svg viewBox="-19 -17 38 38" className="h-full w-full rounded-[20px] bg-[#FAF2E9]">
              {/* Red Carpet Aisle */}
              <rect x={-1.4} y={-10} width={2.8} height={27} fill="#DC2626" opacity={0.85} />
              {/* Stages */}
              {wedding.stages.map((st) => (
                <g key={st.id}>
                  <rect
                    x={st.x - st.width / 2}
                    y={st.z - st.depth / 2}
                    width={st.width}
                    height={st.depth}
                    rx={0.5}
                    fill={st.kind === 'haldi' ? '#FBBF24' : st.kind === 'reception' ? '#9333EA' : st.kind === 'entrance' ? '#D9B66F' : st.kind === 'exit' ? '#94A3B8' : '#FFF8F0'}
                    stroke="#783CEB"
                    strokeWidth={0.14}
                  />
                  <text x={st.x} y={st.z + 0.3} textAnchor="middle" fontSize={0.9} fontWeight={700} fill={st.kind === 'reception' ? '#FFF' : '#21152E'}>
                    {st.name}
                  </text>
                </g>
              ))}
              {/* Tables */}
              {wedding.tables.map((t) => {
                const zc = ZONE_COLORS[t.zone];
                const active = selected?.tableId === t.tableId;
                return (
                  <g
                    key={t.tableId}
                    transform={`translate(${t.x}, ${t.z})`}
                    style={{ cursor: 'pointer' }}
                    onClick={() => setSelectedId(t.tableId)}
                  >
                    <circle
                      r={1.32}
                      fill={zc.cloth}
                      stroke={active ? '#21152E' : '#FFFFFF'}
                      strokeWidth={active ? 0.28 : 0.14}
                    />
                    <text y={0.32} textAnchor="middle" fontSize={0.85} fontWeight={700} fill="#FFFFFF">
                      {t.number}
                    </text>
                  </g>
                );
              })}
            </svg>
          )}
        </div>

        {/* Table Inspector */}
        <div className="glass-card space-y-4 rounded-[28px] p-5 lg:col-span-4">
          {selected ? (
            <>
              <div className="flex items-start justify-between">
                <div>
                  <h2 className="text-xl font-bold text-[#21152E]">{selected.label}</h2>
                  <p className="text-xs text-[#6B5B78]">{selected.tableId} · {selected.capacity} seats</p>
                </div>
                <button
                  onClick={() => removeTable(wedding.weddingId, selected.tableId)}
                  className="rounded-xl p-2 text-red-500 hover:bg-red-50"
                  title="Remove table"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
              <div className="space-y-3 text-xs">
                <div>
                  <label className="mb-1 block font-semibold">Seating Zone</label>
                  <select
                    value={selected.zone}
                    onChange={(e) =>
                      updateTable(wedding.weddingId, selected.tableId, {
                        zone: e.target.value as TableZone,
                        isWarm: e.target.value === 'grandparents' || e.target.value === 'vip',
                        stepFree: e.target.value === 'wheelchair' || e.target.value === 'grandparents',
                      })
                    }
                    className="w-full rounded-xl border border-purple-200 bg-white px-3 py-2"
                  >
                    <option value="family">Family Tables (Blue)</option>
                    <option value="grandparents">Grandparents Warm Zone (Green)</option>
                    <option value="wheelchair">Wheelchair Accessible (Amber)</option>
                    <option value="restricted">Separated Uncles (Purple)</option>
                    <option value="vip">VIP Near Stage (Gold)</option>
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block font-semibold">Position X ({selected.x.toFixed(1)}m)</label>
                    <input
                      type="range"
                      min={-15}
                      max={15}
                      step={0.5}
                      value={selected.x}
                      onChange={(e) => updateTable(wedding.weddingId, selected.tableId, { x: Number(e.target.value) })}
                      className="w-full accent-[#783CEB]"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-semibold">Position Z ({selected.z.toFixed(1)}m)</label>
                    <input
                      type="range"
                      min={-9}
                      max={16}
                      step={0.5}
                      value={selected.z}
                      onChange={(e) => updateTable(wedding.weddingId, selected.tableId, { z: Number(e.target.value) })}
                      className="w-full accent-[#783CEB]"
                    />
                  </div>
                </div>
                <div>
                  <label className="mb-1 block font-semibold">Capacity ({selected.capacity} seats)</label>
                  <input
                    type="range"
                    min={6}
                    max={14}
                    step={1}
                    value={selected.capacity}
                    onChange={(e) => updateTable(wedding.weddingId, selected.tableId, { capacity: Number(e.target.value) })}
                    className="w-full accent-[#783CEB]"
                  />
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => updateTable(wedding.weddingId, selected.tableId, { isWarm: !selected.isWarm })}
                    className={`flex-1 rounded-xl border py-2 font-semibold ${selected.isWarm ? 'border-[#31A66B] bg-emerald-50 text-emerald-800' : 'border-purple-100 bg-white'}`}
                  >
                    {selected.isWarm ? 'Warm Zone ✓' : 'Normal Temp'}
                  </button>
                  <button
                    onClick={() => updateTable(wedding.weddingId, selected.tableId, { stepFree: !selected.stepFree })}
                    className={`flex-1 rounded-xl border py-2 font-semibold ${selected.stepFree ? 'border-amber-400 bg-amber-50 text-amber-800' : 'border-purple-100 bg-white'}`}
                  >
                    {selected.stepFree ? 'Step-Free ✓' : 'Has Step'}
                  </button>
                </div>
              </div>
            </>
          ) : (
            <p className="text-sm text-[#6B5B78]">Select a table to edit position, zone, or capacity.</p>
          )}
        </div>
      </div>
    </AppShell>
  );
};
