import React, { useMemo, useState } from 'react';
import {
  Activity,
  Ban,
  Coins,
  Flag,
  KeyRound,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Users,
  UserCheck,
} from 'lucide-react';
import { ADMIN_SAFETY_GUARDRAILS, PRD_KPI_TARGETS } from '../data/seedData';
import type {
  AdminModule,
  AuditLogEntry,
  EscrowLedgerEntry,
  FeatureFlags,
  MatchUser,
  ModerationReport,
  UserProfile,
  WaitlistSubmission,
} from '../types/swap15';

interface AdminViewProps {
  currentUser: UserProfile;
  matches: MatchUser[];
  waitlist: WaitlistSubmission[];
  reports: ModerationReport[];
  ledger: EscrowLedgerEntry[];
  auditLog: AuditLogEntry[];
  featureFlags: FeatureFlags;
  onUpdateWaitlistStatus: (id: string, status: WaitlistSubmission['status'], pairedWith?: string) => void;
  onResolveReport: (id: string, status: ModerationReport['status'], actionLabel: string) => void;
  onAdjustCredits: (userId: string, userName: string, delta: number, reason: string) => void;
  onToggleVerifiedSkill: (userId: string, skillId: string) => void;
  onMergeDuplicateSkill: (from: string, to: string) => void;
  onUpdateFlags: (next: FeatureFlags, note: string) => void;
  onNotify: (msg: string) => void;
}

const MODULES: { id: AdminModule; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'overview', label: 'Live KPIs', icon: Activity },
  { id: 'waitlist', label: 'Waitlist & Batch', icon: Users },
  { id: 'moderation', label: 'Anti-Bluffer Queue', icon: Flag },
  { id: 'ledger', label: 'Credit Override', icon: Coins },
  { id: 'directory', label: 'Users & Skills', icon: UserCheck },
  { id: 'audit', label: 'RBAC & Audit Log', icon: KeyRound },
  { id: 'flags', label: 'Feature Flags', icon: SlidersHorizontal },
];

