export type ActiveView = 'waitlist' | 'matches' | 'call' | 'social' | 'admin';

export type AdminModule =
  | 'overview'
  | 'waitlist'
  | 'moderation'
  | 'ledger'
  | 'directory'
  | 'audit'
  | 'flags';

export interface SkillTag {
  id: string;
  label: string;
  outcome: string;
  verifiedCount: number; // >= 3 unlocks "Verified Helper — [Skill]"
  hidden?: boolean;
  noVotes: number;
}

export interface ProofLink {
  type: 'GitHub' | 'Portfolio' | 'LinkedIn' | 'Dribbble';
  url: string;
}

export interface UserProfile {
  id: string;
  name: string;
  username: string;
  role: string;
  location: string;
  timezone: string;
  avatarUrl?: string;
  initials: string;
  avatarTone: string;
  verifiedAuth: boolean;
  authMethod: 'LinkedIn' | 'Email' | 'Pending';
  showUpScore: number; // percentage e.g. 98
  reputationStrikes: number;
  consecutiveBailouts: number;
  swapsCompleted: number;
  availableLiveNow: boolean;
  nextWindow: string;
  offers: SkillTag[];
  needs: string[];
  proofLinks: ProofLink[];
  credits: number;
  escrowHeld: number;
  accountStatus: 'active' | 'paused' | 'banned';
}

export interface MatchUser extends UserProfile {
  matchType: 'two-way' | 'one-way';
  matchedOfferLabel: string;
  matchedNeedLabel?: string;
}

export interface BookingItem {
  id: string;
  partnerId: string;
  partnerName: string;
  partnerUsername: string;
  partnerRole: string;
  partnerAvatar?: string;
  partnerInitials: string;
  partnerTone: string;
  direction: 'outgoing' | 'incoming';
  skillLabel: string;
  agenda: string;
  attachmentUrl: string;
  scheduledLabel: string;
  timezone: string;
  status: 'awaiting_accept' | 'confirmed' | 'completed' | 'bailed' | 'cancelled_late' | 'helper_ghost';
  creditsEscrowed: number;
  verificationOutcome?: 'yes' | 'partially' | 'no';
}

export interface EscrowLedgerEntry {
  id: string;
  userId: string;
  userName: string;
  type: 'starter' | 'earned' | 'escrow_lock' | 'escrow_release' | 'refund' | 'admin_adjustment' | 'no_show_payout';
  delta: number;
  balanceAfter: number;
  note: string;
  timestamp: string;
  actor: string;
}

export interface WaitlistSubmission {
  id: string;
  name: string;
  email: string;
  canHelp: string;
  needsHelp: string;
  timezone: string;
  window: string;
  source: string;
  referrals: number;
  status: 'Waitlist' | 'Paired' | 'Active';
  pairedWith?: string;
  submittedAt: string;
}

export interface ModerationReport {
  id: string;
  userId: string;
  userName: string;
  skillTag: string;
  trigger: '2+ Consecutive Bailouts' | '2+ Private No Votes' | 'In-Call Report';
  severity: 'high' | 'medium';
  details: string;
  bailoutCount: number;
  noVoteCount: number;
  status: 'open' | 'soft_paused' | 'appeal_approved' | 'banned';
  createdAt: string;
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  adminId: string;
  action: string;
  target: string;
  reason: string;
}

export interface FeatureFlags {
  pauseNewSignups: boolean;
  signupMode: 'batch-only' | 'open';
  starterCreditAmount: number;
  enableTwoMinBailout: boolean;
  requireLinkedInOrEmailGate: boolean;
  autoHideAfterNoVotes: number;
}

export interface ActiveCallSession {
  bookingId: string;
  partnerId: string;
  partnerName: string;
  partnerUsername: string;
  partnerRole: string;
  partnerAvatar?: string;
  partnerInitials: string;
  partnerTone: string;
  skillLabel: string;
  yourSkillLabel: string;
  agenda: string;
  attachmentUrl: string;
  role: 'seeker' | 'helper';
}

export interface RecapDraft {
  taughtSkill: string;
  learnedSkill: string;
  partnerHandle: string;
  swapNumber: number;
}
