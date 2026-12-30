import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ExternalLink,
  Flag,
  Mic,
  MicOff,
  Monitor,
  Pause,
  Play,
  PhoneOff,
  ShieldAlert,
  Video,
  VideoOff,
} from 'lucide-react';
import { Avatar } from './Avatar';
import type { ActiveCallSession, FeatureFlags } from '../types/swap15';

interface CallRoomViewProps {
  session: ActiveCallSession;
  featureFlags: FeatureFlags;
  onCompleteVerification: (outcome: 'yes' | 'partially' | 'no') => void;
  onBailout: () => void;
  onReportInCall: (reason: string) => void;
  onGoToRecap: () => void;
  onBackToMatches: () => void;
}

const TOTAL_SECONDS = 900; // 15:00 hard cap
const BAILOUT_WINDOW_SECONDS = 120; // First 2 minutes (900 -> 780)
const WARNING_THRESHOLD = 120; // 13:00 elapsed = 2:00 remaining

function playChime() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(587.33, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.18);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.65);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.7);
  } catch {
    // Ignore audio context restriction
  }
}

export const CallRoomView: React.FC<CallRoomViewProps> = ({
  session,
  featureFlags,
  onCompleteVerification,
  onBailout,
  onReportInCall,
  onGoToRecap,
  onBackToMatches,
}) => {
  const [phase, setPhase] = useState<'active' | 'verify' | 'bailed' | 'done'>('active');
  const [secondsLeft, setSecondsLeft] = useState<number>(TOTAL_SECONDS);
  const [running, setRunning] = useState<boolean>(true);
  const [micOn, setMicOn] = useState(true);
  const [camOn, setCamOn] = useState(true);
  const [sharing, setSharing] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState('Off-topic / unprepared for attached agenda');
  const [selectedVerdict, setSelectedVerdict] = useState<'yes' | 'partially' | 'no' | null>(null);
  const chimePlayedRef = useRef(false);

  const elapsed = TOTAL_SECONDS - secondsLeft;
  const inBailoutWindow = featureFlags.enableTwoMinBailout && elapsed <= BAILOUT_WINDOW_SECONDS;
  const inTwoMinuteWarning = secondsLeft <= WARNING_THRESHOLD && secondsLeft > 0;

  useEffect(() => {
    if (phase !== 'active' || !running) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setPhase('verify');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [phase, running]);

  useEffect(() => {
    if (phase === 'active' && secondsLeft <= WARNING_THRESHOLD && secondsLeft > 0 && !chimePlayedRef.current) {
      chimePlayedRef.current = true;
      playChime();
    }
  }, [phase, secondsLeft]);

  const formatTime = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const handleVerdict = (verdict: 'yes' | 'partially' | 'no') => {
    setSelectedVerdict(verdict);
    onCompleteVerification(verdict);
    setPhase('done');
  };

  const handleTriggerBailout = () => {
    onBailout();
    setPhase('bailed');
  };

  const handleSubmitReport = (e: React.FormEvent) => {
    e.preventDefault();
    onReportInCall(reportReason);
    setReportOpen(false);
    setPhase('bailed');
  };

  return (
    <div className="min-h-[calc(100vh-64px)] bg-[#0d1117] text-gray-100">
      <div className="mx-auto max-w-[1280px] px-4 py-6 sm:px-6 lg:px-8">
        {/* Room Header & Countdown Bar */}
        <div className="flex flex-col gap-4 border-b border-white/10 pb-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-medium text-blue-400">
              15-Min Call Room · No recording · No AI transcripts · Hard cutoff at 15:00
            </p>
            <h1 className="mt-1 font-display text-xl font-bold text-white sm:text-2xl">
              {session.skillLabel} with {session.partnerName}
            </h1>
          </div>

          {phase === 'active' && (
            <div className="flex items-center gap-4">
              <div className="text-right">
                <p className="text-[11px] text-gray-400">Time remaining</p>
                <p
                  className={`font-mono text-3xl font-semibold tabular-nums tracking-tight ${
                    inTwoMinuteWarning ? 'text-amber-400' : 'text-white'
                  }`}
                >
                  {formatTime(secondsLeft)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setRunning((r) => !r)}
                aria-label={running ? 'Pause timer' : 'Resume timer'}
                className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/15 bg-white/5 text-white hover:bg-white/10 cursor-pointer"
              >
                {running ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
              </button>
            </div>
          )}
        </div>

        {/* 13:00 Warning Banner */}
        {phase === 'active' && inTwoMinuteWarning && (
          <div
            role="status"
            className="mt-4 flex items-center justify-between gap-3 rounded-lg border border-amber-500/40 bg-amber-500/15 px-4 py-3 text-sm text-amber-200"
          >
            <div className="flex items-center gap-2.5">
              <AlertTriangle className="h-4 w-4 shrink-0 text-amber-400" />
              <span className="font-semibold">2 minutes left — wrap up your next action item.</span>
            </div>
            <span className="font-mono text-xs tabular-nums">Auto-close at 15:00</span>
          </div>
        )}

        {/* ACTIVE CALL VIEW */}
        {phase === 'active' && (
          <>
            <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-12">
              {/* Video Tiles */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-8">
                <div className="relative flex aspect-[4/3] flex-col justify-between overflow-hidden rounded-xl border border-white/10 bg-[#161b22] p-4">
                  {session.partnerAvatar ? (
                    <img
                      src={session.partnerAvatar}
                      alt={session.partnerName}
                      referrerPolicy="no-referrer"
                      className="absolute inset-0 h-full w-full object-cover object-top"
                    />
                  ) : (
                    <div className="flex flex-1 items-center justify-center">
                      <Avatar
                        initials={session.partnerInitials}
                        alt={session.partnerName}
                        toneClass={session.partnerTone}
                        sizeClass="h-24 w-24"
                        textClass="text-2xl font-bold"
                      />
                    </div>
                  )}
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/35 to-transparent p-4">
                    <p className="text-sm font-semibold text-white">{session.partnerName}</p>
                    <p className="text-xs text-gray-200">
                      Helper · {session.partnerRole}
                    </p>
                  </div>
                </div>

                <div className="relative flex aspect-[4/3] flex-col items-center justify-center overflow-hidden rounded-xl border border-white/10 bg-[#161b22] p-4">
                  {camOn ? (
                    <div className="flex flex-col items-center text-center">
                      <div className="flex h-20 w-20 items-center justify-center rounded-full bg-blue-900/60 border border-blue-400/30 font-display text-2xl font-bold text-white">
                        AM
                      </div>
                      <p className="mt-3 text-sm font-medium text-gray-200">
                        {sharing ? 'Sharing screen preview' : 'Camera active preview'}
                      </p>
                      <p className="mt-1 text-xs text-gray-400">Browser audio/video room UI</p>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center text-gray-400">
                      <VideoOff className="h-8 w-8 mb-2" />
                      <p className="text-xs">Camera muted</p>
                    </div>
                  )}
                  <div className="absolute inset-x-0 bottom-0 flex items-center justify-between bg-gradient-to-t from-black/70 to-transparent p-4">
                    <span className="text-sm font-medium text-white">You (Alex Morgan · Seeker)</span>
                    {!micOn && <MicOff className="h-4 w-4 text-red-400" />}
                  </div>
                </div>
              </div>

              {/* Right Sidebar: Pinned 1-Line Agenda + Safeguard Demo Controls */}
              <div className="flex flex-col justify-between gap-4 rounded-xl border border-white/10 bg-[#161b22] p-5 lg:col-span-4">
                <div className="space-y-4">
                  <div>
                    <p className="text-xs font-semibold text-gray-400">Pinned 1-Line Agenda</p>
                    <p className="mt-1.5 text-sm leading-relaxed text-gray-100">
                      {session.agenda}
                    </p>
                    <p className="mt-2 inline-flex items-center gap-1.5 font-mono text-xs text-blue-400 break-all">
                      {session.attachmentUrl}
                      <ExternalLink className="h-3 w-3 shrink-0" />
                    </p>
                  </div>

                  <div className="border-t border-white/10 pt-4">
                    <p className="text-xs font-semibold text-gray-400">Escrow &amp; Bailout Window</p>
                    <p className="mt-1.5 text-xs leading-relaxed text-gray-300">
                      {inBailoutWindow
                        ? `Bailout active for ${formatTime(Math.max(0, BAILOUT_WINDOW_SECONDS - elapsed))} more. Ending early costs 0 credits and logs a quiet flag.`
                        : 'First 2 minutes elapsed. Bailout window closed; credits settle via private post-call check.'}
                    </p>
                  </div>

                  <div className="border-t border-white/10 pt-4">
                    <p className="text-xs font-semibold text-gray-400">Concept Walkthrough Controls</p>
                    <div className="mt-2.5 flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          chimePlayedRef.current = false;
                          setSecondsLeft(900);
                          setRunning(true);
                        }}
                        className="rounded border border-white/15 bg-white/5 px-2.5 py-1.5 font-mono text-[11px] text-gray-200 hover:bg-white/10 cursor-pointer"
                      >
                        Reset 15:00
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          chimePlayedRef.current = false;
                          setSecondsLeft(121);
                          setRunning(true);
                        }}
                        className="rounded border border-amber-500/30 bg-amber-500/10 px-2.5 py-1.5 font-mono text-[11px] text-amber-200 hover:bg-amber-500/20 cursor-pointer"
                      >
                        Jump to 13:00 chime
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setSecondsLeft(3);
                          setRunning(true);
                        }}
                        className="rounded border border-blue-500/30 bg-blue-500/10 px-2.5 py-1.5 font-mono text-[11px] text-blue-200 hover:bg-blue-500/20 cursor-pointer"
                      >
                        Jump to 15:00 close
                      </button>
                    </div>
                  </div>
                </div>

                {inBailoutWindow && (
                  <button
                    type="button"
                    onClick={handleTriggerBailout}
                    className="w-full rounded-lg border border-red-400/50 bg-red-950/60 px-4 py-2.5 text-xs font-semibold text-red-200 transition-colors hover:bg-red-900/70 cursor-pointer"
                  >
                    Not a fit — End early (0 credits)
                  </button>
                )}
              </div>
            </div>

            {/* Bottom Call Control Bar */}
            <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-white/10 bg-[#161b22] px-5 py-3.5">
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setMicOn((m) => !m)}
                  className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-medium cursor-pointer ${
                    micOn ? 'bg-white/10 text-white hover:bg-white/15' : 'bg-red-600 text-white'
                  }`}
                >
                  {micOn ? <Mic className="h-4 w-4" /> : <MicOff className="h-4 w-4" />}
                  {micOn ? 'Mute' : 'Unmute'}
                </button>
                <button
                  type="button"
                  onClick={() => setCamOn((c) => !c)}
                  className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-medium cursor-pointer ${
                    camOn ? 'bg-white/10 text-white hover:bg-white/15' : 'bg-red-600 text-white'
                  }`}
                >
                  {camOn ? <Video className="h-4 w-4" /> : <VideoOff className="h-4 w-4" />}
                  {camOn ? 'Camera' : 'Start Video'}
                </button>
                <button
                  type="button"
                  onClick={() => setSharing((s) => !s)}
                  className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-medium cursor-pointer ${
                    sharing ? 'bg-blue-700 text-white' : 'bg-white/10 text-white hover:bg-white/15'
                  }`}
                >
                  <Monitor className="h-4 w-4" />
                  {sharing ? 'Stop Share' : 'Share Screen'}
                </button>
              </div>

              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setReportOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 px-3 py-2 text-xs font-medium text-gray-300 hover:bg-white/10 hover:text-white cursor-pointer"
                >
                  <Flag className="h-3.5 w-3.5" />
                  Report / Block
                </button>
                <button
                  type="button"
                  onClick={() => setPhase('verify')}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-700 cursor-pointer"
                >
                  <PhoneOff className="h-3.5 w-3.5" />
                  End &amp; Verify
                </button>
              </div>
            </div>
          </>
        )}

        {/* PRIVATE POST-CALL VERIFICATION */}
        {phase === 'verify' && (
          <div className="mx-auto mt-10 max-w-xl rounded-xl border border-white/10 bg-[#161b22] p-8">
            <p className="font-mono text-xs text-blue-400">
              Private Post-Call Verification · Never shown to {session.partnerName}
            </p>
            <h2 className="headline-balance mt-2 font-display text-2xl font-bold text-white">
              Did they actually solve or clarify your question?
            </h2>
            <p className="mt-2 text-sm text-gray-400">
              Escrow credits only release on Yes or Partially. Two &ldquo;No&rdquo; votes from distinct users automatically hide the &ldquo;{session.skillLabel}&rdquo; tag until appealed.
            </p>

            <div className="mt-6 space-y-3">
              <button
                type="button"
                onClick={() => handleVerdict('yes')}
                className="flex w-full items-center justify-between rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-4 py-3.5 text-left transition-colors hover:bg-emerald-500/20 cursor-pointer"
              >
                <span className="text-sm font-semibold text-emerald-200">Yes, completely</span>
                <span className="font-mono text-xs text-emerald-300">Releases credit + counts toward Verified Helper</span>
              </button>

              <button
                type="button"
                onClick={() => handleVerdict('partially')}
                className="flex w-full items-center justify-between rounded-lg border border-amber-500/40 bg-amber-500/10 px-4 py-3.5 text-left transition-colors hover:bg-amber-500/20 cursor-pointer"
              >
                <span className="text-sm font-semibold text-amber-200">Partially</span>
                <span className="font-mono text-xs text-amber-300">Releases credit · neutral trust score</span>
              </button>

              <button
                type="button"
                onClick={() => handleVerdict('no')}
                className="flex w-full items-center justify-between rounded-lg border border-red-500/40 bg-red-500/10 px-4 py-3.5 text-left transition-colors hover:bg-red-500/20 cursor-pointer"
              >
                <span className="text-sm font-semibold text-red-200">No, they didn&apos;t know the topic</span>
                <span className="font-mono text-xs text-red-300">Refunds escrow · auto-flags skill tag</span>
              </button>
            </div>
          </div>
        )}

        {/* BAILED OUT STATE */}
        {phase === 'bailed' && (
          <div className="mx-auto mt-10 max-w-xl rounded-xl border border-white/10 bg-[#161b22] p-8">
            <div className="flex items-center gap-2.5 text-amber-400">
              <ShieldAlert className="h-5 w-5" />
              <h2 className="font-display text-xl font-bold text-white">Call ended early · 0 credits spent</h2>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-gray-300">
              Your escrow credit has been returned immediately and a quiet internal flag was logged in the Admin Anti-Bluffer Queue. Two consecutive bailouts automatically pause the Helper&apos;s offer.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={onBackToMatches}
                className="rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800 cursor-pointer"
              >
                Return to Match Board
              </button>
              <button
                type="button"
                onClick={() => {
                  setSecondsLeft(TOTAL_SECONDS);
                  setRunning(true);
                  setPhase('active');
                }}
                className="rounded-lg border border-white/20 px-4 py-2 text-xs font-medium text-gray-200 hover:bg-white/10 cursor-pointer"
              >
                Restart Room Demo
              </button>
            </div>
          </div>
        )}

        {/* COMPLETED STATE */}
        {phase === 'done' && (
          <div className="mx-auto mt-10 max-w-xl rounded-xl border border-white/10 bg-[#161b22] p-8">
            <p className="font-mono text-xs text-emerald-400">
              {selectedVerdict === 'no' ? 'Escrow refunded · Quiet flag sent to Admin' : 'Escrow settled · Swap recorded'}
            </p>
            <h2 className="mt-2 font-display text-2xl font-bold text-white">
              {selectedVerdict === 'yes'
                ? 'Swap verified completely'
                : selectedVerdict === 'partially'
                ? 'Swap marked partially helpful'
                : 'Skill mismatch flagged privately'}
            </h2>
            <p className="mt-2 text-sm text-gray-300">
              {selectedVerdict === 'no'
                ? 'Your credit stays in your balance. We added an internal quality review entry for operations.'
                : 'Turn this completed 15-minute swap into a shareable LinkedIn, X, or Instagram Stories recap card in one click.'}
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              {selectedVerdict !== 'no' && (
                <button
                  type="button"
                  onClick={onGoToRecap}
                  className="rounded-lg bg-blue-700 px-4 py-2.5 text-xs font-semibold text-white hover:bg-blue-800 cursor-pointer"
                >
                  Generate Post-Swap Recap Card
                </button>
              )}
              <button
                type="button"
                onClick={onBackToMatches}
                className="rounded-lg border border-white/20 px-4 py-2.5 text-xs font-medium text-gray-200 hover:bg-white/10 cursor-pointer"
              >
                Back to Matches
              </button>
            </div>
          </div>
        )}

        {/* Report / Block Dialog */}
        {reportOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" role="dialog" aria-modal="true">
            <form
              onSubmit={handleSubmitReport}
              className="w-full max-w-md rounded-xl border border-white/15 bg-[#161b22] p-6 text-white"
            >
              <h3 className="font-display text-lg font-bold">Report &amp; Exit Immediately</h3>
              <p className="mt-1 text-xs text-gray-400">
                Ends the call right away, refunds your escrow credit, and routes context to the Admin Reports Queue.
              </p>
              <select
                value={reportReason}
                onChange={(e) => setReportReason(e.target.value)}
                className="mt-4 w-full rounded-lg border border-white/15 bg-[#0d1117] px-3 py-2 text-sm text-white"
              >
                <option>Off-topic / unprepared for attached agenda</option>
                <option>Harassment or unsafe behavior</option>
                <option>Promotional pitch instead of skill barter</option>
                <option>Identity mismatch / suspicious account</option>
              </select>
              <div className="mt-5 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setReportOpen(false)}
                  className="rounded-lg border border-white/15 px-3.5 py-2 text-xs text-gray-300 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-red-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-red-700 cursor-pointer"
                >
                  Report &amp; Exit Room
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </div>
  );
};