export const AdminView: React.FC<AdminViewProps> = ({
  currentUser,
  matches,
  waitlist,
  reports,
  ledger,
  auditLog,
  featureFlags,
  onUpdateWaitlistStatus,
  onResolveReport,
  onAdjustCredits,
  onToggleVerifiedSkill,
  onMergeDuplicateSkill,
  onUpdateFlags,
  onNotify,
}) => {
  const [activeModule, setActiveModule] = useState<AdminModule>('overview');
  const [wlFilterTz, setWlFilterTz] = useState('All');
  const [dirSearch, setDirSearch] = useState('');

  // Ledger override form
  const [adjUser, setAdjUser] = useState('u_me');
  const [adjDelta, setAdjDelta] = useState<number>(1);
  const [adjReason, setAdjReason] = useState('');
  const [adjError, setAdjError] = useState('');

  const allDirectoryUsers = useMemo(() => [currentUser, ...matches], [currentUser, matches]);

  const filteredWaitlist = waitlist.filter(
    (w) => wlFilterTz === 'All' || w.timezone === wlFilterTz
  );

  const filteredDirectory = allDirectoryUsers.filter((u) => {
    if (!dirSearch.trim()) return true;
    const q = dirSearch.toLowerCase();
    return (
      u.name.toLowerCase().includes(q) ||
      u.username.toLowerCase().includes(q) ||
      u.offers.some((o) => o.label.toLowerCase().includes(q))
    );
  });

  const openReportsCount = reports.filter((r) => r.status === 'open').length;

  const handleAdjustSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (adjReason.trim().length < 8) {
      setAdjError('Mandatory audit note required (minimum 8 characters) to prevent accidental balance errors.');
      return;
    }
    const target = allDirectoryUsers.find((u) => u.id === adjUser) ?? currentUser;
    onAdjustCredits(target.id, target.name, adjDelta, adjReason.trim());
    setAdjReason('');
    setAdjError('');
    onNotify(`Adjusted ${target.name} balance by ${adjDelta > 0 ? `+${adjDelta}` : adjDelta} credit(s).`);
  };

  return (
    <div className="mx-auto max-w-[1400px] px-4 py-6 sm:px-6 lg:px-8">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Sidebar Navigation (240px–260px feel on desktop) */}
        <aside className="lg:col-span-3 xl:col-span-2">
          <div className="rounded-xl border border-gray-200 bg-white p-3">
            <div className="border-b border-gray-100 px-3 pb-3 mb-2">
              <p className="font-mono text-[11px] font-medium text-gray-500">Route /admin</p>
              <p className="font-display text-base font-bold text-gray-950">Super Admin Panel</p>
              <p className="mt-0.5 text-[11px] text-emerald-700">MFA session · Founder role</p>
            </div>
            <nav className="flex flex-row gap-1 overflow-x-auto lg:flex-col">
              {MODULES.map((mod) => {
                const Icon = mod.icon;
                const active = activeModule === mod.id;
                return (
                  <button
                    key={mod.id}
                    type="button"
                    onClick={() => setActiveModule(mod.id)}
                    className={`flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                      active
                        ? 'bg-gray-950 text-white'
                        : 'text-gray-700 hover:bg-gray-100'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0" />
                    <span>{mod.label}</span>
                    {mod.id === 'moderation' && openReportsCount > 0 && (
                      <span
                        className={`ml-auto font-mono text-[11px] tabular-nums ${
                          active ? 'text-amber-300' : 'text-red-700'
                        }`}
                      >
                        {openReportsCount}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Admin Safety Guardrails */}
          <div className="mt-4 rounded-xl border border-gray-200 bg-white p-4">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-gray-950">
              <ShieldCheck className="h-4 w-4 text-blue-700 shrink-0" />
              Safety Guardrails
            </div>
            <ul className="mt-2.5 space-y-2 text-[11px] leading-relaxed text-gray-600">
              {ADMIN_SAFETY_GUARDRAILS.map((g) => (
                <li key={g}>— {g}</li>
              ))}
            </ul>
          </div>
        </aside>

        {/* Main Operations Canvas */}
        <main className="min-w-0 lg:col-span-9 xl:col-span-10">
          {/* 1. LIVE SWAP MONITOR & KPI DASHBOARD */}
          {activeModule === 'overview' && (
            <div className="space-y-6">
              <div>
                <h1 className="font-display text-2xl font-bold text-gray-950">
                  Live Swap Monitor &amp; KPI Health
                </h1>
                <p className="mt-1 text-sm text-gray-600">
                  Real-time snapshot of Swap15 activation, completion, credit velocity, bailouts, and share conversion. Admins cannot join or record private calls.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-gray-200 bg-gray-200 sm:grid-cols-3 lg:grid-cols-6">
                {[
                  { label: 'Active Swaps', value: '14', sub: 'Live 15m rooms' },
                  { label: 'Batch 1 Activation', value: '79%', sub: 'Target > 70%' },
                  { label: 'Completion Rate', value: '86%', sub: 'Target > 80%' },
                  { label: 'Credit Velocity', value: '44%', sub: '14-day earn+spend' },
                  { label: '2m Bailout Rate', value: '4.1%', sub: `${openReportsCount} open flags` },
                  { label: 'Share Conversion', value: '19%', sub: 'Target > 15%' },
                ].map((kpi) => (
                  <div key={kpi.label} className="bg-white p-4">
                    <p className="text-[11px] font-medium text-gray-500">{kpi.label}</p>
                    <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-gray-950">
                      {kpi.value}
                    </p>
                    <p className="mt-0.5 text-[11px] text-gray-500">{kpi.sub}</p>
                  </div>
                ))}
              </div>

              <div className="overflow-x-auto rounded-xl border border-gray-200 bg-white">
                <div className="border-b border-gray-200 px-5 py-3.5">
                  <h2 className="text-sm font-semibold text-gray-950">
                    PRD Target Benchmarks vs. Live Concept Telemetry
                  </h2>
                </div>
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-gray-200 bg-[#f8f9fa] text-xs font-semibold text-gray-600">
                    <tr>
                      <th className="px-5 py-2.5">Stage</th>
                      <th className="px-5 py-2.5">Metric</th>
                      <th className="px-5 py-2.5 text-right">Target</th>
                      <th className="px-5 py-2.5 text-right">Current</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {PRD_KPI_TARGETS.map((row) => (
                      <tr key={row.stage} className="hover:bg-gray-50">
                        <td className="px-5 py-2.5 font-medium text-gray-900">{row.stage}</td>
                        <td className="px-5 py-2.5 text-gray-600">{row.metric}</td>
                        <td className="px-5 py-2.5 text-right font-mono text-xs tabular-nums text-gray-600">
                          {row.target}
                        </td>
                        <td className="px-5 py-2.5 text-right font-mono text-xs font-semibold tabular-nums text-emerald-700">
                          {row.current}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* 2. WAITLIST & BATCH MANAGER */}
          {activeModule === 'waitlist' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h1 className="font-display text-2xl font-bold text-gray-950">
                    Waitlist &amp; Batch Manager
                  </h1>
                  <p className="text-sm text-gray-600">
                    Review 3-question intake submissions, filter by timezone, pair Batch 1 matches, and promote Waitlist → Active.
                  </p>
                </div>
                <select
                  value={wlFilterTz}
                  onChange={(e) => setWlFilterTz(e.target.value)}
                  className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-xs text-gray-800"
                >
                  <option value="All">All Timezones</option>
                  {Array.from(new Set(waitlist.map((w) => w.timezone))).map((tz) => (
                    <option key={tz} value={tz}>
                      {tz}
                    </option>
                  ))}
                </select>
              </div>

              <div className="overflow-x-auto rounded-xl border border-gray-200 bg-white">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-gray-200 bg-[#f8f9fa] font-semibold text-gray-600">
                    <tr>
                      <th className="px-4 py-3">Applicant</th>
                      <th className="px-4 py-3">Can Help (15m)</th>
                      <th className="px-4 py-3">Needs Help</th>
                      <th className="px-4 py-3">Timezone / Refs</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {filteredWaitlist.map((row) => (
                      <tr key={row.id} className="hover:bg-gray-50">
                        <td className="px-4 py-3">
                          <p className="font-semibold text-gray-950">{row.name}</p>
                          <p className="text-gray-500">{row.source} · {row.submittedAt}</p>
                        </td>
                        <td className="px-4 py-3 text-gray-700 max-w-[200px]">{row.canHelp}</td>
                        <td className="px-4 py-3 text-gray-700 max-w-[200px]">{row.needsHelp}</td>
                        <td className="px-4 py-3 font-mono tabular-nums text-gray-600 whitespace-nowrap">
                          {row.timezone} · {row.referrals} refs
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <span
                            className={`font-semibold ${
                              row.status === 'Active'
                                ? 'text-emerald-700'
                                : row.status === 'Paired'
                                ? 'text-blue-700'
                                : 'text-amber-700'
                            }`}
                          >
                            {row.status}
                          </span>
                          {row.pairedWith && (
                            <p className="text-[11px] text-gray-500">↔ {row.pairedWith}</p>
                          )}
                        </td>
                        <td className="px-4 py-3 text-right whitespace-nowrap space-x-2">
                          {row.status === 'Waitlist' && (
                            <button
                              type="button"
                              onClick={() => onUpdateWaitlistStatus(row.id, 'Paired', 'Top Match #1')}
                              className="rounded border border-gray-300 px-2.5 py-1 font-medium text-gray-700 hover:bg-gray-100 cursor-pointer"
                            >
                              Pair Batch 1
                            </button>
                          )}
                          {row.status !== 'Active' && (
                            <button
                              type="button"
                              onClick={() => onUpdateWaitlistStatus(row.id, 'Active', row.pairedWith)}
                              className="rounded bg-blue-700 px-2.5 py-1 font-medium text-white hover:bg-blue-800 cursor-pointer"
                            >
                              Invite to Active
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* 3. ANTI-BLUFFER & REPORTS QUEUE */}
          {activeModule === 'moderation' && (
            <div className="space-y-4">
              <div>
                <h1 className="font-display text-2xl font-bold text-gray-950">
                  Anti-Bluffer &amp; Reports Queue
                </h1>
                <p className="text-sm text-gray-600">
                  Soft-pause (hiding a user&apos;s skill offer) is preferred over permanent bans on first offenses. Every resolution writes to the Audit Log.
                </p>
              </div>

              <div className="space-y-3">
                {reports.map((rep) => (
                  <div
                    key={rep.id}
                    className="rounded-xl border border-gray-200 bg-white p-5"
                  >
                    <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center gap-x-2 text-xs">
                          <span className="font-semibold text-sm text-gray-950">{rep.userName}</span>
                          <span className="text-gray-400">·</span>
                          <span className="font-medium text-red-700">{rep.trigger}</span>
                          <span className="text-gray-400">·</span>
                          <span className="font-mono tabular-nums text-gray-500">{rep.createdAt}</span>
                          <span className="text-gray-400">·</span>
                          <span
                            className={`font-semibold ${
                              rep.status === 'open'
                                ? 'text-amber-700'
                                : rep.status === 'appeal_approved'
                                ? 'text-emerald-700'
                                : rep.status === 'soft_paused'
                                ? 'text-blue-700'
                                : 'text-red-700'
                            }`}
                          >
                            {rep.status.replace('_', ' ')}
                          </span>
                        </div>
                        <p className="text-xs font-medium text-gray-800">
                          Skill tag: {rep.skillTag} · Bailouts: {rep.bailoutCount} · Private No votes: {rep.noVoteCount}
                        </p>
                        <p className="text-sm text-gray-600 max-w-3xl">{rep.details}</p>
                      </div>

                      {rep.status === 'open' && (
                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => onResolveReport(rep.id, 'soft_paused', 'Soft-pause skill tag')}
                            className="rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-700 cursor-pointer"
                          >
                            Soft-Pause Offer
                          </button>
                          <button
                            type="button"
                            onClick={() => onResolveReport(rep.id, 'appeal_approved', 'Approve appeal & restore')}
                            className="rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-xs font-medium text-gray-800 hover:bg-gray-50 cursor-pointer"
                          >
                            Approve Appeal
                          </button>
                          <button
                            type="button"
                            onClick={() => onResolveReport(rep.id, 'banned', 'Ban account')}
                            className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100 cursor-pointer"
                          >
                            <Ban className="h-3.5 w-3.5" />
                            Ban
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 4. CREDIT & ESCROW LEDGER OVERRIDE */}
          {activeModule === 'ledger' && (
            <div className="space-y-6">
              <div>
                <h1 className="font-display text-2xl font-bold text-gray-950">
                  Credit &amp; Escrow Ledger Override
                </h1>
                <p className="text-sm text-gray-600">
                  Inspect balances and manually refund, release, or grant bonus credits. A reason note is strictly required for audit safety.
                </p>
              </div>

              <form onSubmit={handleAdjustSubmit} className="rounded-xl border border-gray-200 bg-white p-5 space-y-4">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
                  <div>
                    <label className="block text-xs font-medium text-gray-700">User</label>
                    <select
                      value={adjUser}
                      onChange={(e) => setAdjUser(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                    >
                      {allDirectoryUsers.map((u) => (
                        <option key={u.id} value={u.id}>
                          {u.name} ({u.credits} cr)
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-700">Credit Delta</label>
                    <select
                      value={adjDelta}
                      onChange={(e) => setAdjDelta(Number(e.target.value))}
                      className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm font-mono"
                    >
                      <option value={1}>+1 Bonus / Refund</option>
                      <option value={2}>+2 Ambassador Grant</option>
                      <option value={-1}>-1 Clawback / Adjustment</option>
                    </select>
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-gray-700">
                      Mandatory audit reason note
                    </label>
                    <input
                      type="text"
                      value={adjReason}
                      onChange={(e) => setAdjReason(e.target.value)}
                      placeholder="e.g. Verified timezone dispute refund for booking bk_104"
                      className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                    />
                  </div>
                </div>
                {adjError && <p role="alert" className="text-xs font-medium text-red-700">{adjError}</p>}
                <button
                  type="submit"
                  className="rounded-lg bg-gray-950 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 cursor-pointer"
                >
                  Apply Ledger Adjustment
                </button>
              </form>

              <div className="overflow-x-auto rounded-xl border border-gray-200 bg-white">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-gray-200 bg-[#f8f9fa] font-semibold text-gray-600">
                    <tr>
                      <th className="px-4 py-2.5">Time</th>
                      <th className="px-4 py-2.5">User</th>
                      <th className="px-4 py-2.5">Actor</th>
                      <th className="px-4 py-2.5">Reason / Note</th>
                      <th className="px-4 py-2.5 text-right">Delta</th>
                      <th className="px-4 py-2.5 text-right">After</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {ledger.map((l) => (
                      <tr key={l.id} className="hover:bg-gray-50">
                        <td className="px-4 py-2.5 font-mono tabular-nums text-gray-500 whitespace-nowrap">{l.timestamp}</td>
                        <td className="px-4 py-2.5 font-medium text-gray-900 whitespace-nowrap">{l.userName}</td>
                        <td className="px-4 py-2.5 text-gray-600 whitespace-nowrap">{l.actor}</td>
                        <td className="px-4 py-2.5 text-gray-600">{l.note}</td>
                        <td className={`px-4 py-2.5 text-right font-mono font-semibold tabular-nums ${l.delta >= 0 ? 'text-emerald-700' : 'text-amber-700'}`}>
                          {l.delta > 0 ? `+${l.delta}` : l.delta}
                        </td>
                        <td className="px-4 py-2.5 text-right font-mono tabular-nums text-gray-900">{l.balanceAfter}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* 5. USER & SKILL TAG DIRECTORY */}
          {activeModule === 'directory' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h1 className="font-display text-2xl font-bold text-gray-950">
                    User &amp; Skill Tag Directory
                  </h1>
                  <p className="text-sm text-gray-600">
                    Grant or revoke Verified Helper badges and merge duplicate skill tags cleanly.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <div className="relative">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-gray-400" />
                    <input
                      type="search"
                      value={dirSearch}
                      onChange={(e) => setDirSearch(e.target.value)}
                      placeholder="Search users or skills"
                      className="rounded-lg border border-gray-300 bg-white py-1.5 pl-8 pr-3 text-xs focus:border-blue-700 focus:outline-none"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => onMergeDuplicateSkill('Figma auto-layout tokens', 'Figma design systems')}
                    className="rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 whitespace-nowrap hover:bg-gray-50 cursor-pointer"
                  >
                    Merge Duplicate Tag
                  </button>
                </div>
              </div>

              <div className="overflow-x-auto rounded-xl border border-gray-200 bg-white">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-gray-200 bg-[#f8f9fa] font-semibold text-gray-600">
                    <tr>
                      <th className="px-4 py-3">User</th>
                      <th className="px-4 py-3">Auth</th>
                      <th className="px-4 py-3 text-right">Show-Up</th>
                      <th className="px-4 py-3 text-right">Strikes</th>
                      <th className="px-4 py-3">Primary Skill Tag</th>
                      <th className="px-4 py-3 text-right">Badge Control</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {filteredDirectory.map((u) => {
                      const primary = u.offers[0];
                      const verified = primary && primary.verifiedCount >= 3;
                      return (
                        <tr key={u.id} className="hover:bg-gray-50">
                          <td className="px-4 py-3">
                            <p className="font-semibold text-gray-950">{u.name}</p>
                            <p className="font-mono text-gray-500">@{u.username}</p>
                          </td>
                          <td className="px-4 py-3 text-gray-700">{u.authMethod}</td>
                          <td className="px-4 py-3 text-right font-mono tabular-nums text-emerald-700">{u.showUpScore}%</td>
                          <td className="px-4 py-3 text-right font-mono tabular-nums text-gray-700">{u.reputationStrikes}</td>
                          <td className="px-4 py-3 text-gray-800">
                            {primary?.label}
                            <span className={`ml-1.5 ${verified ? 'text-emerald-700 font-medium' : 'text-gray-500'}`}>
                              · {verified ? 'Verified Helper' : `${primary?.verifiedCount ?? 0}/3 Yes`}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-right">
                            {primary && (
                              <button
                                type="button"
                                onClick={() => onToggleVerifiedSkill(u.id, primary.id)}
                                className="rounded border border-gray-300 bg-white px-2.5 py-1 font-medium text-gray-700 hover:bg-gray-100 cursor-pointer"
                              >
                                {verified ? 'Revoke Badge' : 'Grant Verified'}
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* 6. ROLE-BASED ACCESS & AUDIT LOG */}
          {activeModule === 'audit' && (
            <div className="space-y-4">
              <div>
                <h1 className="font-display text-2xl font-bold text-gray-950">
                  Role-Based Access &amp; Audit Log
                </h1>
                <p className="text-sm text-gray-600">
                  Protected /admin route simulation with MFA check. Every manual action across moderation, waitlist, and credits is appended automatically.
                </p>
              </div>
              <div className="overflow-x-auto rounded-xl border border-gray-200 bg-white">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-gray-200 bg-[#f8f9fa] font-semibold text-gray-600">
                    <tr>
                      <th className="px-4 py-3">Timestamp</th>
                      <th className="px-4 py-3">Admin ID</th>
                      <th className="px-4 py-3">Action</th>
                      <th className="px-4 py-3">Target</th>
                      <th className="px-4 py-3">Reason / Context</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {auditLog.map((entry) => (
                      <tr key={entry.id} className="hover:bg-gray-50">
                        <td className="px-4 py-3 font-mono tabular-nums text-gray-500 whitespace-nowrap">{entry.timestamp}</td>
                        <td className="px-4 py-3 font-mono text-gray-700 whitespace-nowrap">{entry.adminId}</td>
                        <td className="px-4 py-3 font-semibold text-gray-950 whitespace-nowrap">{entry.action}</td>
                        <td className="px-4 py-3 text-gray-800 whitespace-nowrap">{entry.target}</td>
                        <td className="px-4 py-3 text-gray-600">{entry.reason}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* 7. FEATURE FLAGS & SYSTEM CONTROLS */}
          {activeModule === 'flags' && (
            <div className="space-y-4">
              <div>
                <h1 className="font-display text-2xl font-bold text-gray-950">
                  Feature Flags &amp; System Controls
                </h1>
                <p className="text-sm text-gray-600">
                  Changes propagate live to the Waitlist, Matches, and Call Room views in this prototype.
                </p>
              </div>

              <div className="divide-y divide-gray-200 rounded-xl border border-gray-200 bg-white">
                <div className="flex flex-wrap items-center justify-between gap-4 p-5">
                  <div>
                    <p className="text-sm font-semibold text-gray-950">Pause New Signups</p>
                    <p className="text-xs text-gray-600">Blocks submissions on the Phase 0 Waitlist intake form.</p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateFlags(
                        { ...featureFlags, pauseNewSignups: !featureFlags.pauseNewSignups },
                        `Set pauseNewSignups=${!featureFlags.pauseNewSignups}`
                      )
                    }
                    className={`rounded-lg px-4 py-2 text-xs font-semibold cursor-pointer ${
                      featureFlags.pauseNewSignups
                        ? 'bg-red-700 text-white'
                        : 'border border-gray-300 bg-white text-gray-800'
                    }`}
                  >
                    {featureFlags.pauseNewSignups ? 'Paused (ON)' : 'Open (OFF)'}
                  </button>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-4 p-5">
                  <div>
                    <p className="text-sm font-semibold text-gray-950">Signup Mode</p>
                    <p className="text-xs text-gray-600">Switch between curated Batch-only launch vs. Open signup.</p>
                  </div>
                  <div className="inline-flex rounded-lg bg-gray-100 p-1">
                    {(['batch-only', 'open'] as const).map((mode) => (
                      <button
                        key={mode}
                        type="button"
                        onClick={() =>
                          onUpdateFlags(
                            { ...featureFlags, signupMode: mode },
                            `Changed signupMode to ${mode}`
                          )
                        }
                        className={`rounded-md px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                          featureFlags.signupMode === mode ? 'bg-white text-gray-950 shadow-sm' : 'text-gray-600'
                        }`}
                      >
                        {mode === 'batch-only' ? 'Batch-only' : 'Open Signup'}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-4 p-5">
                  <div>
                    <p className="text-sm font-semibold text-gray-950">Starter Credit Amount</p>
                    <p className="text-xs text-gray-600">Credits granted when a new user completes verification and profile.</p>
                  </div>
                  <div className="flex items-center gap-2">
                    {[1, 2, 3].map((amt) => (
                      <button
                        key={amt}
                        type="button"
                        onClick={() =>
                          onUpdateFlags(
                            { ...featureFlags, starterCreditAmount: amt },
                            `Updated starterCreditAmount to ${amt}`
                          )
                        }
                        className={`rounded-lg px-3.5 py-1.5 font-mono text-xs font-semibold cursor-pointer ${
                          featureFlags.starterCreditAmount === amt
                            ? 'bg-gray-950 text-white'
                            : 'border border-gray-300 bg-white text-gray-700'
                        }`}
                      >
                        {amt}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-4 p-5">
                  <div>
                    <p className="text-sm font-semibold text-gray-950">2-Minute Bailout Window</p>
                    <p className="text-xs text-gray-600">Shows the &ldquo;Not a fit — End early&rdquo; Seeker button during minutes 0:00–2:00 inside the Call Room.</p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateFlags(
                        { ...featureFlags, enableTwoMinBailout: !featureFlags.enableTwoMinBailout },
                        `Set enableTwoMinBailout=${!featureFlags.enableTwoMinBailout}`
                      )
                    }
                    className={`rounded-lg px-4 py-2 text-xs font-semibold cursor-pointer ${
                      featureFlags.enableTwoMinBailout
                        ? 'bg-emerald-700 text-white'
                        : 'border border-gray-300 bg-white text-gray-800'
                    }`}
                  >
                    {featureFlags.enableTwoMinBailout ? 'Enabled' : 'Disabled'}
                  </button>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
};
