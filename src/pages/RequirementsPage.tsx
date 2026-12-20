import React, { useState } from 'react';
import { useParams } from 'react-router-dom';
import { CheckCircle2, Plus, Trash2 } from 'lucide-react';
import { AppShell } from '../layouts/AppShell';
import { usePlatformStore, type ConstraintCategory, type PlatformConstraint } from '../store/usePlatformStore';

export const RequirementsPage: React.FC = () => {
  const { id } = useParams();
  const weddings = usePlatformStore((s) => s.weddings);
  const wedding = weddings.find((w) => w.weddingId === id) ?? weddings[0];
  const addConstraint = usePlatformStore((s) => s.addConstraint);
  const toggleConstraint = usePlatformStore((s) => s.toggleConstraint);
  const deleteConstraint = usePlatformStore((s) => s.deleteConstraint);

  const [label, setLabel] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<ConstraintCategory>('restriction');
  const [priority, setPriority] = useState<'mandatory' | 'preferred'>('mandatory');
  const [gA, setGA] = useState(wedding.guests[4]?.guestId ?? '');
  const [gB, setGB] = useState(wedding.guests[5]?.guestId ?? '');

  return (
    <AppShell
      title="Special Requirements Manager"
      subtitle="Configure mandatory & preferred rules enforced by the OR-Tools CP-SAT seating optimizer."
    >
      <div className="grid gap-5 lg:grid-cols-12">
        {/* Highlight Illustrated Cards */}
        <div className="space-y-4 lg:col-span-7">
          {wedding.constraints.map((c) => {
            const img =
              c.constraintType === 'warm_zone'
                ? '/images/grandparents.jpg'
                : c.constraintType === 'wheelchair'
                ? '/images/wheelchair-3d.jpg'
                : c.constraintType === 'keep_apart'
                ? '/images/two-uncles.jpg'
                : null;
            return (
              <div key={c.constraintId} className="glass-card flex items-center justify-between gap-4 rounded-[24px] p-4">
                <div className="flex items-start gap-3">
                  <button
                    onClick={() => toggleConstraint(wedding.weddingId, c.constraintId)}
                    className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full transition ${
                      c.active ? 'bg-[#31A66B] text-white' : 'bg-gray-200 text-gray-500'
                    }`}
                  >
                    <CheckCircle2 className="h-4 w-4" />
                  </button>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-sm font-bold text-[#21152E]">{c.label}</h3>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                          c.priority === 'mandatory'
                            ? 'bg-red-100 text-red-700'
                            : 'bg-[#E9D9FF] text-[#5B21B6]'
                        }`}
                      >
                        {c.priority}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-[#6B5B78]">{c.description}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {img && <img src={img} alt={c.label} className="hidden h-14 w-16 rounded-xl object-cover mix-blend-multiply sm:block" />}
                  <button onClick={() => deleteConstraint(wedding.weddingId, c.constraintId)} className="rounded-lg p-2 text-red-500 hover:bg-red-50">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Add New Requirement Form */}
        <div className="glass-card h-fit space-y-4 rounded-[28px] p-6 lg:col-span-5">
          <h2 className="text-lg font-bold text-[#21152E]">Add Custom Requirement</h2>
          <div className="space-y-3 text-xs">
            <div>
              <label className="mb-1 block font-semibold">Rule Title</label>
              <input value={label} onChange={(e) => setLabel(e.target.value)} placeholder="e.g. Keep Cousin A apart from Cousin B" className="w-full rounded-xl border border-purple-200 bg-white px-3 py-2" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block font-semibold">Category</label>
                <select value={category} onChange={(e) => setCategory(e.target.value as ConstraintCategory)} className="w-full rounded-xl border border-purple-200 bg-white px-3 py-2">
                  <option value="restriction">Guest Restriction</option>
                  <option value="accessibility">Accessibility</option>
                  <option value="comfort">Weather / Comfort</option>
                  <option value="family">Family Relationship</option>
                  <option value="preference">Seating Preference</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block font-semibold">Priority</label>
                <select value={priority} onChange={(e) => setPriority(e.target.value as 'mandatory' | 'preferred')} className="w-full rounded-xl border border-purple-200 bg-white px-3 py-2">
                  <option value="mandatory">Mandatory</option>
                  <option value="preferred">Preferred</option>
                </select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block font-semibold">Guest A</label>
                <select value={gA} onChange={(e) => setGA(e.target.value)} className="w-full rounded-xl border border-purple-200 bg-white px-3 py-2">
                  {wedding.guests.slice(0, 30).map((g) => (
                    <option key={g.guestId} value={g.guestId}>{g.fullName}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block font-semibold">Guest B</label>
                <select value={gB} onChange={(e) => setGB(e.target.value)} className="w-full rounded-xl border border-purple-200 bg-white px-3 py-2">
                  {wedding.guests.slice(0, 30).map((g) => (
                    <option key={g.guestId} value={g.guestId}>{g.fullName}</option>
                  ))}
                </select>
              </div>
            </div>
            <div>
              <label className="mb-1 block font-semibold">Details</label>
              <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={2} placeholder="Explain why this constraint matters…" className="w-full rounded-xl border border-purple-200 bg-white px-3 py-2" />
            </div>
            <button
              onClick={() => {
                if (!label.trim()) return;
                const cType: PlatformConstraint['constraintType'] =
                  category === 'accessibility'
                    ? 'wheelchair'
                    : category === 'comfort'
                    ? 'warm_zone'
                    : category === 'preference'
                    ? 'vip_front'
                    : 'keep_apart';
                addConstraint(wedding.weddingId, {
                  category,
                  constraintType: cType,
                  priority,
                  label: label.trim(),
                  description: description.trim() || 'Custom planner requirement',
                  guestIds: [gA, gB].filter(Boolean),
                  active: true,
                });
                setLabel('');
                setDescription('');
              }}
              className="btn-purple inline-flex w-full items-center justify-center gap-1.5 rounded-full py-2.5 text-sm"
            >
              <Plus className="h-4 w-4" /> Save Constraint
            </button>
          </div>
        </div>
      </div>
    </AppShell>
  );
};
