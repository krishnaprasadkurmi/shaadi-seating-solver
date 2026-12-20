import React, { useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import Papa from 'papaparse';
import { Download, Plus, Search, Trash2, Upload, UserPlus } from 'lucide-react';
import { AppShell } from '../layouts/AppShell';
import { usePlatformStore, type PlatformGuest, type RsvpStatus } from '../store/usePlatformStore';

const PAGE_SIZE = 20;

export const GuestsPage: React.FC = () => {
  const { id } = useParams();
  const weddings = usePlatformStore((s) => s.weddings);
  const wedding = weddings.find((w) => w.weddingId === id) ?? weddings[0];
  const addGuest = usePlatformStore((s) => s.addGuest);
  const deleteGuest = usePlatformStore((s) => s.deleteGuest);
  const importGuestsBulk = usePlatformStore((s) => s.importGuestsBulk);
  const toggleRsvpAndResolve = usePlatformStore((s) => s.toggleRsvpAndResolve);
  const addLateRsvpFamily = usePlatformStore((s) => s.addLateRsvpFamily);

  const [query, setQuery] = useState('');
  const [filterRsvp, setFilterRsvp] = useState<'ALL' | RsvpStatus>('ALL');
  const [filterReq, setFilterReq] = useState<'ALL' | 'grandparent' | 'wheelchair' | 'vip'>('ALL');
  const [page, setPage] = useState(1);
  const [showAdd, setShowAdd] = useState(false);

  const [newName, setNewName] = useState('');
  const [newFamily, setNewFamily] = useState('Kapoor Family');
  const [newCat, setNewCat] = useState<PlatformGuest['category']>('family');
  const [newRsvp, setNewRsvp] = useState<RsvpStatus>('Confirmed');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return wedding.guests.filter((g) => {
      if (filterRsvp !== 'ALL' && g.rsvpStatus !== filterRsvp) return false;
      if (filterReq === 'grandparent' && !g.specialRequirements.includes('grandparent')) return false;
      if (filterReq === 'wheelchair' && !g.specialRequirements.includes('wheelchair')) return false;
      if (filterReq === 'vip' && !g.vip) return false;
      if (!q) return true;
      return (
        g.fullName.toLowerCase().includes(q) ||
        g.familyName.toLowerCase().includes(q) ||
        (g.tableId ?? '').toLowerCase().includes(q)
      );
    });
  }, [wedding.guests, query, filterRsvp, filterReq]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const slice = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const downloadSampleCsv = () => {
    const sample =
      'fullName,familyName,ageCategory,rsvpStatus,category,vip,specialRequirements\n' +
      'Asha Gupta,Gupta Family,Grandparent,Confirmed,grandparent,true,grandparent;warm_zone\n' +
      'Vikram Rao,Rao Family,Adult,Confirmed,wheelchair,false,wheelchair\n';
    const blob = new Blob([sample], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'sample-shaadi-guests.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const exportCsv = () => {
    const csv = Papa.unparse(
      wedding.guests.map((g) => ({
        guestId: g.guestId,
        fullName: g.fullName,
        familyName: g.familyName,
        ageCategory: g.ageCategory,
        rsvpStatus: g.rsvpStatus,
        category: g.category,
        vip: g.vip,
        tableId: g.tableId ?? '',
        seatNumber: g.seatNumber ?? '',
        specialRequirements: g.specialRequirements.join(';'),
      }))
    );
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `shaadi-guests-${wedding.weddingId}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleUploadCsv = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: (results) => {
        const rows = (results.data as Record<string, string>[]).map((r, i) => ({
          fullName: r.fullName || r.name || `Guest ${i + 1}`,
          familyId: `FAM-CSV-${(r.familyName || 'GEN').replace(/\s+/g, '-')}`,
          familyName: r.familyName || 'Imported Family',
          ageCategory: (r.ageCategory as PlatformGuest['ageCategory']) || 'Adult',
          rsvpStatus: (r.rsvpStatus as RsvpStatus) || 'Confirmed',
          category: (r.category as PlatformGuest['category']) || 'family',
          vip: r.vip === 'true',
          specialRequirements: (r.specialRequirements || '').split(';').filter(Boolean),
        }));
        importGuestsBulk(wedding.weddingId, rows);
      },
    });
  };

  return (
    <AppShell
      title="Guest Management"
      subtitle={`${wedding.guests.length} total guests · ${wedding.guests.filter((g) => g.rsvpStatus === 'Confirmed').length} confirmed · live RSVP recalculation`}
      actions={
        <>
          <button onClick={() => addLateRsvpFamily(wedding.weddingId)} className="btn-cream inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold">
            <UserPlus className="h-3.5 w-3.5 text-[#783CEB]" /> Simulate Late RSVP (+5 Family)
          </button>
          <button onClick={downloadSampleCsv} className="btn-cream rounded-full px-3.5 py-2 text-xs">
            Sample CSV
          </button>
          <label className="btn-cream inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-2 text-xs">
            <Upload className="h-3.5 w-3.5" /> Import CSV
            <input type="file" accept=".csv" onChange={handleUploadCsv} className="hidden" />
          </label>
          <button onClick={exportCsv} className="btn-cream inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs">
            <Download className="h-3.5 w-3.5" /> Export
          </button>
          <button onClick={() => setShowAdd(!showAdd)} className="btn-purple inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs">
            <Plus className="h-3.5 w-3.5" /> Add Guest
          </button>
        </>
      }
    >
      <div className="space-y-4">
        {showAdd && (
          <div className="glass-card grid gap-3 rounded-2xl p-4 sm:grid-cols-5">
            <input
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Full name"
              className="rounded-xl border border-purple-200 bg-white px-3 py-2 text-xs outline-none focus:border-[#783CEB]"
            />
            <input
              value={newFamily}
              onChange={(e) => setNewFamily(e.target.value)}
              placeholder="Family name"
              className="rounded-xl border border-purple-200 bg-white px-3 py-2 text-xs outline-none focus:border-[#783CEB]"
            />
            <select value={newCat} onChange={(e) => setNewCat(e.target.value as PlatformGuest['category'])} className="rounded-xl border border-purple-200 bg-white px-3 py-2 text-xs">
              <option value="family">Family</option>
              <option value="grandparent">Grandparent (Warm)</option>
              <option value="wheelchair">Wheelchair</option>
              <option value="vip">VIP</option>
            </select>
            <select value={newRsvp} onChange={(e) => setNewRsvp(e.target.value as RsvpStatus)} className="rounded-xl border border-purple-200 bg-white px-3 py-2 text-xs">
              <option value="Confirmed">Confirmed</option>
              <option value="Pending">Pending</option>
              <option value="Declined">Declined</option>
            </select>
            <button
              onClick={() => {
                if (!newName.trim()) return;
                addGuest(wedding.weddingId, {
                  fullName: newName.trim(),
                  familyId: `FAM-${newFamily.replace(/\s+/g, '-').toUpperCase()}`,
                  familyName: newFamily,
                  ageCategory: newCat === 'grandparent' ? 'Grandparent' : 'Adult',
                  rsvpStatus: newRsvp,
                  category: newCat,
                  vip: newCat === 'vip',
                  specialRequirements:
                    newCat === 'grandparent'
                      ? ['grandparent', 'warm_zone']
                      : newCat === 'wheelchair'
                      ? ['wheelchair']
                      : [],
                });
                setNewName('');
                setShowAdd(false);
              }}
              className="btn-purple rounded-xl py-2 text-xs"
            >
              Save Guest
            </button>
          </div>
        )}

        {/* Filter Bar */}
        <div className="glass-card flex flex-wrap items-center gap-3 rounded-2xl p-3">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#783CEB]" />
            <input
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(1);
              }}
              placeholder="Search name, family, or table…"
              className="w-full rounded-xl border border-purple-200/80 bg-white py-2 pl-9 pr-3 text-xs outline-none focus:border-[#783CEB]"
            />
          </div>
          <select value={filterRsvp} onChange={(e) => { setFilterRsvp(e.target.value as typeof filterRsvp); setPage(1); }} className="rounded-xl border border-purple-200 bg-white px-3 py-2 text-xs">
            <option value="ALL">All RSVPs</option>
            <option value="Confirmed">Confirmed</option>
            <option value="Pending">Pending</option>
            <option value="Declined">Declined</option>
          </select>
          <select value={filterReq} onChange={(e) => { setFilterReq(e.target.value as typeof filterReq); setPage(1); }} className="rounded-xl border border-purple-200 bg-white px-3 py-2 text-xs">
            <option value="ALL">All Categories</option>
            <option value="grandparent">Grandparents</option>
            <option value="wheelchair">Wheelchair</option>
            <option value="vip">VIP</option>
          </select>
        </div>

        {/* Table */}
        <div className="glass-card overflow-hidden rounded-[24px]">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-purple-100 bg-[#F7F1FC] text-[11px] uppercase tracking-wider text-[#5B4F66]">
                <tr>
                  <th className="px-4 py-3">Guest</th>
                  <th className="px-4 py-3">Family</th>
                  <th className="px-4 py-3">Requirements</th>
                  <th className="px-4 py-3">RSVP</th>
                  <th className="px-4 py-3">Assigned Seat</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-purple-100/60">
                {slice.map((g) => (
                  <tr key={g.guestId} className="hover:bg-white/60">
                    <td className="px-4 py-2.5 font-semibold text-[#21152E]">
                      {g.fullName}
                      {g.isLateRsvp && (
                        <span className="ml-2 rounded-full bg-[#D9B66F]/25 px-2 py-0.5 text-[10px] font-semibold text-[#7B5A12]">
                          Late RSVP
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-2.5 text-[#5B4F66]">{g.familyName}</td>
                    <td className="px-4 py-2.5">
                      <div className="flex flex-wrap gap-1">
                        {g.specialRequirements.map((r) => (
                          <span key={r} className="rounded-full bg-[#E9D9FF] px-2 py-0.5 text-[10px] font-medium text-[#5B21B6]">
                            {r.replace('_', ' ')}
                          </span>
                        ))}
                        {g.vip && (
                          <span className="rounded-full bg-[#D9B66F]/30 px-2 py-0.5 text-[10px] font-semibold text-[#7A5410]">
                            VIP
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-2.5">
                      <select
                        value={g.rsvpStatus}
                        onChange={(e) => toggleRsvpAndResolve(wedding.weddingId, g.guestId, e.target.value as RsvpStatus)}
                        className={`rounded-full px-2.5 py-1 text-[10px] font-semibold ${
                          g.rsvpStatus === 'Confirmed'
                            ? 'bg-emerald-100 text-emerald-800'
                            : g.rsvpStatus === 'Pending'
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-red-100 text-red-700'
                        }`}
                      >
                        <option value="Confirmed">Confirmed</option>
                        <option value="Pending">Pending</option>
                        <option value="Declined">Declined</option>
                      </select>
                    </td>
                    <td className="px-4 py-2.5 font-mono font-semibold text-[#783CEB]">
                      {g.tableId ? `${g.tableId} · S${g.seatNumber}` : 'Unassigned'}
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      <button
                        onClick={() => {
                          if (confirm(`Delete ${g.fullName}?`)) deleteGuest(wedding.weddingId, g.guestId);
                        }}
                        className="rounded-lg p-1.5 text-red-500 hover:bg-red-50"
                        title="Delete guest"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {/* Pagination */}
          <div className="flex items-center justify-between border-t border-purple-100 bg-white/50 px-4 py-3 text-xs">
            <span>
              Showing {(page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, filtered.length)} of {filtered.length}
            </span>
            <div className="flex gap-1.5">
              <button disabled={page === 1} onClick={() => setPage((p) => p - 1)} className="btn-cream rounded-full px-3 py-1 disabled:opacity-40">Prev</button>
              <span className="px-2 py-1 font-semibold">Page {page} / {totalPages}</span>
              <button disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)} className="btn-cream rounded-full px-3 py-1 disabled:opacity-40">Next</button>
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
};
