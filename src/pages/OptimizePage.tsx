import React, { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  Bar,
  BarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Box,
  CheckCircle2,
  Cpu,
  History,
  Loader2,
  Play,
  UserPlus,
} from 'lucide-react';
import { AppShell } from '../layouts/AppShell';
import { usePlatformStore } from '../store/usePlatformStore';

const PIPELINE_STEPS = [
  'FETCH_GUESTS',
  'FETCH_VENUE',
  'VALIDATE_DATA',
  'LOAD_CONSTRAINTS',
  'RUN_OPTIMIZER',
  'VALIDATE_PLAN',
  'SAVE_PLAN',
  'GENERATE_REPORT',
];

export const OptimizePage: React.FC = () => {
  const { id } = useParams();
  const weddings = usePlatformStore((s) => s.weddings);
  const wedding = weddings.find((w) => w.weddingId === id) ?? weddings[0];
  const optimizeWedding = usePlatformStore((s) => s.optimizeWedding);
  const addLateRsvpFamily = usePlatformStore((s) => s.addLateRsvpFamily);
  const restorePlanVersion = usePlatformStore((s) => s.restorePlanVersion);

  const [running, setRunning] = useState(false);
  const [stepIdx, setStepIdx] = useState(PIPELINE_STEPS.length);

  const activePlan =
    wedding.versions.find((v) => v.planId === wedding.activePlanId) ??
    wedding.versions[wedding.versions.length - 1];

  const zoneChartData = useMemo(() => {
    const counts: Record<string, number> = {};
    wedding.tables.forEach((t) => {
      const occ = wedding.guests.filter((g) => g.tableId === t.tableId).length;
      counts[t.zone] = (counts[t.zone] ?? 0) + occ;
    });
    return Object.entries(counts).map(([zone, seated]) => ({
      zone: zone.charAt(0).toUpperCase() + zone.slice(1),
      seated,
    }));
  }, [wedding.tables, wedding.guests]);

  const handleRun = async () => {
    setRunning(true);
    for (let i = 0; i < PIPELINE_STEPS.length; i++) {
      setStepIdx(i);
      await new Promise((r) => setTimeout(r, 150));
    }
    await optimizeWedding(wedding.weddingId);
    setStepIdx(PIPELINE_STEPS.length);
    setRunning(false);
  };

  return (
    <AppShell
      title="Seating Optimization Engine"
      subtitle="AWS Step Functions orchestration + Google OR-Tools CP-SAT constraint solver with plan version history."
      actions={
        <>
          <button
            onClick={() => addLateRsvpFamily(wedding.weddingId)}
            className="btn-cream inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold"
          >
            <UserPlus className="h-3.5 w-3.5 text-[#783CEB]" /> Test Late RSVP (+5)
          </button>
          <button
            onClick={handleRun}
            disabled={running}
            className="btn-purple inline-flex items-center gap-1.5 rounded-full px-5 py-2.5 text-xs"
          >
            {running ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
            {running ? 'Running CP-SAT…' : 'Generate Seating Plan'}
          </button>
          <Link
            to={`/weddings/${wedding.weddingId}/seating-plan`}
            className="btn-cream inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold"
          >
            <Box className="h-3.5 w-3.5" /> Open 3D Plan
          </Link>
        </>
      }
    >
      <div className="grid gap-5 lg:grid-cols-12">
        {/* Step Functions Pipeline */}
        <div className="glass-card rounded-[28px] p-5 lg:col-span-5">
          <div className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#783CEB]">
            <Cpu className="h-4 w-4" /> Step Functions State Machine
          </div>
          <div className="space-y-2">
            {PIPELINE_STEPS.map((st, i) => {
              const done = i < stepIdx;
              const current = i === stepIdx && running;
              return (
                <div
                  key={st}
                  className={`flex items-center justify-between rounded-xl px-3.5 py-2.5 text-xs transition ${
                    current
                      ? 'bg-[#E9D9FF] font-bold text-[#5B21B6]'
                      : done
                      ? 'bg-white/85 text-[#21152E]'
                      : 'bg-white/40 text-[#6B5B78]'
                  }`}
                >
                  <span className="font-mono">{st}</span>
                  {current ? (
                    <Loader2 className="h-4 w-4 animate-spin text-[#783CEB]" />
                  ) : done ? (
                    <CheckCircle2 className="h-4 w-4 text-[#31A66B]" />
                  ) : (
                    <span className="h-2.5 w-2.5 rounded-full bg-purple-200" />
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Analytics & Active Plan Score */}
        <div className="space-y-5 lg:col-span-7">
          {activePlan && (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                { label: 'Plan Version', val: `v${activePlan.version}` },
                { label: 'Seated Guests', val: `${activePlan.seatedCount}` },
                { label: 'Violations', val: `${activePlan.violations.length}` },
                { label: 'Score', val: `${activePlan.score}%` },
              ].map((m) => (
                <div key={m.label} className="glass-card rounded-2xl p-4">
                  <div className="text-[11px] text-[#6B5B78]">{m.label}</div>
                  <div className="mt-1 text-2xl font-bold text-[#21152E]">{m.val}</div>
                </div>
              ))}
            </div>
          )}

          {/* Zone Distribution Chart (Recharts!) */}
          <div className="glass-card rounded-[28px] p-5">
            <h3 className="mb-3 text-sm font-bold text-[#21152E]">Seated Guests by Zone</h3>
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={zoneChartData}>
                  <XAxis dataKey="zone" tick={{ fontSize: 11, fill: '#5B4F66' }} />
                  <YAxis tick={{ fontSize: 11, fill: '#5B4F66' }} />
                  <Tooltip />
                  <Bar dataKey="seated" fill="#783CEB" radius={[10, 10, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Version History */}
          <div className="glass-card rounded-[28px] p-5">
            <div className="mb-3 flex items-center gap-2 text-sm font-bold text-[#21152E]">
              <History className="h-4 w-4 text-[#783CEB]" /> Recoverable Plan Version History
            </div>
            <div className="space-y-2 text-xs">
              {wedding.versions
                .slice()
                .reverse()
                .map((v) => {
                  const isActive = v.planId === activePlan?.planId;
                  return (
                    <div
                      key={v.planId}
                      className={`flex flex-wrap items-center justify-between gap-2 rounded-xl p-3 ${
                        isActive ? 'bg-[#E9D9FF]/70 ring-1 ring-[#783CEB]' : 'bg-white/75'
                      }`}
                    >
                      <div>
                        <span className="font-bold text-[#21152E]">v{v.version} · {v.label}</span>
                        <div className="text-[11px] text-[#6B5B78]">
                          {v.engine} · {v.seatedCount} seated · {v.movedCount} moved
                        </div>
                      </div>
                      {isActive ? (
                        <span className="rounded-full bg-[#31A66B] px-3 py-1 text-[10px] font-bold text-white">
                          Active
                        </span>
                      ) : (
                        <button
                          onClick={() => restorePlanVersion(wedding.weddingId, v.planId)}
                          className="btn-cream rounded-full px-3 py-1 text-[11px] font-semibold"
                        >
                          Restore
                        </button>
                      )}
                    </div>
                  );
                })}
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
};
