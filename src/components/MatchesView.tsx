import React, { useMemo, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  Clock,
  ExternalLink,
  Link2,
  Plus,
  Search,
  ShieldCheck,
  Video,
  X,
} from 'lucide-react';
import { Avatar } from './Avatar';
import type {
  BookingItem,
  EscrowLedgerEntry,
  FeatureFlags,
  MatchUser,
  UserProfile,
} from '../types/swap15';

interface MatchesViewProps {
  currentUser: UserProfile;
  matches: MatchUser[];
  bookings: BookingItem[];
  ledger: EscrowLedgerEntry[];
  featureFlags: FeatureFlags;
  onToggleLiveWindow: () => void;
  onToggleAuthMethod: (method: 'LinkedIn' | 'Email') => void;
  onAddOffer: (label: string, outcome: string) => void;
  onAddNeed: (label: string) => void;
  onCreateBooking: (booking: Omit<BookingItem, 'id' | 'status'>) => void;
  onAcceptBooking: (bookingId: string) => void;
  onCancelBooking: (bookingId: string, late: boolean) => void;
  onEnterCallRoom: (booking: BookingItem) => void;
  onNotify: (msg: string) => void;
}

const SLOTS_BY_TZ: Record<string, string[]> = {
  'America/Chicago (UTC-6)': ['Today · 2:45 PM CST', 'Today · 3:30 PM CST', 'Tomorrow · 10:15 AM CST', 'Tomorrow · 1:00 PM CST'],
  'America/New_York (UTC-5)': ['Today · 3:45 PM EST', 'Today · 4:30 PM EST', 'Tomorrow · 11:15 AM EST', 'Tomorrow · 2:00 PM EST'],
  'America/Los_Angeles (UTC-8)': ['Today · 12:45 PM PST', 'Today · 1:30 PM PST', 'Tomorrow · 8:15 AM PST', 'Tomorrow · 11:00 AM PST'],
  'Europe/London (UTC+0)': ['Today · 20:45 GMT', 'Tomorrow · 10:00 GMT', 'Tomorrow · 14:30 GMT', 'Tomorrow · 16:15 GMT'],
  'Europe/Berlin (UTC+1)': ['Today · 21:45 CET', 'Tomorrow · 11:00 CET', 'Tomorrow · 15:30 CET', 'Tomorrow · 17:15 CET'],
};

