import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Check, CheckCircle2, Sparkles } from 'lucide-react';
import { AppShell } from '../layouts/AppShell';
import { usePlatformStore } from '../store/usePlatformStore';

export const WeddingWizardPage: React.FC = () => {
  const navigate = useNavigate();
  const createWedding = usePlatformStore((s) => s.createWedding);
  const [step, setStep] = useState(1);

  const [name, setName] = useState('Kapoor & Verma Winter Shaadi');
  const [date, setDate] = useState('2027-01-24');
  const [season, setSeason] = useState<'Winter' | 'Spring' | 'Summer' | 'Autumn'>('Winter');
  const [venueName, setVenueName] = useState('Royal Heritage Mandap Hall');
  const [guestCount, setGuestCount] = useState(400);
  const [capacity, setCapacity] = useState(400);

  const [gpWarm, setGpWarm] = useState(true);
  const [wcAccess, setWcAccess] = useState(true);
  const [unclesApart, setUnclesApart] = useState(true);
  const [familyGrouping, setFamilyGrouping] = useState(true);

  const handleFinish = () => {
    const id = createWedding({ name, date, season, venueName, guestCount, capacity });
    navigate(`/weddings/${id}/optimize`);
  };

  return (
    <AppShell
      title="Create New Wedding"
      subtitle="4-step guided wizard to configure your event, guests, special requests, and optimization."
    >
      <div className="glass-card mx-auto max-w-4xl rounded-[32px] p-6 sm:p-10">
        {/* Progress Stepper */}
        <div className="relative mb-8 flex items-center justify-between">
          <div className="absolute left-6 right-6 top-5 h-[2px] bg-[#783CEB]/20" />
          {[
            { n: 1, label: 'Event Details' },
            { n: 2, label: 'Guests & Prefs' },
            { n: 3, label: 'Special Requests' },
            { n: 4, label: 'Review & Generate' },
          ].map((s) => (
            <button
              key={s.n}
              onClick={() => setStep(s.n)}
              className="relative z-10 flex flex-col items-center gap-1.5"
            >
              <span
                className={`flex h-10 w-10 items-center justify-center rounded-full text-xs font-bold transition ${
                  step === s.n
                    ? 'bg-gradient-to-br from-[#783CEB] to-[#9B5CF6] text-white shadow-pill ring-4 ring-[#E9D9FF]'
                    : step > s.n
                    ? 'bg-[#31A66B] text-white'
                    : 'bg-[#F0EBF6] text-[#7A6B88]'
                }`}
              >
                {step > s.n ? <Check className="h-4 w-4" /> : s.n}
              </span>
              <span className="text-[11px] font-semibold text-[#21152E]">{s.label}</span>
            </button>
          ))}
        </div>

        {/* Step Bodies */}
        {step === 1 && (
          <div className="grid gap-6 md:grid-cols-12">
            <div className="grid gap-4 sm:grid-cols-2 md:col-span-7">
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold">Wedding Name</label>
                <input value={name} onChange={(e) => setName(e.target.value)} className="w-full rounded-2xl border border-purple-200 bg-white/90 px-4 py-2.5 text-sm outline-none focus:border-[#783CEB]" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">Wedding Date</label>
                <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="w-full rounded-2xl border border-purple-200 bg-white/90 px-4 py-2.5 text-sm outline-none focus:border-[#783CEB]" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">Season</label>
                <select value={season} onChange={(e) => setSeason(e.target.value as typeof season)} className="w-full rounded-2xl border border-purple-200 bg-white/90 px-4 py-2.5 text-sm outline-none focus:border-[#783CEB]">
                  <option>Winter</option>
                  <option>Spring</option>
                  <option>Summer</option>
                  <option>Autumn</option>
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold">Venue Name</label>
                <input value={venueName} onChange={(e) => setVenueName(e.target.value)} className="w-full rounded-2xl border border-purple-200 bg-white/90 px-4 py-2.5 text-sm outline-none focus:border-[#783CEB]" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">Total Expected Guests</label>
                <input type="number" value={guestCount} onChange={(e) => setGuestCount(Number(e.target.value))} className="w-full rounded-2xl border border-purple-200 bg-[#E9D9FF]/60 px-4 py-2.5 text-sm font-bold outline-none focus:border-[#783CEB]" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">Venue Capacity</label>
                <input type="number" value={capacity} onChange={(e) => setCapacity(Number(e.target.value))} className="w-full rounded-2xl border border-purple-200 bg-white/90 px-4 py-2.5 text-sm outline-none focus:border-[#783CEB]" />
              </div>
            </div>
            <div className="flex items-center justify-center md:col-span-5">
              <img src="/images/wedding-cake.jpg" alt="Wedding cake" className="h-60 w-60 rounded-3xl object-cover mix-blend-multiply drop-shadow-xl" />
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4">
            <div className="rounded-2xl bg-[#E9D9FF]/50 p-5 text-sm text-[#21152E]">
              <strong>Seeded Demo Ready:</strong> We&rsquo;ll initialize <strong>{guestCount}</strong> realistic guests grouped into families, including grandparents, wheelchair users, VIPs, and pending RSVPs. You can import your own CSV anytime inside <em>Guest Management</em>.
            </div>
            <div className="grid gap-3 sm:grid-cols-3 text-xs">
              <div className="glass-item rounded-2xl p-4">
                <div className="font-bold text-[#783CEB]">40 Round Tables</div>
                <p className="mt-1 text-[#6B5B78]">10 seats each ({capacity} total capacity)</p>
              </div>
              <div className="glass-item rounded-2xl p-4">
                <div className="font-bold text-[#31A66B]">Warm Winter Zone</div>
                <p className="mt-1 text-[#6B5B78]">Reserved sheltered tables for elders</p>
              </div>
              <div className="glass-item rounded-2xl p-4">
                <div className="font-bold text-amber-600">Accessible Routes</div>
                <p className="mt-1 text-[#6B5B78]">Step-free aisle clearance verified</p>
              </div>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="grid gap-4 sm:grid-cols-2">
            {[
              { label: 'Grandparents in warm zone', desc: 'Mandatory · away from entrance draught', val: gpWarm, set: setGpWarm, img: '/images/grandparents.jpg' },
              { label: 'Wheelchair-accessible spaces', desc: 'Mandatory · step-free aisle tables', val: wcAccess, set: setWcAccess, img: '/images/wheelchair-3d.jpg' },
              { label: 'Keep two uncles apart', desc: 'Mandatory · never share a table', val: unclesApart, set: setUnclesApart, img: '/images/two-uncles.jpg' },
              { label: 'Keep families together', desc: 'Preferred · maximize family cohesion', val: familyGrouping, set: setFamilyGrouping, img: '/images/wedding-cake.jpg' },
            ].map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={() => item.set(!item.val)}
                className={`glass-item flex items-center justify-between gap-3 rounded-2xl p-4 text-left transition ${
                  item.val ? 'ring-2 ring-[#783CEB] bg-white' : 'opacity-70'
                }`}
              >
                <div>
                  <div className="flex items-center gap-2 text-sm font-bold text-[#21152E]">
                    {item.val && <CheckCircle2 className="h-4 w-4 text-[#31A66B]" />}
                    {item.label}
                  </div>
                  <p className="mt-0.5 text-xs text-[#6B5B78]">{item.desc}</p>
                </div>
                <img src={item.img} alt={item.label} className="h-14 w-16 rounded-xl object-cover mix-blend-multiply" />
              </button>
            ))}
          </div>
        )}

        {step === 4 && (
          <div className="space-y-4">
            <div className="grid gap-3 rounded-2xl bg-[#FFF8F0] p-5 text-sm sm:grid-cols-2">
              <div><span className="text-[#6B5B78]">Wedding:</span> <strong>{name}</strong></div>
              <div><span className="text-[#6B5B78]">Date & Season:</span> <strong>{date} ({season})</strong></div>
              <div><span className="text-[#6B5B78]">Venue:</span> <strong>{venueName}</strong></div>
              <div><span className="text-[#6B5B78]">Guests / Capacity:</span> <strong>{guestCount} / {capacity}</strong></div>
            </div>
            <div className="flex items-center gap-2 rounded-2xl bg-emerald-50 p-4 text-xs text-emerald-900">
              <Sparkles className="h-4 w-4 shrink-0 text-[#31A66B]" />
              Clicking Generate creates your wedding workspace and runs the constraint optimizer immediately.
            </div>
          </div>
        )}

        {/* Footer */}
        <div className="mt-8 flex items-center justify-between border-t border-purple-100 pt-5">
          <button
            onClick={() => setStep((s) => Math.max(1, s - 1))}
            disabled={step === 1}
            className="btn-cream inline-flex items-center gap-1.5 rounded-full px-6 py-2.5 text-sm disabled:opacity-40"
          >
            <ArrowLeft className="h-4 w-4" /> Back
          </button>
          {step < 4 ? (
            <button
              onClick={() => setStep((s) => s + 1)}
              className="btn-purple inline-flex items-center gap-1.5 rounded-full px-7 py-2.5 text-sm"
            >
              Next <ArrowRight className="h-4 w-4" />
            </button>
          ) : (
            <button
              onClick={handleFinish}
              className="btn-purple inline-flex items-center gap-2 rounded-full px-7 py-3 text-sm"
            >
              <Sparkles className="h-4 w-4" /> Review & Generate Seating Plan
            </button>
          )}
        </div>
      </div>
    </AppShell>
  );
};
