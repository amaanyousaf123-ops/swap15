import React, { useRef, useState } from 'react';
import { ArrowRight, Check, Copy, Link2, ShieldCheck } from 'lucide-react';
import {
  HERO_IMAGE,
  PRD_FUTURE_SCOPE,
  PRD_KPI_TARGETS,
  PRD_OUT_OF_SCOPE,
  PRD_PIGGYBACK_CHANNELS,
  PRD_PROBLEM_STATEMENTS,
  TOP_REQUESTED_SKILLS,
  TRUST_GUARDRAIL_CHAIN,
} from '../data/seedData';
import type { FeatureFlags, WaitlistSubmission } from '../types/swap15';

interface WaitlistViewProps {
  waitlistCount: number;
  featureFlags: FeatureFlags;
  onAddSubmission: (entry: Omit<WaitlistSubmission, 'id' | 'status' | 'submittedAt' | 'referrals'>) => void;
  onOpenMatches: () => void;
  onOpenSocial: () => void;
  onOpenAdmin: () => void;
  onNotify: (msg: string) => void;
}

export const WaitlistView: React.FC<WaitlistViewProps> = ({
  waitlistCount,
  featureFlags,
  onAddSubmission,
  onOpenMatches,
  onOpenSocial,
  onOpenAdmin,
  onNotify,
}) => {
  const formRef = useRef<HTMLDivElement>(null);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [canHelp, setCanHelp] = useState('');
  const [needsHelp, setNeedsHelp] = useState('');
  const [timezone, setTimezone] = useState('UTC-5 (EST)');
  const [windowTime, setWindowTime] = useState('Weekdays 12:00 – 15:00');
  const [error, setError] = useState('');
  const [submittedCode, setSubmittedCode] = useState<string | null>(null);
  const [simulatedInvites, setSimulatedInvites] = useState(0);
  const [copiedRef, setCopiedRef] = useState(false);

  const batchCap = 50;
  const pct = Math.min(100, Math.round((waitlistCount / batchCap) * 100));

  const scrollToForm = () => {
    formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (featureFlags.pauseNewSignups) {
      setError('New signups are temporarily paused by operations. Explore the live MVP workspace instead.');
      return;
    }
    if (!name.trim() || !email.trim() || !email.includes('@')) {
      setError('Please enter your name and a valid email address.');
      return;
    }
    if (canHelp.trim().length < 10) {
      setError('Describe one concrete skill outcome you can help with in 15 minutes (at least 10 characters).');
      return;
    }
    if (needsHelp.trim().length < 8) {
      setError('Add one specific thing you need help with right now.');
      return;
    }
    setError('');
    onAddSubmission({
      name: name.trim(),
      email: email.trim(),
      canHelp: canHelp.trim(),
      needsHelp: needsHelp.trim(),
      timezone,
      window: windowTime,
      source: 'Direct Waitlist',
    });
    const slug = name.trim().toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 10) || 'member';
    setSubmittedCode(`${slug}-b1`);
    onNotify('Added to Batch 1 waitlist. Share your referral link to skip the line.');
  };

  const referralUrl = `https://swap15.com/invite/${submittedCode ?? 'alex-b1'}`;

  const copyReferral = async () => {
    try {
      await navigator.clipboard.writeText(referralUrl);
    } catch {
      // clipboard blocked in sandbox
    }
    setCopiedRef(true);
    onNotify('Referral link copied.');
    setTimeout(() => setCopiedRef(false), 1800);
  };

  return (
    <div className="bg-[#f8f9fa]">
      {/* Hero Split — Balanced 2-Column */}
      <section className="mx-auto max-w-[1280px] px-4 pt-10 pb-10 sm:px-6 lg:px-8 lg:pt-14">
        <div className="grid grid-cols-1 items-stretch gap-8 lg:grid-cols-12 lg:gap-12">
          <div className="flex flex-col justify-center lg:col-span-6">
            <p className="text-sm font-medium text-blue-700">
              Phase 0 · Match-Ready Waitlist · Batch 1 ({waitlistCount}/{batchCap} seats)
            </p>
            <h1 className="headline-balance mt-4 font-display text-[clamp(2.25rem,4vw,3.4rem)] font-bold leading-[1.08] tracking-tight text-gray-950">
              Give 15 minutes of what you know. Get 15 minutes of what you don&apos;t.
            </h1>
            <p className="mt-5 max-w-[54ch] text-base leading-relaxed text-gray-600 sm:text-lg">
              No money. No awkward cold DMs. Hard 15-minute cutoff. Trade focused live audio/video micro-mentorship with a time-credit system built to stop skill bluffing.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={scrollToForm}
                className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-5 py-3 text-sm font-semibold text-white whitespace-nowrap shrink-0 transition-colors hover:bg-blue-800 cursor-pointer"
              >
                Claim Batch 1 Spot
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={onOpenMatches}
                className="inline-flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-5 py-3 text-sm font-medium text-gray-900 whitespace-nowrap shrink-0 transition-colors hover:border-gray-400 hover:bg-gray-50 cursor-pointer"
              >
                Explore MVP Match Board
              </button>
            </div>

            <div className="mt-7 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-gray-500">
              <span>Phase 1 Niche: Web Developers</span>
              <span aria-hidden="true">·</span>
              <span>UI/UX Designers</span>
              <span aria-hidden="true">·</span>
              <span>Freelancers</span>
              <span aria-hidden="true">·</span>
              <span>University Grads</span>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="relative h-full min-h-[280px] overflow-hidden rounded-xl border border-gray-200 bg-gray-100">
              <img
                src={HERO_IMAGE}
                alt="Focused 15-minute live skill barter video call at a minimalist desk"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover object-center"
              />
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent p-5 sm:p-6">
                <p className="font-mono text-xs tabular-nums text-white/90">
                  13:00 warning chime · 15:00 hard auto-close · 2-min Seeker bailout
                </p>
                <p className="mt-1 text-sm font-medium text-white">
                  Built for concrete outcomes like debugging CSS Grid, roasting a resume, or pricing a proposal.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Full-Width Batch 1 Social Counter & Top Requested Skills Strip */}
        <div className="mt-8 grid grid-cols-1 gap-px overflow-hidden rounded-xl border border-gray-200 bg-gray-200 sm:grid-cols-2 lg:grid-cols-4">
          <div className="bg-white p-5">
            <p className="text-xs font-medium text-gray-500">Batch 1 Signup Progress</p>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="font-mono text-2xl font-semibold tabular-nums text-gray-950">
                {waitlistCount} / {batchCap}
              </span>
              <span className="font-mono text-xs tabular-nums text-emerald-700">{pct}% filled</span>
            </div>
            <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-gray-100">
              <div
                className="h-full rounded-full bg-blue-700 transition-all duration-300"
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>
          <div className="bg-white p-5">
            <p className="text-xs font-medium text-gray-500">Starter Credit Guarantee</p>
            <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-gray-950">
              {featureFlags.starterCreditAmount} Credit
            </p>
            <p className="mt-1 text-xs text-gray-600">Unlocked after Email or LinkedIn check</p>
          </div>
          <div className="bg-white p-5">
            <p className="text-xs font-medium text-gray-500">Call Cutoff Policy</p>
            <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-gray-950">
              15:00 Max
            </p>
            <p className="mt-1 text-xs text-gray-600">Warning at 13:00 · Auto-close at 15:00</p>
          </div>
          <div className="bg-white p-5">
            <p className="text-xs font-medium text-gray-500">Top Requested Skills</p>
            <p className="mt-2 text-sm font-semibold text-gray-950">
              {TOP_REQUESTED_SKILLS[0].label}
            </p>
            <p className="mt-1 text-xs text-gray-600">
              {TOP_REQUESTED_SKILLS[1].label} · {TOP_REQUESTED_SKILLS[2].label}
            </p>
          </div>
        </div>
      </section>

      {/* 3-Question Intake Form + Skip the Line Referral Loop */}
      <section ref={formRef} className="border-y border-gray-200 bg-white">
        <div className="mx-auto max-w-[1280px] px-4 py-14 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-12">
            <div className="lg:col-span-5">
              <p className="text-xs font-semibold text-blue-700">Batch 1 Pre-Launch Intake</p>
              <h2 className="headline-balance mt-2 font-display text-3xl font-bold tracking-tight text-gray-950">
                Three concrete questions before Batch 2 opens
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-gray-600">
                We open to the first 50 pre-matched users first, manually confirming their top 3 matches before opening Batch 2. Every profile starts with a real skill offer and an immediate problem to solve.
              </p>

              <div className="mt-8 border-t border-gray-200 pt-6">
                <h3 className="text-sm font-semibold text-gray-950">Top requested Batch 1 skills</h3>
                <ul className="mt-4 divide-y divide-gray-100">
                  {TOP_REQUESTED_SKILLS.map((skill) => (
                    <li key={skill.label} className="flex items-center justify-between py-2.5 text-sm">
                      <span className="text-gray-700">{skill.label}</span>
                      <span className="font-mono text-xs tabular-nums text-gray-500">
                        {skill.count} requests
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="lg:col-span-7">
              <div className="rounded-xl border border-gray-200 bg-[#f8f9fa] p-6 sm:p-8">
                {!submittedCode ? (
                  <form onSubmit={handleSubmit} className="space-y-5" noValidate>
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <label htmlFor="wl-name" className="block text-xs font-medium text-gray-700">
                          Full name
                        </label>
                        <input
                          id="wl-name"
                          type="text"
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                          placeholder="e.g. Jordan Rivera"
                          className="mt-1.5 w-full rounded-lg border border-gray-300 bg-white px-3.5 py-2.5 text-sm text-gray-900 placeholder:text-gray-400 focus:border-blue-700 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label htmlFor="wl-email" className="block text-xs font-medium text-gray-700">
                          Work or personal email
                        </label>
                        <input
                          id="wl-email"
                          type="email"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="jordan@studio.com"
                          className="mt-1.5 w-full rounded-lg border border-gray-300 bg-white px-3.5 py-2.5 text-sm text-gray-900 placeholder:text-gray-400 focus:border-blue-700 focus:outline-none"
                        />
                      </div>
                    </div>

                    <div>
                      <label htmlFor="wl-help" className="block text-xs font-medium text-gray-700">
                        01. One specific skill you can help with in 15 minutes
                      </label>
                      <input
                        id="wl-help"
                        type="text"
                        value={canHelp}
                        onChange={(e) => setCanHelp(e.target.value)}
                        placeholder="I'll find 3 conversion leaks on your landing page hero"
                        className="mt-1.5 w-full rounded-lg border border-gray-300 bg-white px-3.5 py-2.5 text-sm text-gray-900 placeholder:text-gray-400 focus:border-blue-700 focus:outline-none"
                      />
                    </div>

                    <div>
                      <label htmlFor="wl-need" className="block text-xs font-medium text-gray-700">
                        02. One thing you need help with right now
                      </label>
                      <input
                        id="wl-need"
                        type="text"
                        value={needsHelp}
                        onChange={(e) => setNeedsHelp(e.target.value)}
                        placeholder="Fixing a responsive CSS grid bug on Safari mobile"
                        className="mt-1.5 w-full rounded-lg border border-gray-300 bg-white px-3.5 py-2.5 text-sm text-gray-900 placeholder:text-gray-400 focus:border-blue-700 focus:outline-none"
                      />
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <label htmlFor="wl-tz" className="block text-xs font-medium text-gray-700">
                          03. Timezone
                        </label>
                        <select
                          id="wl-tz"
                          value={timezone}
                          onChange={(e) => setTimezone(e.target.value)}
                          className="mt-1.5 w-full rounded-lg border border-gray-300 bg-white px-3.5 py-2.5 text-sm text-gray-900 focus:border-blue-700 focus:outline-none"
                        >
                          <option>UTC-8 (PST)</option>
                          <option>UTC-6 (CST)</option>
                          <option>UTC-5 (EST)</option>
                          <option>UTC+0 (GMT)</option>
                          <option>UTC+1 (CET)</option>
                          <option>UTC+5:30 (IST)</option>
                          <option>UTC+8 (SGT)</option>
                        </select>
                      </div>
                      <div>
                        <label htmlFor="wl-win" className="block text-xs font-medium text-gray-700">
                          Best availability window
                        </label>
                        <input
                          id="wl-win"
                          type="text"
                          value={windowTime}
                          onChange={(e) => setWindowTime(e.target.value)}
                          placeholder="Weekdays 12:00 – 15:00"
                          className="mt-1.5 w-full rounded-lg border border-gray-300 bg-white px-3.5 py-2.5 text-sm text-gray-900 placeholder:text-gray-400 focus:border-blue-700 focus:outline-none"
                        />
                      </div>
                    </div>

                    {error && (
                      <p role="alert" className="text-sm font-medium text-red-700">
                        {error}
                      </p>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
                      <p className="text-xs text-gray-500">
                        Zero spam · Email or LinkedIn verification unlocks 1 Starter Credit.
                      </p>
                      <button
                        type="submit"
                        className="rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white whitespace-nowrap shrink-0 transition-colors hover:bg-blue-800 cursor-pointer"
                      >
                        Reserve Batch 1 Seat
                      </button>
                    </div>
                  </form>
                ) : (
                  <div className="space-y-5">
                    <div className="flex items-start gap-3">
                      <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-800">
                        <Check className="h-4 w-4" />
                      </div>
                      <div>
                        <h3 className="font-display text-xl font-bold text-gray-950">
                          You&apos;re in the Batch 1 queue
                        </h3>
                        <p className="mt-1 text-sm text-gray-600">
                          Your intake is now visible in the Admin Waitlist &amp; Batch Manager. We&apos;ll pair your top 3 matches before sending your invite.
                        </p>
                      </div>
                    </div>

                    <div className="border-t border-gray-200 pt-5">
                      <p className="text-xs font-semibold text-gray-900">
                        &ldquo;Skip the Line&rdquo; Referral Loop
                      </p>
                      <p className="mt-1 text-sm text-gray-600">
                        Inviting 1 friend with a real skill unlocks priority access to Batch 1.
                      </p>

                      <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                        <div className="flex flex-1 items-center gap-2 rounded-lg border border-gray-300 bg-white px-3 py-2 font-mono text-xs text-gray-800 overflow-hidden">
                          <Link2 className="h-3.5 w-3.5 shrink-0 text-gray-400" />
                          <span className="truncate">{referralUrl}</span>
                        </div>
                        <button
                          type="button"
                          onClick={copyReferral}
                          className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-gray-900 px-4 py-2 text-xs font-medium text-white whitespace-nowrap shrink-0 hover:bg-gray-800 cursor-pointer"
                        >
                          {copiedRef ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                          {copiedRef ? 'Copied' : 'Copy Link'}
                        </button>
                      </div>

                      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-xs">
                        <span className="font-mono tabular-nums text-gray-600">
                          Priority referrals: {simulatedInvites} / 1 required {simulatedInvites >= 1 ? '· Priority Unlocked' : ''}
                        </span>
                        <div className="flex items-center gap-3">
                          <button
                            type="button"
                            onClick={() => {
                              setSimulatedInvites((v) => v + 1);
                              onNotify('Friend joined with a verified skill — Batch 1 priority unlocked.');
                            }}
                            className="font-medium text-blue-700 hover:underline cursor-pointer"
                          >
                            Simulate 1 friend signup
                          </button>
                          <button
                            type="button"
                            onClick={() => setSubmittedCode(null)}
                            className="text-gray-500 hover:text-gray-800 cursor-pointer"
                          >
                            Submit another
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Problem Statement & Anti-Bluffer Safeguards */}
      <section className="mx-auto max-w-[1280px] px-4 py-14 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold text-blue-700">Why Swap15 Exists</p>
          <h2 className="headline-balance mt-2 font-display text-3xl font-bold tracking-tight text-gray-950">
            Four problems broken by traditional mentorship and cold networking
          </h2>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-px overflow-hidden rounded-xl border border-gray-200 bg-gray-200 md:grid-cols-2 lg:grid-cols-4">
          {PRD_PROBLEM_STATEMENTS.map((item) => (
            <div key={item.index} className="bg-white p-6">
              <p className="font-mono text-xs tabular-nums text-gray-400">{item.index}.</p>
              <h3 className="mt-2 font-display text-lg font-semibold text-gray-950">{item.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-gray-600">{item.detail}</p>
            </div>
          ))}
        </div>

        {/* Layered Anti-Bluffer System */}
        <div className="mt-12 rounded-xl border border-gray-200 bg-white p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <ShieldCheck className="h-5 w-5 text-blue-700 shrink-0" />
              <h3 className="font-display text-xl font-semibold text-gray-950">
                Layered Anti-Bluffer Quality Chain
              </h3>
            </div>
            <p className="text-xs text-gray-500">
              In-call Report / Block control always available inside the room
            </p>
          </div>

          <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
            {TRUST_GUARDRAIL_CHAIN.map((step, idx) => (
              <div key={step} className="border-t border-gray-200 pt-3">
                <span className="font-mono text-xs tabular-nums text-gray-400">0{idx + 1}</span>
                <p className="mt-1 text-sm font-medium text-gray-900">{step}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Go-To-Market Piggyback Channels & KPI Targets */}
      <section className="border-t border-gray-200 bg-white">
        <div className="mx-auto max-w-[1280px] px-4 py-14 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <p className="text-xs font-semibold text-blue-700">Traffic Acquisition</p>
              <h2 className="headline-balance mt-2 font-display text-2xl font-bold tracking-tight text-gray-950">
                Piggyback channels pulling warm help seekers
              </h2>
              <ul className="mt-6 divide-y divide-gray-200 border-t border-b border-gray-200">
                {PRD_PIGGYBACK_CHANNELS.map((ch) => (
                  <li key={ch.channel} className="py-4">
                    <p className="text-sm font-semibold text-gray-950">{ch.channel}</p>
                    <p className="mt-1 text-sm text-gray-600">{ch.detail}</p>
                  </li>
                ))}
              </ul>

              <div className="mt-8">
                <h3 className="text-sm font-semibold text-gray-950">Out of scope for v1</h3>
                <ul className="mt-3 space-y-2 text-sm text-gray-600">
                  {PRD_OUT_OF_SCOPE.map((item) => (
                    <li key={item} className="flex gap-2">
                      <span className="text-gray-400">—</span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="lg:col-span-7">
              <p className="text-xs font-semibold text-blue-700">Success Metrics</p>
              <h2 className="headline-balance mt-2 font-display text-2xl font-bold tracking-tight text-gray-950">
                Target KPIs from waitlist validation to viral share
              </h2>
              <div className="mt-6 overflow-x-auto rounded-xl border border-gray-200">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-gray-200 bg-[#f8f9fa] text-xs font-semibold text-gray-600">
                    <tr>
                      <th className="px-4 py-3">Stage</th>
                      <th className="px-4 py-3">Metric</th>
                      <th className="px-4 py-3 text-right">Target</th>
                      <th className="px-4 py-3 text-right">Preview</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 bg-white">
                    {PRD_KPI_TARGETS.map((row) => (
                      <tr key={row.stage} className="hover:bg-gray-50">
                        <td className="px-4 py-3 font-medium text-gray-950 whitespace-nowrap">{row.stage}</td>
                        <td className="px-4 py-3 text-gray-600">{row.metric}</td>
                        <td className="px-4 py-3 text-right font-mono text-xs tabular-nums text-gray-700 whitespace-nowrap">
                          {row.target}
                        </td>
                        <td className="px-4 py-3 text-right font-mono text-xs tabular-nums text-emerald-700 whitespace-nowrap">
                          {row.stage === 'Waitlist' ? `${waitlistCount} / 50 (21%)` : row.current}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-3">
                {PRD_FUTURE_SCOPE.map((item) => (
                  <div key={item.title} className="border-t border-gray-200 pt-4">
                    <p className="text-xs font-medium text-gray-500">Post-PMF Scope</p>
                    <h3 className="mt-1 text-sm font-semibold text-gray-950">{item.title}</h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-gray-600">{item.detail}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Quiet Footer */}
      <footer className="border-t border-gray-200 bg-[#f8f9fa]">
        <div className="mx-auto flex max-w-[1280px] flex-col items-start justify-between gap-4 px-4 py-8 sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <div className="text-sm text-gray-500">
            <span className="font-display font-semibold text-gray-900">Swap15</span> · 15-Minute Skill Barter · Master Blueprint v2.0 UI/UX Concept
          </div>
          <div className="flex flex-wrap items-center gap-5 text-xs font-medium text-gray-600">
            <button type="button" onClick={onOpenMatches} className="hover:text-gray-950 cursor-pointer">
              Phase 1 MVP
            </button>
            <button type="button" onClick={onOpenSocial} className="hover:text-gray-950 cursor-pointer">
              Phase 2 Social Loops
            </button>
            <button type="button" onClick={onOpenAdmin} className="hover:text-gray-950 cursor-pointer">
              Super Admin (/admin)
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
};