export const MatchesView: React.FC<MatchesViewProps> = ({
  currentUser,
  matches,
  bookings,
  ledger,
  featureFlags,
  onToggleLiveWindow,
  onToggleAuthMethod,
  onAddOffer,
  onAddNeed,
  onCreateBooking,
  onAcceptBooking,
  onCancelBooking,
  onEnterCallRoom,
  onNotify,
}) => {
  const [subTab, setSubTab] = useState<'board' | 'bookings' | 'profile' | 'escrow'>('board');
  const [matchFilter, setMatchFilter] = useState<'all' | 'two-way' | 'one-way' | 'live'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTz, setSelectedTz] = useState(currentUser.timezone);

  // Booking Modal State
  const [bookingTarget, setBookingTarget] = useState<MatchUser | null>(null);
  const [selectedSkill, setSelectedSkill] = useState('');
  const [selectedSlot, setSelectedSlot] = useState('');
  const [agendaText, setAgendaText] = useState('');
  const [attachmentUrl, setAttachmentUrl] = useState('');
  const [bookingError, setBookingError] = useState('');

  // Profile editor state
  const [newOfferLabel, setNewOfferLabel] = useState('');
  const [newOfferOutcome, setNewOfferOutcome] = useState('');
  const [newNeedLabel, setNewNeedLabel] = useState('');

  const filteredMatches = useMemo(() => {
    return matches.filter((m) => {
      if (m.accountStatus === 'banned') return false;
      if (matchFilter === 'two-way' && m.matchType !== 'two-way') return false;
      if (matchFilter === 'one-way' && m.matchType !== 'one-way') return false;
      if (matchFilter === 'live' && !m.availableLiveNow) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const hay = [
          m.name,
          m.role,
          m.matchedOfferLabel,
          ...m.offers.map((o) => `${o.label} ${o.outcome}`),
          ...m.needs,
        ]
          .join(' ')
          .toLowerCase();
        return hay.includes(q);
      }
      return true;
    });
  }, [matches, matchFilter, searchQuery]);

  const openBookingModal = (user: MatchUser) => {
    setBookingTarget(user);
    setSelectedSkill(user.offers.find((o) => !o.hidden)?.label || user.matchedOfferLabel);
    const tzSlots = SLOTS_BY_TZ[selectedTz] || SLOTS_BY_TZ['America/Chicago (UTC-6)'];
    setSelectedSlot(tzSlots[0]);
    setAgendaText('');
    setAttachmentUrl('');
    setBookingError('');
  };

  const handleConfirmBooking = (e: React.FormEvent) => {
    e.preventDefault();
    if (!bookingTarget) return;
    if (currentUser.credits < 1) {
      setBookingError('You need at least 1 available credit to lock in escrow. Teach a 15-min call to earn +1 credit.');
      return;
    }
    if (agendaText.trim().length < 10) {
      setBookingError('Attach a concrete 1-line question so the Helper can pre-check before hitting Accept.');
      return;
    }
    onCreateBooking({
      partnerId: bookingTarget.id,
      partnerName: bookingTarget.name,
      partnerUsername: bookingTarget.username,
      partnerRole: bookingTarget.role,
      partnerAvatar: bookingTarget.avatarUrl,
      partnerInitials: bookingTarget.initials,
      partnerTone: bookingTarget.avatarTone,
      direction: 'outgoing',
      skillLabel: selectedSkill,
      agenda: agendaText.trim(),
      attachmentUrl: attachmentUrl.trim() || 'https://swap15.com/agenda-snippet',
      scheduledLabel: selectedSlot,
      timezone: selectedTz,
      creditsEscrowed: 1,
    });
    setBookingTarget(null);
    setSubTab('bookings');
    onNotify(`1 credit placed in escrow. Request sent to ${bookingTarget.name} for pre-call Accept.`);
  };

  const handleOfferSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (currentUser.offers.length >= 3) {
      onNotify('Maximum 3 "I can help with" skill tags allowed in MVP.');
      return;
    }
    if (!newOfferLabel.trim() || newOfferOutcome.trim().length < 15) {
      onNotify('Write a short tag and a full 1-sentence concrete outcome.');
      return;
    }
    onAddOffer(newOfferLabel.trim(), newOfferOutcome.trim());
    setNewOfferLabel('');
    setNewOfferOutcome('');
  };

  const handleNeedSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (currentUser.needs.length >= 3) {
      onNotify('Maximum 3 "I need help with" tags allowed in MVP.');
      return;
    }
    if (!newNeedLabel.trim()) return;
    onAddNeed(newNeedLabel.trim());
    setNewNeedLabel('');
  };

  return (
    <div className="mx-auto max-w-[1280px] px-4 py-8 sm:px-6 lg:px-8">
      {/* Workspace Header Row — clean surface, zero nested cards */}
      <div className="flex flex-col gap-6 border-b border-gray-200 pb-6 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-xs font-semibold text-blue-700">
            Phase 1 Core MVP · Verified via {currentUser.authMethod}
          </p>
          <h1 className="mt-1 font-display text-3xl font-bold tracking-tight text-gray-950">
            Skill Match Board
          </h1>
          <p className="mt-1.5 text-sm text-gray-600">
            Two-way matches need what you offer. One-way matches offer what you need and are available soon.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-5 border-r border-gray-200 pr-5">
            <div>
              <p className="text-[11px] font-medium text-gray-500">Available Credits</p>
              <p className="font-mono text-lg font-semibold tabular-nums text-gray-950">
                {currentUser.credits}
              </p>
            </div>
            <div>
              <p className="text-[11px] font-medium text-gray-500">In Escrow</p>
              <p className="font-mono text-lg font-semibold tabular-nums text-amber-700">
                {currentUser.escrowHeld}
              </p>
            </div>
            <div>
              <p className="text-[11px] font-medium text-gray-500">Reliability</p>
              <p className="font-mono text-lg font-semibold tabular-nums text-emerald-700">
                {currentUser.showUpScore}%
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onToggleLiveWindow}
            className={`inline-flex items-center gap-2 rounded-lg border px-3.5 py-2 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              currentUser.availableLiveNow
                ? 'border-emerald-700 bg-emerald-700 text-white hover:bg-emerald-800'
                : 'border-gray-300 bg-white text-gray-700 hover:bg-gray-50'
            }`}
          >
            <Clock className="h-3.5 w-3.5" />
            {currentUser.availableLiveNow
              ? 'Live next 30 mins: ON'
              : 'Available for next 30 mins'}
          </button>
        </div>
      </div>

      {/* Sub-navigation tabs */}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
        <div className="inline-flex items-center gap-1 rounded-lg bg-gray-200/70 p-1">
          {[
            { id: 'board', label: 'Matches' },
            { id: 'bookings', label: `Queue (${bookings.filter((b) => b.status === 'awaiting_accept' || b.status === 'confirmed').length})` },
            { id: 'profile', label: 'Skill Profile' },
            { id: 'escrow', label: 'Credit Ledger' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSubTab(tab.id as typeof subTab)}
              className={`rounded-md px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                subTab === tab.id
                  ? 'bg-white text-gray-950 shadow-sm'
                  : 'text-gray-600 hover:text-gray-950'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 text-xs text-gray-600">
          <label htmlFor="tz-select" className="whitespace-nowrap">Timezone:</label>
          <select
            id="tz-select"
            value={selectedTz}
            onChange={(e) => setSelectedTz(e.target.value)}
            className="rounded-md border border-gray-300 bg-white px-2.5 py-1.5 text-xs text-gray-800 focus:border-blue-700 focus:outline-none"
          >
            {Object.keys(SLOTS_BY_TZ).map((tz) => (
              <option key={tz} value={tz}>
                {tz}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* MATCH BOARD TAB */}
      {subTab === 'board' && (
        <div className="mt-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-1 rounded-lg bg-gray-100 p-1">
              {[
                { id: 'all', label: 'All Matches' },
                { id: 'two-way', label: 'Two-Way Matches' },
                { id: 'one-way', label: 'One-Way Matches' },
                { id: 'live', label: 'Live Next 30m' },
              ].map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setMatchFilter(f.id as typeof matchFilter)}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    matchFilter === f.id
                      ? 'bg-white text-gray-950 shadow-sm'
                      : 'text-gray-600 hover:text-gray-950'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <div className="relative w-full sm:w-72">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search skill, role, or person"
                className="w-full rounded-lg border border-gray-300 bg-white py-2 pl-9 pr-3 text-xs text-gray-900 placeholder:text-gray-400 focus:border-blue-700 focus:outline-none"
              />
            </div>
          </div>

          {filteredMatches.length === 0 ? (
            <div className="mt-8 rounded-xl border border-gray-200 bg-white p-10 text-center">
              <p className="font-display text-lg font-semibold text-gray-900">
                No matches found for this filter
              </p>
              <p className="mt-1 text-sm text-gray-600">
                Try clearing your search or switching back to All Matches.
              </p>
              <button
                type="button"
                onClick={() => {
                  setMatchFilter('all');
                  setSearchQuery('');
                }}
                className="mt-4 rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800 cursor-pointer"
              >
                Reset Filters
              </button>
            </div>
          ) : (
            <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
              {filteredMatches.map((person) => {
                const leadOffer = person.offers[0];
                const isVerifiedSkill = leadOffer && leadOffer.verifiedCount >= 3;
                return (
                  <article
                    key={person.id}
                    className="flex flex-col justify-between rounded-xl border border-gray-200 bg-white p-5 transition-colors hover:border-gray-300"
                  >
                    <div>
                      <div className="flex items-start gap-3.5">
                        <Avatar
                          src={person.avatarUrl}
                          alt={person.name}
                          initials={person.initials}
                          toneClass={person.avatarTone}
                          sizeClass="h-12 w-12"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-baseline justify-between gap-2">
                            <h2 className="truncate font-display text-lg font-semibold text-gray-950">
                              {person.name}
                            </h2>
                            <span className="font-mono text-xs font-medium tabular-nums text-emerald-700 shrink-0">
                              {person.showUpScore}% on-time
                            </span>
                          </div>
                          <p className="truncate text-xs text-gray-600">{person.role}</p>
                          <p className="mt-0.5 text-xs text-gray-500">
                            {person.matchType === 'two-way' ? 'Two-way match' : 'One-way match'}
                            {' · '}
                            {person.availableLiveNow ? 'Live next 30m' : person.location}
                          </p>
                        </div>
                      </div>

                      <div className="mt-4 border-t border-gray-100 pt-4">
                        <p className="text-xs font-semibold text-gray-950">
                          {leadOffer?.label}
                          {isVerifiedSkill ? (
                            <span className="ml-2 font-medium text-emerald-700">
                              · Verified Helper ({leadOffer.verifiedCount} Yes)
                            </span>
                          ) : (
                            <span className="ml-2 font-normal text-gray-500">
                              · Unverified ({leadOffer?.verifiedCount ?? 0}/3 Yes)
                            </span>
                          )}
                        </p>
                        <p className="mt-1.5 text-sm leading-relaxed text-gray-600">
                          {leadOffer?.outcome}
                        </p>
                      </div>

                      {person.matchType === 'two-way' && person.matchedNeedLabel && (
                        <p className="mt-3 text-xs text-blue-700">
                          They need help with: {person.matchedNeedLabel}
                        </p>
                      )}

                      <div className="mt-3 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-gray-500">
                        <span>{person.proofLinks.map((l) => l.type).join(' · ')}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">{person.swapsCompleted} swaps</span>
                      </div>
                    </div>

                    <div className="mt-5 flex items-center justify-between gap-3 border-t border-gray-100 pt-4">
                      <span className="truncate text-xs text-gray-500">
                        {person.nextWindow}
                      </span>
                      <button
                        type="button"
                        onClick={() => openBookingModal(person)}
                        className="rounded-lg bg-gray-950 px-3.5 py-2 text-xs font-semibold text-white whitespace-nowrap shrink-0 transition-colors hover:bg-blue-700 cursor-pointer"
                      >
                        Book 15 min
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* BOOKINGS & PRE-CHECK QUEUE TAB */}
      {subTab === 'bookings' && (
        <div className="mt-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-200 pb-3 text-xs text-gray-600">
            <span>
              Cancellation rule: Seeker cancels &lt;2h out or ghosts → Helper keeps credit. Helper ghosts → Seeker refunded + 1 Reputation Strike.
            </span>
          </div>

          {bookings.map((bk) => (
            <div
              key={bk.id}
              className="flex flex-col justify-between gap-5 rounded-xl border border-gray-200 bg-white p-5 lg:flex-row lg:items-center"
            >
              <div className="flex items-start gap-4 min-w-0">
                <Avatar
                  src={bk.partnerAvatar}
                  alt={bk.partnerName}
                  initials={bk.partnerInitials}
                  toneClass={bk.partnerTone}
                  sizeClass="h-11 w-11"
                />
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-x-2 text-xs text-gray-500">
                    <span className="font-semibold text-gray-950 text-sm">{bk.partnerName}</span>
                    <span>·</span>
                    <span>{bk.direction === 'outgoing' ? 'You are Seeker' : 'You are Helper'}</span>
                    <span>·</span>
                    <span className="font-mono tabular-nums">{bk.scheduledLabel}</span>
                    <span>·</span>
                    <span
                      className={
                        bk.status === 'confirmed'
                          ? 'font-semibold text-emerald-700'
                          : bk.status === 'awaiting_accept'
                          ? 'font-semibold text-amber-700'
                          : bk.status === 'completed'
                          ? 'font-semibold text-blue-700'
                          : 'font-semibold text-red-700'
                      }
                    >
                      {bk.status === 'confirmed' && 'Confirmed · Ready to join'}
                      {bk.status === 'awaiting_accept' && 'Awaiting Helper Accept'}
                      {bk.status === 'completed' && `Completed (${bk.verificationOutcome ?? 'verified'})`}
                      {bk.status === 'bailed' && 'Ended early (2-min bailout · 0 credits)'}
                      {bk.status === 'cancelled_late' && 'Cancelled <2h (Helper kept credit)'}
                      {bk.status === 'helper_ghost' && 'Helper no-show (Refunded + 1 strike)'}
                    </span>
                  </div>
                  <p className="mt-1 text-sm font-medium text-gray-900">Topic: {bk.skillLabel}</p>
                  <p className="mt-1 text-sm text-gray-600">{bk.agenda}</p>
                  <p className="mt-1.5 inline-flex items-center gap-1.5 font-mono text-xs text-gray-500">
                    <Link2 className="h-3.5 w-3.5" />
                    {bk.attachmentUrl}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {bk.status === 'awaiting_accept' && bk.direction === 'incoming' && (
                  <button
                    type="button"
                    onClick={() => onAcceptBooking(bk.id)}
                    className="rounded-lg bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white whitespace-nowrap hover:bg-emerald-800 cursor-pointer"
                  >
                    Accept Agenda
                  </button>
                )}
                {(bk.status === 'confirmed' || bk.status === 'awaiting_accept') && (
                  <>
                    <button
                      type="button"
                      onClick={() => onEnterCallRoom(bk)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-3.5 py-2 text-xs font-semibold text-white whitespace-nowrap hover:bg-blue-800 cursor-pointer"
                    >
                      <Video className="h-3.5 w-3.5" />
                      Join 15m Room
                    </button>
                    <button
                      type="button"
                      onClick={() => onCancelBooking(bk.id, true)}
                      className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-xs font-medium text-gray-700 whitespace-nowrap hover:bg-gray-50 cursor-pointer"
                    >
                      Simulate &lt;2h Cancel
                    </button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* CONCRETE SKILL PROFILE TAB */}
      {subTab === 'profile' && (
        <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-7">
            <div className="rounded-xl border border-gray-200 bg-white p-6">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-gray-100 pb-4">
                <div>
                  <h2 className="font-display text-xl font-semibold text-gray-950">
                    I can help with ({currentUser.offers.length}/3)
                  </h2>
                  <p className="mt-1 text-xs text-gray-600">
                    Every offer requires a 1-sentence concrete outcome—not a vague label like &ldquo;Marketing expert.&rdquo; 3 distinct &ldquo;Yes, completely&rdquo; ratings unlock Verified Helper.
                  </p>
                </div>
              </div>

              <div className="mt-4 divide-y divide-gray-100">
                {currentUser.offers.map((offer) => (
                  <div key={offer.id} className="py-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-sm font-semibold text-gray-950">{offer.label}</p>
                      <span
                        className={`font-mono text-xs tabular-nums ${
                          offer.verifiedCount >= 3
                            ? 'font-semibold text-emerald-700'
                            : 'text-gray-500'
                        }`}
                      >
                        {offer.verifiedCount >= 3
                          ? `Verified Helper — ${offer.label} (${offer.verifiedCount} Yes)`
                          : `Unverified · ${offer.verifiedCount}/3 confirmations`}
                      </span>
                    </div>
                    <p className="mt-1 text-sm text-gray-600">{offer.outcome}</p>
                  </div>
                ))}
              </div>

              {currentUser.offers.length < 3 && (
                <form onSubmit={handleOfferSubmit} className="mt-4 space-y-3 border-t border-gray-200 pt-4">
                  <input
                    type="text"
                    value={newOfferLabel}
                    onChange={(e) => setNewOfferLabel(e.target.value)}
                    placeholder="Skill tag (e.g. Landing page hero critique)"
                    className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm focus:border-blue-700 focus:outline-none"
                  />
                  <input
                    type="text"
                    value={newOfferOutcome}
                    onChange={(e) => setNewOfferOutcome(e.target.value)}
                    placeholder="1-sentence concrete outcome you'll deliver in 15 minutes"
                    className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm focus:border-blue-700 focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 rounded-lg bg-gray-950 px-4 py-2 text-xs font-semibold text-white hover:bg-gray-800 cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add Skill Offer
                  </button>
                </form>
              )}
            </div>

            <div className="rounded-xl border border-gray-200 bg-white p-6">
              <h2 className="font-display text-xl font-semibold text-gray-950">
                I need help with ({currentUser.needs.length}/3)
              </h2>
              <ul className="mt-4 divide-y divide-gray-100">
                {currentUser.needs.map((need) => (
                  <li key={need} className="flex items-center justify-between py-2.5 text-sm text-gray-800">
                    <span>{need}</span>
                    <span className="text-xs text-gray-400">Active match request</span>
                  </li>
                ))}
              </ul>
              {currentUser.needs.length < 3 && (
                <form onSubmit={handleNeedSubmit} className="mt-3 flex gap-2">
                  <input
                    type="text"
                    value={newNeedLabel}
                    onChange={(e) => setNewNeedLabel(e.target.value)}
                    placeholder="Add a concrete topic you're stuck on"
                    className="flex-1 rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-700 focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="rounded-lg bg-gray-950 px-4 py-2 text-xs font-semibold text-white hover:bg-gray-800 cursor-pointer"
                  >
                    Add
                  </button>
                </form>
              )}
            </div>
          </div>

          <div className="space-y-6 lg:col-span-5">
            <div className="rounded-xl border border-gray-200 bg-white p-6">
              <div className="flex items-center gap-2 text-sm font-semibold text-gray-950">
                <ShieldCheck className="h-4 w-4 text-blue-700" />
                Auth &amp; Verification Gate
              </div>
              <p className="mt-2 text-sm text-gray-600">
                {featureFlags.requireLinkedInOrEmailGate
                  ? 'Email or LinkedIn verification is required before accessing starter credits (prevents burner accounts).'
                  : 'Verification gate currently relaxed by feature flag.'}
              </p>
              <div className="mt-4 flex gap-2">
                {(['LinkedIn', 'Email'] as const).map((method) => (
                  <button
                    key={method}
                    type="button"
                    onClick={() => onToggleAuthMethod(method)}
                    className={`flex-1 rounded-lg border px-3 py-2 text-xs font-semibold cursor-pointer ${
                      currentUser.authMethod === method
                        ? 'border-blue-700 bg-blue-50 text-blue-800'
                        : 'border-gray-300 bg-white text-gray-700 hover:bg-gray-50'
                    }`}
                  >
                    {currentUser.authMethod === method ? `Verified via ${method}` : `Switch to ${method}`}
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-xl border border-gray-200 bg-white p-6">
              <h3 className="text-sm font-semibold text-gray-950">Optional proof links</h3>
              <p className="mt-1 text-xs text-gray-600">
                Subtle proof badges appear on match cards when added.
              </p>
              <ul className="mt-4 divide-y divide-gray-100">
                {currentUser.proofLinks.map((pl) => (
                  <li key={pl.type} className="flex items-center justify-between py-2.5 text-sm">
                    <span className="font-medium text-gray-900">{pl.type}</span>
                    <span className="inline-flex items-center gap-1 font-mono text-xs text-gray-500">
                      {pl.url.replace('https://', '')}
                      <ExternalLink className="h-3 w-3" />
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* ESCROW CREDIT LEDGER TAB */}
      {subTab === 'escrow' && (
        <div className="mt-6 rounded-xl border border-gray-200 bg-white overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-gray-200 px-6 py-4">
            <div>
              <h2 className="font-display text-lg font-semibold text-gray-950">
                Credit Loop &amp; Escrow History
              </h2>
              <p className="text-xs text-gray-600">
                Teaching earns +1 credit. Booking locks 1 credit in escrow until post-call verification passes Yes or Partially.
              </p>
            </div>
            <div className="text-right">
              <p className="text-xs text-gray-500">Current Balance</p>
              <p className="font-mono text-xl font-semibold tabular-nums text-gray-950">
                {currentUser.credits} Credits · {currentUser.escrowHeld} in escrow
              </p>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-gray-200 bg-[#f8f9fa] text-xs font-semibold text-gray-600">
                <tr>
                  <th className="px-6 py-3">Timestamp</th>
                  <th className="px-6 py-3">Event</th>
                  <th className="px-6 py-3">Details</th>
                  <th className="px-6 py-3 text-right">Delta</th>
                  <th className="px-6 py-3 text-right">Balance</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {ledger.filter((e) => e.userId === 'u_me').map((entry) => (
                  <tr key={entry.id} className="hover:bg-gray-50">
                    <td className="px-6 py-3 font-mono text-xs tabular-nums text-gray-500 whitespace-nowrap">
                      {entry.timestamp}
                    </td>
                    <td className="px-6 py-3 font-medium text-gray-900 whitespace-nowrap capitalize">
                      {entry.type.replace('_', ' ')}
                    </td>
                    <td className="px-6 py-3 text-gray-600">{entry.note}</td>
                    <td
                      className={`px-6 py-3 text-right font-mono text-xs font-semibold tabular-nums whitespace-nowrap ${
                        entry.delta >= 0 ? 'text-emerald-700' : 'text-amber-700'
                      }`}
                    >
                      {entry.delta > 0 ? `+${entry.delta}` : entry.delta}
                    </td>
                    <td className="px-6 py-3 text-right font-mono text-xs tabular-nums text-gray-900 whitespace-nowrap">
                      {entry.balanceAfter}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* BOOKING & 1-LINE AGENDA MODAL */}
      {bookingTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="book-modal-title"
        >
          <div className="w-full max-w-lg rounded-xl border border-gray-200 bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between gap-4 border-b border-gray-100 pb-4">
              <div className="flex items-center gap-3">
                <Avatar
                  src={bookingTarget.avatarUrl}
                  alt={bookingTarget.name}
                  initials={bookingTarget.initials}
                  toneClass={bookingTarget.avatarTone}
                />
                <div>
                  <h2 id="book-modal-title" className="font-display text-lg font-bold text-gray-950">
                    Book 15 mins with {bookingTarget.name}
                  </h2>
                  <p className="text-xs text-gray-500">
                    {bookingTarget.showUpScore}% on-time · 1 Credit held in escrow
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setBookingTarget(null)}
                aria-label="Close booking modal"
                className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-700 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleConfirmBooking} className="mt-5 space-y-4">
              <div>
                <label className="block text-xs font-medium text-gray-700">
                  Skill topic
                </label>
                <select
                  value={selectedSkill}
                  onChange={(e) => setSelectedSkill(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:border-blue-700 focus:outline-none"
                >
                  {bookingTarget.offers
                    .filter((o) => !o.hidden)
                    .map((offer) => (
                      <option key={offer.id} value={offer.label}>
                        {offer.label} ({offer.verifiedCount >= 3 ? 'Verified Helper' : 'Unverified'})
                      </option>
                    ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-700">
                  Pick a 15-minute slot ({selectedTz})
                </label>
                <div className="mt-1.5 grid grid-cols-2 gap-2">
                  {(SLOTS_BY_TZ[selectedTz] || SLOTS_BY_TZ['America/Chicago (UTC-6)']).map((slot) => (
                    <button
                      key={slot}
                      type="button"
                      onClick={() => setSelectedSlot(slot)}
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium text-left cursor-pointer ${
                        selectedSlot === slot
                          ? 'border-blue-700 bg-blue-50 text-blue-800'
                          : 'border-gray-200 bg-white text-gray-700 hover:bg-gray-50'
                      }`}
                    >
                      <Calendar className="h-3.5 w-3.5 shrink-0" />
                      <span className="truncate">{slot}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label htmlFor="bk-agenda" className="block text-xs font-medium text-gray-700">
                  1-line agenda (Helper must hit Accept before call unlocks)
                </label>
                <textarea
                  id="bk-agenda"
                  rows={2}
                  value={agendaText}
                  onChange={(e) => setAgendaText(e.target.value)}
                  placeholder="Specific question to solve in 15 mins (e.g. Review my SaaS hero hierarchy for mobile scroll depth)"
                  className="mt-1.5 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-700 focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="bk-link" className="block text-xs font-medium text-gray-700">
                  Attachment link (Figma frame, code snippet, resume)
                </label>
                <input
                  id="bk-link"
                  type="url"
                  value={attachmentUrl}
                  onChange={(e) => setAttachmentUrl(e.target.value)}
                  placeholder="https://figma.com/file/..."
                  className="mt-1.5 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-700 focus:outline-none"
                />
              </div>

              {bookingError && (
                <p role="alert" className="text-xs font-medium text-red-700">
                  {bookingError}
                </p>
              )}

              <div className="flex items-center justify-between gap-3 border-t border-gray-100 pt-4">
                <span className="inline-flex items-center gap-1.5 text-xs text-gray-500">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-700" />
                  1 Credit held in escrow until Yes/Partially
                </span>
                <button
                  type="submit"
                  className="rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white whitespace-nowrap hover:bg-blue-800 cursor-pointer"
                >
                  Send Pre-Check Request
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
