import { useEffect, useState } from 'react';
import { TopNav } from './components/TopNav';
import { WaitlistView } from './components/WaitlistView';
import { MatchesView } from './components/MatchesView';
import { CallRoomView } from './components/CallRoomView';
import { SocialView } from './components/SocialView';
import { AdminView } from './components/AdminView';
import {
  AVATAR_ELENA,
  INITIAL_AUDIT_LOG,
  INITIAL_BOOKINGS,
  INITIAL_CURRENT_USER,
  INITIAL_FEATURE_FLAGS,
  INITIAL_LEDGER,
  INITIAL_MATCHES,
  INITIAL_RECAP_DRAFT,
  INITIAL_REPORTS,
  INITIAL_WAITLIST,
} from './data/seedData';
import type {
  ActiveCallSession,
  ActiveView,
  AuditLogEntry,
  BookingItem,
  EscrowLedgerEntry,
  FeatureFlags,
  MatchUser,
  ModerationReport,
  RecapDraft,
  UserProfile,
  WaitlistSubmission,
} from './types/swap15';

const STORAGE_KEY = 'swap15_ui_concept_state_v1';

interface PersistedState {
  currentUser: UserProfile;
  matches: MatchUser[];
  bookings: BookingItem[];
  ledger: EscrowLedgerEntry[];
  waitlist: WaitlistSubmission[];
  waitlistCount: number;
  reports: ModerationReport[];
  auditLog: AuditLogEntry[];
  featureFlags: FeatureFlags;
  recapDraft: RecapDraft;
}

function loadState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      return JSON.parse(raw) as PersistedState;
    }
  } catch {
    // ignore corrupted storage
  }
  return {
    currentUser: INITIAL_CURRENT_USER,
    matches: INITIAL_MATCHES,
    bookings: INITIAL_BOOKINGS,
    ledger: INITIAL_LEDGER,
    waitlist: INITIAL_WAITLIST,
    waitlistCount: 38,
    reports: INITIAL_REPORTS,
    auditLog: INITIAL_AUDIT_LOG,
    featureFlags: INITIAL_FEATURE_FLAGS,
    recapDraft: INITIAL_RECAP_DRAFT,
  };
}

