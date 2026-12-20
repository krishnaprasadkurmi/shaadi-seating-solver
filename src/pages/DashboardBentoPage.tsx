import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Accessibility,
  ArrowRight,
  Calendar,
  Check,
  CheckCircle2,
  Download,
  Edit3,
  Menu,
  Settings,
  Share2,
  Snowflake,
  Users,
} from 'lucide-react';
import { BrandLogo } from '../components/ui/BrandLogo';
import { WeddingHall3D, ZONE_COLORS } from '../components/three/WeddingHall3D';
import { usePlatformStore } from '../store/usePlatformStore';

interface DashboardBentoPageProps {
  showDashboardExtras?: boolean;
}

export const DashboardBentoPage: React.FC<DashboardBentoPageProps> = ({
  showDashboardExtras = false,
}) => {
  const navigate = useNavigate();
  const user = usePlatformStore((s) => s.user);
  const weddings = usePlatformStore((s) => s.weddings);
  const activeWeddingId = usePlatformStore((s) => s.activeWeddingId);
  const activities = usePlatformStore((s) => s.activities);
  const updateWeddingMeta = usePlatformStore((s) => s.updateWeddingMeta);
  const showToast = usePlatformStore((s) => s.showToast);

  const wedding = weddings.find((w) => w.weddingId === activeWeddingId) ?? weddings[0];
  const [viewMode, setViewMode] = useState<'3d' | '2d'>('3d');
  const [wizardStep, setWizardStep] = useState(1);

  const confirmedCount = wedding.guests.filter((g) => g.rsvpStatus === 'Confirmed').length;
  const pendingCount = wedding.guests.filter((g) => g.rsvpStatus === 'Pending').length;
  const seatedCount = wedding.guests.filter((g) => g.tableId && g.rsvpStatus === 'Confirmed').length;
  const gpCount = wedding.guests.filter((g) => g.specialRequirements.includes('grandparent')).length;
  const wcCount = wedding.guests.filter((g) => g.specialRequirements.includes('wheelchair')).length;

  const handleShare = () => {
    const url = `${window.location.origin}/weddings/${wedding.weddingId}/report`;
    navigator.clipboard?.writeText(url).catch(() => {});
    showToast('Share link copied to clipboard!', 'success');
  };

  return (
    <div className="min-h-screen px-3 py-4 sm:px-6 sm:py-6">
      <div className="mx-auto max-w-[1440px] space-y-5">
        {/* ======================== TOP ROW: HERO + WIZARD ======================== */}
        <div className="grid gap-5 lg:grid-cols-12">
          {/* TOP LEFT: Hero Banner Card (Matches Reference!) */}
          <motion.section
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            className="relative min-h-[415px] overflow-hidden rounded-[28px] shadow-bento lg:col-span-7"
          >
            <img
              src="/images/hero-wedding-easel.jpg"
              alt="Welcome to our Wedding venue easel"
              className="absolute inset-0 h-full w-full object-cover object-right"
            />
            {/* Soft Plum Vignette Overlay for crisp readability */}
            <div
              className="absolute inset-0"
              style={{
                background:
                  'linear-gradient(96deg, rgba(37,20,47,0.92) 0%, rgba(52,24,68,0.78) 44%, rgba(37,20,47,0.18) 78%, rgba(37,20,47,0.08) 100%)',
              }}
            />

            <div className="relative z-10 flex h-full flex-col justify-between p-6 sm:p-8">
              {/* Top Navigation inside Hero Card */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <BrandLogo light />
                <div className="flex items-center gap-2 sm:gap-3">
                  <Link
                    to="/dashboard"
                    className="rounded-full bg-[#783CEB] px-4 py-1.5 text-xs font-semibold text-white shadow-pill transition hover:brightness-110"
                  >
                    Dashboard
                  </Link>
                  <Link
                    to={`/weddings/${wedding.weddingId}/seating-plan`}
                    className="rounded-full px-3 py-1.5 text-xs font-medium text-white/90 transition hover:bg-white/15"
                  >
                    Plans
                  </Link>
                  <Link
                    to={`/weddings/${wedding.weddingId}/requirements`}
                    className="rounded-full px-3 py-1.5 text-xs font-medium text-white/90 transition hover:bg-white/15"
                  >
                    Settings
                  </Link>
                  {user ? (
                    <Link
                      to="/dashboard"
                      className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-[#F7E7EF] to-[#D9B66F] text-xs font-bold text-[#25142F] ring-2 ring-white/75"
                      title={`Signed in as ${user.fullName}`}
                    >
                      {user.fullName[0]}
                    </Link>
                  ) : (
                    <>
                      <Link
                        to="/login"
                        className="rounded-full border border-white/30 bg-white/15 px-3.5 py-1.5 text-xs font-semibold text-white backdrop-blur-md transition hover:bg-white/25"
                      >
                        Login
                      </Link>
                      <Link
                        to="/register"
                        className="rounded-full bg-[#FFF8F0] px-3.5 py-1.5 text-xs font-semibold text-[#25142F] shadow transition hover:bg-white"
                      >
                        Sign Up
                      </Link>
                    </>
                  )}
                </div>
              </div>

              {/* Hero Copy */}
              <div className="my-6 max-w-md space-y-3">
                <h1 className="text-3xl font-bold leading-[1.12] tracking-tight text-white sm:text-[42px]">
                  Perfect <span className="text-[#E9D9FF]">Seating.</span>
                  <br />
                  Happier <span className="text-[#F5D6FF]">Celebration.</span>
                </h1>
                <p className="text-sm leading-relaxed text-white/85">
                  Smartly seat your {wedding.guestCount} guests with comfort, safety and family harmony.
                </p>

                {/* 3 Frosted Glass Feature Cards */}
                <div className="grid grid-cols-3 gap-2.5 pt-2">
                  {[
                    { icon: Snowflake, label: 'Keep grandparents away from draught' },
                    { icon: Accessibility, label: 'Reserve wheelchair spaces' },
                    { icon: Users, label: 'Keep tricky relatives apart' },
                  ].map((f) => {
                    const Icon = f.icon;
                    return (
                      <div
                        key={f.label}
                        className="flex flex-col items-center rounded-2xl border border-white/25 bg-white/15 p-3 text-center backdrop-blur-md"
                      >
                        <div className="mb-1.5 flex h-8 w-8 items-center justify-center rounded-full bg-white/18 text-white">
                          <Icon className="h-4 w-4" />
                        </div>
                        <span className="text-[10px] font-medium leading-snug text-white/95 sm:text-[11px]">
                          {f.label}
                        </span>
                      </div>
                    );
                  })}
                </div>

                <div className="pt-2">
                  <button
                    onClick={() => navigate('/weddings/new')}
                    className="btn-purple inline-flex items-center gap-2 rounded-full px-7 py-3.5 text-sm"
                  >
                    Create Seating Plan
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          </motion.section>

          {/* TOP RIGHT: Event Details 4-Step Wizard Card */}
          <motion.section
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.06 }}
            className="glass-card relative flex flex-col justify-between overflow-hidden rounded-[28px] p-6 sm:p-7 lg:col-span-5"
          >
            {/* 4-Step Stepper */}
            <div>
              <div className="relative mb-6 flex items-center justify-between">
                <div className="absolute left-6 right-6 top-4 h-[2px] bg-[#783CEB]/18" />
                {[
                  { num: 1, label: 'Event Details' },
                  { num: 2, label: 'Guests & Prefs' },
                  { num: 3, label: 'Special Requests' },
                  { num: 4, label: 'Generate Plan' },
                ].map((st) => {
                  const active = wizardStep === st.num;
                  const done = wizardStep > st.num;
                  return (
                    <button
                      key={st.num}
                      onClick={() => setWizardStep(st.num)}
                      className="relative z-10 flex flex-col items-center gap-1.5 text-center"
                    >
                      <span
                        className={`flex h-9 w-9 items-center justify-center rounded-full text-xs font-bold transition ${
                          active
                            ? 'bg-gradient-to-br from-[#783CEB] to-[#9B5CF6] text-white shadow-pill ring-4 ring-[#E9D9FF]'
                            : done
                            ? 'bg-[#31A66B] text-white'
                            : 'bg-[#F0EBF6] text-[#7A6B88]'
                        }`}
                      >
                        {done ? <Check className="h-4 w-4" /> : st.num}
                      </span>
                      <span className={`text-[10px] font-medium ${active ? 'text-[#21152E]' : 'text-[#6C5D7A]'}`}>
                        {st.label}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="grid items-center gap-4 sm:grid-cols-12">
                <div className="space-y-4 sm:col-span-7">
                  <div>
                    <h2 className="text-2xl font-bold text-[#21152E]">
                      {wizardStep === 1
                        ? 'Event Details'
                        : wizardStep === 2
                        ? 'Guests & Preferences'
                        : wizardStep === 3
                        ? 'Special Requests'
                        : 'Generate Plan'}
                    </h2>
                    <p className="text-xs text-[#6B5B78]">
                      {wizardStep === 1
                        ? 'Tell us about your wedding.'
                        : wizardStep === 2
                        ? `${confirmedCount} confirmed · ${pendingCount} pending RSVPs`
                        : wizardStep === 3
                        ? `${gpCount} grandparents · ${wcCount} wheelchair needs`
                        : 'Ready to run OR-Tools CP-SAT optimizer.'}
                    </p>
                  </div>

                  {wizardStep === 1 && (
                    <div className="space-y-3">
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="mb-1 flex items-center gap-1 text-[11px] font-semibold text-[#21152E]">
                            <Calendar className="h-3.5 w-3.5 text-[#783CEB]" />
                            Wedding Date
                          </label>
                          <input
                            type="date"
                            value={wedding.date}
                            onChange={(e) => updateWeddingMeta(wedding.weddingId, { date: e.target.value })}
                            className="w-full rounded-2xl border border-purple-200/70 bg-white/90 px-3 py-2.5 text-xs font-medium text-[#21152E] outline-none focus:border-[#783CEB]"
                          />
                        </div>
                        <div>
                          <label className="mb-1 flex items-center gap-1 text-[11px] font-semibold text-[#21152E]">
                            <Users className="h-3.5 w-3.5 text-[#783CEB]" />
                            Total Guests
                          </label>
                          <input
                            type="number"
                            value={wedding.guestCount}
                            onChange={(e) =>
                              updateWeddingMeta(wedding.weddingId, {
                                guestCount: Number(e.target.value) || 0,
                              })
                            }
                            className="w-full rounded-2xl border border-purple-200 bg-[#E9D9FF]/60 px-3 py-2.5 text-sm font-bold text-[#21152E] outline-none focus:border-[#783CEB]"
                          />
                        </div>
                      </div>
                      <div>
                        <label className="mb-1 flex items-center gap-1 text-[11px] font-semibold text-[#21152E]">
                          <Snowflake className="h-3.5 w-3.5 text-[#783CEB]" />
                          Season
                        </label>
                        <select
                          value={wedding.season}
                          onChange={(e) =>
                            updateWeddingMeta(wedding.weddingId, {
                              season: e.target.value as typeof wedding.season,
                            })
                          }
                          className="w-full rounded-2xl border border-purple-200/70 bg-white/90 px-3 py-2.5 text-xs font-medium text-[#21152E] outline-none focus:border-[#783CEB]"
                        >
                          <option value="Winter">Winter</option>
                          <option value="Spring">Spring</option>
                          <option value="Summer">Summer</option>
                          <option value="Autumn">Autumn</option>
                        </select>
                      </div>
                    </div>
                  )}

                  {wizardStep === 2 && (
                    <div className="space-y-2.5">
                      <div className="rounded-2xl bg-[#E9D9FF]/50 p-3 text-xs text-[#21152E]">
                        <strong>{wedding.guests.length}</strong> guests loaded across family groups with dietary & RSVP tracking.
                      </div>
                      <Link
                        to={`/weddings/${wedding.weddingId}/guests`}
                        className="btn-cream inline-flex w-full items-center justify-center gap-2 rounded-2xl py-2.5 text-xs font-semibold"
                      >
                        Manage / Import Guest CSV <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  )}

                  {wizardStep === 3 && (
                    <div className="space-y-2">
                      {wedding.constraints.slice(0, 3).map((c) => (
                        <div key={c.constraintId} className="flex items-center gap-2 rounded-xl bg-white/80 px-3 py-2 text-[11px] font-medium text-[#21152E]">
                          <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#31A66B]" />
                          <span className="truncate">{c.label}</span>
                        </div>
                      ))}
                      <Link
                        to={`/weddings/${wedding.weddingId}/requirements`}
                        className="inline-block text-[11px] font-semibold text-[#783CEB] hover:underline"
                      >
                        Edit constraints →
                      </Link>
                    </div>
                  )}

                  {wizardStep === 4 && (
                    <div className="space-y-2.5">
                      <div className="rounded-2xl bg-emerald-50 p-3 text-xs text-emerald-900">
                        <strong>Plan Validated:</strong> {seatedCount} / {confirmedCount} confirmed guests seated cleanly.
                      </div>
                      <button
                        onClick={() => navigate(`/weddings/${wedding.weddingId}/optimize`)}
                        className="btn-purple w-full rounded-2xl py-2.5 text-xs"
                      >
                        Launch Optimizer Engine →
                      </button>
                    </div>
                  )}
                </div>

                {/* Wedding Cake Illustration */}
                <div className="flex justify-center sm:col-span-5">
                  <img
                    src="/images/wedding-cake.jpg"
                    alt="3-tier cream and blush wedding cake"
                    className="h-48 w-48 rounded-3xl object-cover mix-blend-multiply drop-shadow-xl sm:h-52 sm:w-52"
                  />
                </div>
              </div>
            </div>

            {/* Footer Buttons */}
            <div className="mt-5 flex items-center justify-between pt-2">
              <button
                onClick={() => setWizardStep((s) => Math.max(1, s - 1))}
                disabled={wizardStep === 1}
                className="btn-cream rounded-full px-7 py-2.5 text-xs font-semibold disabled:opacity-45"
              >
                Back
              </button>
              <button
                onClick={() => {
                  if (wizardStep < 4) setWizardStep((s) => s + 1);
                  else navigate(`/weddings/${wedding.weddingId}/optimize`);
                }}
                className="btn-purple inline-flex items-center gap-1.5 rounded-full px-7 py-2.5 text-xs"
              >
                {wizardStep < 4 ? 'Next' : 'Generate'}
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </motion.section>
        </div>

        {/* ==================== BOTTOM ROW: SEATING PLAN + REQUESTS + MOBILE ==================== */}
        <div className="grid gap-5 lg:grid-cols-12">
          {/* BOTTOM LEFT: Your Seating Plan (Interactive 3D / 2D!) */}
          <motion.section
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="glass-card flex flex-col rounded-[28px] p-5 lg:col-span-6"
          >
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-[#783CEB] to-[#9B5CF6] text-white shadow-pill">
                  <Check className="h-4 w-4" />
                </span>
                <h2 className="text-lg font-bold text-[#21152E] sm:text-xl">Your Seating Plan</h2>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  onClick={() => setViewMode(viewMode === '3d' ? '2d' : '3d')}
                  className="btn-cream rounded-full px-3 py-1.5 text-[11px] font-semibold"
                >
                  {viewMode === '3d' ? '2D View' : '3D View'}
                </button>
                <Link
                  to={`/weddings/${wedding.weddingId}/seating-plan`}
                  className="btn-cream inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-[11px]"
                >
                  <Edit3 className="h-3 w-3" /> Edit
                </Link>
                <Link
                  to={`/weddings/${wedding.weddingId}/report`}
                  className="btn-cream inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-[11px]"
                >
                  <Download className="h-3 w-3" /> Download
                </Link>
                <button
                  onClick={handleShare}
                  className="btn-purple inline-flex items-center gap-1 rounded-full px-3.5 py-1.5 text-[11px]"
                >
                  <Share2 className="h-3 w-3" /> Share
                </button>
              </div>
            </div>

            {/* Interactive Hall Area */}
            <div className="relative h-[340px] w-full overflow-hidden rounded-[22px] border border-white/80">
              {viewMode === '3d' ? (
                <WeddingHall3D
                  wedding={wedding}
                  compact
                  onSelectTable={() => navigate(`/weddings/${wedding.weddingId}/seating-plan`)}
                />
              ) : (
                <img
                  src="/images/hall-3d-preview.jpg"
                  alt="Indian wedding hall seating overview"
                  className="h-full w-full object-cover"
                />
              )}

              {/* Left Floating Legend Overlay */}
              <div className="glass-item pointer-events-none absolute left-3 top-3 space-y-2 rounded-2xl p-3 text-[11px] font-medium text-[#21152E] backdrop-blur-md">
                {(['family', 'grandparents', 'wheelchair', 'restricted'] as const).map((zk) => (
                  <div key={zk} className="flex items-center gap-2">
                    <span className={`h-3 w-3 rounded-full ${ZONE_COLORS[zk].badge}`} />
                    <span>{ZONE_COLORS[zk].label}</span>
                  </div>
                ))}
              </div>

              {/* Bottom-Left Plan Ready Badge */}
              <Link
                to={`/weddings/${wedding.weddingId}/seating-plan`}
                className="glass-item absolute bottom-3 left-3 flex items-center gap-2.5 rounded-2xl bg-white/95 px-4 py-2.5 backdrop-blur-md transition hover:scale-[1.02]"
              >
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#31A66B] text-white">
                  <Check className="h-4 w-4" />
                </span>
                <div>
                  <div className="text-xs font-bold text-[#21152E]">Plan Ready!</div>
                  <div className="text-[11px] text-[#5B4F66]">
                    {seatedCount} / {confirmedCount} Guests Seated
                  </div>
                </div>
              </Link>
            </div>
          </motion.section>

          {/* BOTTOM MIDDLE: Special Requests Card */}
          <motion.section
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.14 }}
            className="glass-card flex flex-col rounded-[28px] p-5 lg:col-span-4"
          >
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#E9D9FF] text-[#783CEB]">
                  <Settings className="h-4 w-4" />
                </span>
                <h2 className="text-lg font-bold text-[#21152E] sm:text-xl">Special Requests</h2>
              </div>
              <Link
                to={`/weddings/${wedding.weddingId}/requirements`}
                className="text-xs font-semibold text-[#783CEB] hover:underline"
              >
                Manage
              </Link>
            </div>

            <div className="flex flex-1 flex-col justify-between gap-3">
              {/* Grandparents */}
              <Link
                to={`/weddings/${wedding.weddingId}/requirements`}
                className="glass-item flex items-center justify-between gap-3 rounded-2xl p-3 transition hover:-translate-y-0.5 hover:border-[#31A66B]/50"
              >
                <div className="flex items-start gap-2.5">
                  <span className="mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#31A66B]/15 text-[#31A66B]">
                    <Check className="h-4 w-4" />
                  </span>
                  <div>
                    <div className="text-sm font-bold text-[#21152E]">Grandparents</div>
                    <p className="text-[11px] leading-snug text-[#6B5B78]">
                      Assigned to a warm zone (away from draught)
                    </p>
                  </div>
                </div>
                <img
                  src="/images/grandparents.jpg"
                  alt="Smiling Indian grandparents"
                  className="h-16 w-20 shrink-0 rounded-xl object-cover mix-blend-multiply"
                />
              </Link>

              {/* Wheelchair Spaces */}
              <Link
                to={`/weddings/${wedding.weddingId}/requirements`}
                className="glass-item flex items-center justify-between gap-3 rounded-2xl p-3 transition hover:-translate-y-0.5 hover:border-blue-400/50"
              >
                <div className="flex items-start gap-2.5">
                  <span className="mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-blue-100 text-blue-600">
                    <Accessibility className="h-4 w-4" />
                  </span>
                  <div>
                    <div className="text-sm font-bold text-[#21152E]">Wheelchair Spaces</div>
                    <p className="text-[11px] leading-snug text-[#6B5B78]">
                      {wcCount} dedicated spots (with easy access)
                    </p>
                  </div>
                </div>
                <img
                  src="/images/wheelchair-3d.jpg"
                  alt="3D wheelchair"
                  className="h-16 w-20 shrink-0 rounded-xl object-cover mix-blend-multiply"
                />
              </Link>

              {/* Two Uncles */}
              <Link
                to={`/weddings/${wedding.weddingId}/requirements`}
                className="glass-item flex items-center justify-between gap-3 rounded-2xl p-3 transition hover:-translate-y-0.5 hover:border-[#783CEB]/50"
              >
                <div className="flex items-start gap-2.5">
                  <span className="mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#E9D9FF] text-[#783CEB]">
                    <Users className="h-4 w-4" />
                  </span>
                  <div>
                    <div className="text-sm font-bold text-[#21152E]">Two Uncles</div>
                    <p className="text-[11px] leading-snug text-[#6B5B78]">
                      Kept at separate tables
                    </p>
                  </div>
                </div>
                <img
                  src="/images/two-uncles.jpg"
                  alt="Two Indian uncles kept apart"
                  className="h-16 w-20 shrink-0 rounded-xl object-cover mix-blend-multiply"
                />
              </Link>
            </div>
          </motion.section>

          {/* BOTTOM RIGHT: Responsive Mobile App Preview Frame */}
          <motion.section
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.18 }}
            className="flex items-center justify-center lg:col-span-2"
          >
            <div className="relative flex w-full max-w-[235px] flex-col overflow-hidden rounded-[34px] border-[6px] border-[#1A1222] bg-[#25142F] shadow-2xl">
              {/* Notch */}
              <div className="mx-auto mt-1.5 h-3.5 w-16 rounded-full bg-black/80" />
              <div className="flex items-center justify-between px-3 py-2">
                <BrandLogo light compact />
                <Menu className="h-4 w-4 text-white/80" />
              </div>
              <div className="px-3 pb-2 text-center">
                <div className="text-[13px] font-bold leading-tight text-white">
                  Perfect <span className="text-[#E9D9FF]">Seating.</span>
                  <br />
                  Happier <span className="text-[#F5D6FF]">Celebration.</span>
                </div>
              </div>
              <img
                src="/images/hall-3d-preview.jpg"
                alt="Mobile hall preview"
                className="mx-2 h-24 rounded-xl object-cover"
              />
              <div className="p-2.5">
                <button
                  onClick={() => navigate('/weddings/new')}
                  className="btn-purple w-full rounded-full py-2 text-[10px]"
                >
                  Create Seating Plan →
                </button>
              </div>
              <div className="space-y-1.5 rounded-t-2xl bg-[#FFF8F0] p-2.5 text-[10px] font-medium text-[#21152E]">
                <div className="flex items-center gap-1.5">
                  <Snowflake className="h-3.5 w-3.5 shrink-0 text-[#783CEB]" />
                  <span>Keep grandparents warm</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Accessibility className="h-3.5 w-3.5 shrink-0 text-blue-600" />
                  <span>Reserve wheelchair spaces</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Users className="h-3.5 w-3.5 shrink-0 text-[#783CEB]" />
                  <span>Keep tricky relatives apart</span>
                </div>
              </div>
            </div>
          </motion.section>
        </div>

        {/* ============== EXTRA DASHBOARD METRICS (when on /dashboard) ============== */}
        {showDashboardExtras && (
          <div className="grid gap-4 md:grid-cols-12">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:col-span-8">
              {[
                { label: 'Total Weddings', val: weddings.length },
                { label: 'Total Guests', val: wedding.guests.length },
                { label: 'Confirmed', val: confirmedCount },
                { label: 'Pending RSVPs', val: pendingCount },
                { label: 'Available Seats', val: Math.max(0, wedding.capacity - seatedCount) },
                { label: 'Tables', val: wedding.tables.length },
              ].map((m) => (
                <div key={m.label} className="glass-card rounded-2xl p-4">
                  <div className="text-[11px] font-medium text-[#6B5B78]">{m.label}</div>
                  <div className="mt-1 text-2xl font-bold text-[#21152E]">{m.val}</div>
                </div>
              ))}
            </div>
            <div className="glass-card rounded-2xl p-4 md:col-span-4">
              <div className="mb-2 text-xs font-bold uppercase tracking-wider text-[#783CEB]">
                Recent Activity
              </div>
              <div className="space-y-2 text-xs">
                {activities.slice(0, 3).map((a) => (
                  <div key={a.id} className="flex justify-between gap-2 rounded-xl bg-white/75 px-3 py-2">
                    <span className="truncate font-medium text-[#21152E]">{a.text}</span>
                    <span className="shrink-0 text-[10px] text-[#6B5B78]">{a.time}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Quick Navigation Bar for All 10 Platform Modules */}
        <div className="glass-card flex flex-wrap items-center justify-between gap-2 rounded-2xl px-4 py-3 text-xs">
          <div className="flex flex-wrap items-center gap-1.5">
            {[
              { label: 'Guests (400)', to: `/weddings/${wedding.weddingId}/guests` },
              { label: 'Venue Designer', to: `/weddings/${wedding.weddingId}/venue` },
              { label: 'Special Requirements', to: `/weddings/${wedding.weddingId}/requirements` },
              { label: 'Optimizer', to: `/weddings/${wedding.weddingId}/optimize` },
              { label: '3D Seating Plan', to: `/weddings/${wedding.weddingId}/seating-plan` },
              { label: 'Final Report', to: `/weddings/${wedding.weddingId}/report` },
              { label: 'Login', to: '/login' },
              { label: 'Sign Up', to: '/register' },
            ].map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className="rounded-full bg-white/80 px-3.5 py-1.5 font-medium text-[#21152E] transition hover:bg-[#783CEB] hover:text-white"
              >
                {item.label}
              </Link>
            ))}
          </div>
          <div className="flex items-center gap-2 text-[11px] font-mono text-[#6B5B78]">
            <span>Amplify</span> · <span>Step Functions</span> · <span>Lambda</span> · <span>OR-Tools CP-SAT</span>
          </div>
        </div>
      </div>
    </div>
  );
};