function nowLabel(): string {
  const d = new Date();
  return `Dec 29 · ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

export default function App() {
  const [activeView, setActiveView] = useState<ActiveView>('waitlist');
  const [state, setState] = useState<PersistedState>(() => loadState());
  const [toast, setToast] = useState<string | null>(null);

  const [activeCall, setActiveCall] = useState<ActiveCallSession>(() => ({
    bookingId: INITIAL_BOOKINGS[0].id,
    partnerId: 'u_elena',
    partnerName: 'Elena Rostova',
    partnerUsername: 'elenarostova',
    partnerRole: 'Freelance Product Strategist',
    partnerAvatar: AVATAR_ELENA,
    partnerInitials: 'ER',
    partnerTone: 'bg-slate-700 text-white',
    skillLabel: 'Freelance pricing advice',
    yourSkillLabel: 'CSS Grid debugging',
    agenda: INITIAL_BOOKINGS[0].agenda,
    attachmentUrl: INITIAL_BOOKINGS[0].attachmentUrl,
    role: 'seeker',
  }));

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore storage quota errors
    }
  }, [state]);

  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(id);
  }, [toast]);

  const notify = (msg: string) => setToast(msg);

  const appendAudit = (
    prev: PersistedState,
    action: string,
    target: string,
    reason: string,
    adminId = 'admin_founder'
  ): AuditLogEntry[] => [
    {
      id: `au_${Date.now()}`,
      timestamp: nowLabel(),
      adminId,
      action,
      target,
      reason,
    },
    ...prev.auditLog,
  ];

  // Waitlist actions
  const handleAddWaitlistSubmission = (
    entry: Omit<WaitlistSubmission, 'id' | 'status' | 'submittedAt' | 'referrals'>
  ) => {
    setState((prev) => {
      const next: WaitlistSubmission = {
        ...entry,
        id: `wl_${Date.now()}`,
        referrals: 0,
        status: 'Waitlist',
        submittedAt: 'Just now',
      };
      return {
        ...prev,
        waitlist: [next, ...prev.waitlist],
        waitlistCount: Math.min(50, prev.waitlistCount + 1),
        auditLog: appendAudit(prev, 'Waitlist Intake Received', entry.name, `Skill: ${entry.canHelp}`, 'system_intake'),
      };
    });
  };

  // Profile & Match actions
  const handleToggleLiveWindow = () => {
    setState((prev) => {
      const nextVal = !prev.currentUser.availableLiveNow;
      notify(nextVal ? 'Live window ON — bookmarked seekers pinged.' : 'Live window paused.');
      return {
        ...prev,
        currentUser: { ...prev.currentUser, availableLiveNow: nextVal },
      };
    });
  };

  const handleToggleAuthMethod = (method: 'LinkedIn' | 'Email') => {
    setState((prev) => ({
      ...prev,
      currentUser: { ...prev.currentUser, authMethod: method, verifiedAuth: true },
    }));
    notify(`Verification updated to ${method}.`);
  };

  const handleAddOffer = (label: string, outcome: string) => {
    setState((prev) => ({
      ...prev,
      currentUser: {
        ...prev.currentUser,
        offers: [
          ...prev.currentUser.offers,
          { id: `sk_${Date.now()}`, label, outcome, verifiedCount: 0, noVotes: 0 },
        ],
      },
    }));
    notify(`Added concrete skill offer: ${label}`);
  };

  const handleAddNeed = (label: string) => {
    setState((prev) => ({
      ...prev,
      currentUser: {
        ...prev.currentUser,
        needs: [...prev.currentUser.needs, label],
      },
    }));
    notify(`Added match request: ${label}`);
  };

  const handleCreateBooking = (booking: Omit<BookingItem, 'id' | 'status'>) => {
    setState((prev) => {
      const id = `bk_${Date.now()}`;
      const newBal = Math.max(0, prev.currentUser.credits - 1);
      const entry: EscrowLedgerEntry = {
        id: `lg_${Date.now()}`,
        userId: 'u_me',
        userName: prev.currentUser.name,
        type: 'escrow_lock',
        delta: -1,
        balanceAfter: newBal,
        note: `Held in escrow for ${booking.skillLabel} with @${booking.partnerUsername}`,
        timestamp: nowLabel(),
        actor: `Booking ${id}`,
      };
      return {
        ...prev,
        bookings: [{ ...booking, id, status: 'awaiting_accept' }, ...prev.bookings],
        currentUser: {
          ...prev.currentUser,
          credits: newBal,
          escrowHeld: prev.currentUser.escrowHeld + 1,
        },
        ledger: [entry, ...prev.ledger],
      };
    });
  };

  const handleAcceptBooking = (bookingId: string) => {
    setState((prev) => ({
      ...prev,
      bookings: prev.bookings.map((b) =>
        b.id === bookingId ? { ...b, status: 'confirmed' } : b
      ),
    }));
    notify('Agenda accepted. 15-minute call room is now unlocked.');
  };

  const handleCancelBooking = (bookingId: string, late: boolean) => {
    setState((prev) => {
      const target = prev.bookings.find((b) => b.id === bookingId);
      if (!target) return prev;
      return {
        ...prev,
        bookings: prev.bookings.map((b) =>
          b.id === bookingId ? { ...b, status: late ? 'cancelled_late' : 'helper_ghost' } : b
        ),
        currentUser: {
          ...prev.currentUser,
          escrowHeld: Math.max(0, prev.currentUser.escrowHeld - 1),
        },
        auditLog: appendAudit(
          prev,
          late ? 'Late Cancellation (<2h)' : 'Helper No-Show',
          target.partnerName,
          late ? 'Seeker cancelled <2h out — Helper kept credit' : 'Seeker refunded + 1 Reputation Strike',
          'system_escrow'
        ),
      };
    });
    notify('Applied <2h cancellation rule: Helper keeps credit.');
  };

  const handleEnterCallRoom = (booking: BookingItem) => {
    setActiveCall({
      bookingId: booking.id,
      partnerId: booking.partnerId,
      partnerName: booking.partnerName,
      partnerUsername: booking.partnerUsername,
      partnerRole: booking.partnerRole,
      partnerAvatar: booking.partnerAvatar,
      partnerInitials: booking.partnerInitials,
      partnerTone: booking.partnerTone,
      skillLabel: booking.skillLabel,
      yourSkillLabel: state.currentUser.offers[0]?.label ?? 'CSS Grid debugging',
      agenda: booking.agenda,
      attachmentUrl: booking.attachmentUrl,
      role: booking.direction === 'incoming' ? 'helper' : 'seeker',
    });
    setActiveView('call');
  };

  // Call Room Post-Call Outcomes
  const handleCompleteVerification = (outcome: 'yes' | 'partially' | 'no') => {
    setState((prev) => {
      const escrowDelta = prev.currentUser.escrowHeld > 0 ? -1 : 0;
      const refund = outcome === 'no' ? 1 : 0;
      const newBal = prev.currentUser.credits + refund;
      const entry: EscrowLedgerEntry = {
        id: `lg_${Date.now()}`,
        userId: 'u_me',
        userName: prev.currentUser.name,
        type: outcome === 'no' ? 'refund' : 'escrow_release',
        delta: outcome === 'no' ? 1 : 0,
        balanceAfter: newBal,
        note:
          outcome === 'no'
            ? `Escrow refunded after private "No" rating for ${activeCall.skillLabel}`
            : `Escrow released to @${activeCall.partnerUsername} (${outcome}) for ${activeCall.skillLabel}`,
        timestamp: nowLabel(),
        actor: 'Post-Call Gate',
      };

      const nextReports: ModerationReport[] =
        outcome === 'no'
          ? [
              {
                id: `rp_${Date.now()}`,
                userId: activeCall.partnerId,
                userName: activeCall.partnerName,
                skillTag: activeCall.skillLabel,
                trigger: '2+ Private No Votes',
                severity: 'high',
                details: `Private post-call rating flagged "${activeCall.skillLabel}". Pending review or appeal.`,
                bailoutCount: 0,
                noVoteCount: 2,
                status: 'open',
                createdAt: nowLabel(),
              },
              ...prev.reports,
            ]
          : prev.reports;

      return {
        ...prev,
        bookings: prev.bookings.map((b) =>
          b.id === activeCall.bookingId
            ? { ...b, status: 'completed', verificationOutcome: outcome }
            : b
        ),
        currentUser: {
          ...prev.currentUser,
          credits: newBal,
          escrowHeld: Math.max(0, prev.currentUser.escrowHeld + escrowDelta),
          swapsCompleted: outcome === 'no' ? prev.currentUser.swapsCompleted : prev.currentUser.swapsCompleted + 1,
        },
        ledger: [entry, ...prev.ledger],
        reports: nextReports,
        recapDraft: {
          taughtSkill: activeCall.yourSkillLabel,
          learnedSkill: activeCall.skillLabel.toLowerCase(),
          partnerHandle: `@${activeCall.partnerUsername}`,
          swapNumber: prev.currentUser.swapsCompleted + 1,
        },
        auditLog:
          outcome === 'no'
            ? appendAudit(prev, 'Private No Flag Logged', `${activeCall.partnerName} — ${activeCall.skillLabel}`, 'Escrow refunded & queued for review', 'system_guard')
            : prev.auditLog,
      };
    });
  };

  const handleBailout = () => {
    setState((prev) => ({
      ...prev,
      bookings: prev.bookings.map((b) =>
        b.id === activeCall.bookingId ? { ...b, status: 'bailed' } : b
      ),
      currentUser: {
        ...prev.currentUser,
        credits: prev.currentUser.credits + (prev.currentUser.escrowHeld > 0 ? 1 : 0),
        escrowHeld: Math.max(0, prev.currentUser.escrowHeld - 1),
      },
      reports: [
        {
          id: `rp_${Date.now()}`,
          userId: activeCall.partnerId,
          userName: activeCall.partnerName,
          skillTag: activeCall.skillLabel,
          trigger: '2+ Consecutive Bailouts',
          severity: 'medium',
          details: 'Seeker triggered 2-minute "Not a fit — End early" bailout. 0 credits charged.',
          bailoutCount: 1,
          noVoteCount: 0,
          status: 'open',
          createdAt: nowLabel(),
        },
        ...prev.reports,
      ],
      auditLog: appendAudit(
        prev,
        '2-Min Bailout Triggered',
        `${activeCall.partnerName} — ${activeCall.skillLabel}`,
        'Quiet internal flag logged; 0 credits spent',
        'system_guard'
      ),
    }));
  };

  const handleReportInCall = (reason: string) => {
    setState((prev) => ({
      ...prev,
      reports: [
        {
          id: `rp_${Date.now()}`,
          userId: activeCall.partnerId,
          userName: activeCall.partnerName,
          skillTag: activeCall.skillLabel,
          trigger: 'In-Call Report',
          severity: 'high',
          details: `Immediate in-call exit report: ${reason}`,
          bailoutCount: 0,
          noVoteCount: 0,
          status: 'open',
          createdAt: nowLabel(),
        },
        ...prev.reports,
      ],
      auditLog: appendAudit(prev, 'In-Call Report Filed', activeCall.partnerName, reason, 'system_guard'),
    }));
    notify('Reported and exited immediately. Escrow credit refunded.');
  };

  // Admin Panel actions
  const handleUpdateWaitlistStatus = (
    id: string,
    status: WaitlistSubmission['status'],
    pairedWith?: string
  ) => {
    setState((prev) => {
      const target = prev.waitlist.find((w) => w.id === id);
      return {
        ...prev,
        waitlist: prev.waitlist.map((w) =>
          w.id === id ? { ...w, status, pairedWith: pairedWith ?? w.pairedWith } : w
        ),
        auditLog: appendAudit(
          prev,
          `Waitlist → ${status}`,
          target?.name ?? id,
          pairedWith ? `Paired with ${pairedWith}` : 'Batch 1 curation action'
        ),
      };
    });
    notify(`Updated waitlist status to ${status}.`);
  };

  const handleResolveReport = (
    id: string,
    status: ModerationReport['status'],
    actionLabel: string
  ) => {
    setState((prev) => {
      const target = prev.reports.find((r) => r.id === id);
      return {
        ...prev,
        reports: prev.reports.map((r) => (r.id === id ? { ...r, status } : r)),
        auditLog: appendAudit(
          prev,
          actionLabel,
          target ? `${target.userName} — ${target.skillTag}` : id,
          'Resolved from Anti-Bluffer Queue'
        ),
      };
    });
    notify(`Report updated: ${actionLabel}.`);
  };

  const handleAdjustCredits = (userId: string, userName: string, delta: number, reason: string) => {
    setState((prev) => {
      const isMe = userId === 'u_me';
      const currentBal = isMe
        ? prev.currentUser.credits
        : prev.matches.find((m) => m.id === userId)?.credits ?? 0;
      const after = Math.max(0, currentBal + delta);
      const entry: EscrowLedgerEntry = {
        id: `lg_${Date.now()}`,
        userId,
        userName,
        type: 'admin_adjustment',
        delta,
        balanceAfter: after,
        note: reason,
        timestamp: nowLabel(),
        actor: 'admin_founder',
      };
      return {
        ...prev,
        currentUser: isMe ? { ...prev.currentUser, credits: after } : prev.currentUser,
        matches: isMe
          ? prev.matches
          : prev.matches.map((m) => (m.id === userId ? { ...m, credits: after } : m)),
        ledger: [entry, ...prev.ledger],
        auditLog: appendAudit(prev, `Credit Override (${delta > 0 ? `+${delta}` : delta})`, userName, reason),
      };
    });
  };

  const handleToggleVerifiedSkill = (userId: string, skillId: string) => {
    setState((prev) => {
      const flip = (count: number) => (count >= 3 ? 1 : 3);
      const nextCurrentUser =
        userId === 'u_me'
          ? {
              ...prev.currentUser,
              offers: prev.currentUser.offers.map((o) =>
                o.id === skillId ? { ...o, verifiedCount: flip(o.verifiedCount) } : o
              ),
            }
          : prev.currentUser;
      const nextMatches =
        userId === 'u_me'
          ? prev.matches
          : prev.matches.map((m) =>
              m.id === userId
                ? {
                    ...m,
                    offers: m.offers.map((o) =>
                      o.id === skillId ? { ...o, verifiedCount: flip(o.verifiedCount) } : o
                    ),
                  }
                : m
            );
      return {
        ...prev,
        currentUser: nextCurrentUser,
        matches: nextMatches,
        auditLog: appendAudit(prev, 'Verified Badge Toggle', `${userId} / ${skillId}`, 'Manual badge update from Directory'),
      };
    });
    notify('Updated Verified Helper badge status.');
  };

  const handleMergeDuplicateSkill = (from: string, to: string) => {
    setState((prev) => ({
      ...prev,
      matches: prev.matches.map((m) => ({
        ...m,
        offers: m.offers.map((o) => (o.label === from ? { ...o, label: to } : o)),
      })),
      auditLog: appendAudit(prev, 'Merged Duplicate Skill Tag', `${from} → ${to}`, 'Normalized taxonomy across directory'),
    }));
    notify(`Merged "${from}" into "${to}".`);
  };

  const handleUpdateFlags = (next: FeatureFlags, note: string) => {
    setState((prev) => ({
      ...prev,
      featureFlags: next,
      auditLog: appendAudit(prev, 'Feature Flag Change', 'System Config', note),
    }));
    notify(`Saved flag update: ${note}`);
  };

  const handlePrimaryAction = () => {
    if (activeView === 'waitlist') {
      setActiveView('matches');
    } else if (activeView === 'admin') {
      setActiveView('matches');
    } else {
      setActiveView('call');
    }
  };

  return (
    <div className={`min-h-screen ${activeView === 'call' ? 'bg-[#0d1117]' : 'bg-[#f8f9fa]'}`}>
      <TopNav
        activeView={activeView}
        onSelectView={setActiveView}
        onPrimaryAction={handlePrimaryAction}
      />

      {activeView === 'waitlist' && (
        <WaitlistView
          waitlistCount={state.waitlistCount}
          featureFlags={state.featureFlags}
          onAddSubmission={handleAddWaitlistSubmission}
          onOpenMatches={() => setActiveView('matches')}
          onOpenSocial={() => setActiveView('social')}
          onOpenAdmin={() => setActiveView('admin')}
          onNotify={notify}
        />
      )}

      {activeView === 'matches' && (
        <MatchesView
          currentUser={state.currentUser}
          matches={state.matches}
          bookings={state.bookings}
          ledger={state.ledger}
          featureFlags={state.featureFlags}
          onToggleLiveWindow={handleToggleLiveWindow}
          onToggleAuthMethod={handleToggleAuthMethod}
          onAddOffer={handleAddOffer}
          onAddNeed={handleAddNeed}
          onCreateBooking={handleCreateBooking}
          onAcceptBooking={handleAcceptBooking}
          onCancelBooking={handleCancelBooking}
          onEnterCallRoom={handleEnterCallRoom}
          onNotify={notify}
        />
      )}

      {activeView === 'call' && (
        <CallRoomView
          session={activeCall}
          featureFlags={state.featureFlags}
          onCompleteVerification={handleCompleteVerification}
          onBailout={handleBailout}
          onReportInCall={handleReportInCall}
          onGoToRecap={() => setActiveView('social')}
          onBackToMatches={() => setActiveView('matches')}
        />
      )}

      {activeView === 'social' && (
        <SocialView
          currentUser={state.currentUser}
          recapDraft={state.recapDraft}
          onUpdateRecap={(next) => setState((prev) => ({ ...prev, recapDraft: next }))}
          onNotify={notify}
        />
      )}

      {activeView === 'admin' && (
        <AdminView
          currentUser={state.currentUser}
          matches={state.matches}
          waitlist={state.waitlist}
          reports={state.reports}
          ledger={state.ledger}
          auditLog={state.auditLog}
          featureFlags={state.featureFlags}
          onUpdateWaitlistStatus={handleUpdateWaitlistStatus}
          onResolveReport={handleResolveReport}
          onAdjustCredits={handleAdjustCredits}
          onToggleVerifiedSkill={handleToggleVerifiedSkill}
          onMergeDuplicateSkill={handleMergeDuplicateSkill}
          onUpdateFlags={handleUpdateFlags}
          onNotify={notify}
        />
      )}

      {/* Subtle transient feedback toast (never blocking, never window.alert) */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 rounded-lg border border-gray-800 bg-gray-950 px-4 py-2.5 text-xs font-medium text-white shadow-lg"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
