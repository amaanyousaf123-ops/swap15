import React, { useState } from 'react';
import { Award, Check, Copy, Download, ExternalLink, Link2 } from 'lucide-react';
import { Avatar } from './Avatar';
import type { RecapDraft, UserProfile } from '../types/swap15';

interface SocialViewProps {
  currentUser: UserProfile;
  recapDraft: RecapDraft;
  onUpdateRecap: (next: RecapDraft) => void;
  onNotify: (msg: string) => void;
}

type CardFormat = 'linkedin' | 'x' | 'story';

export const SocialView: React.FC<SocialViewProps> = ({
  currentUser,
  recapDraft,
  onUpdateRecap,
  onNotify,
}) => {
  const [format, setFormat] = useState<CardFormat>('linkedin');
  const [offerTopic, setOfferTopic] = useState('css-grid-debugging');
  const [offerAgenda, setOfferAgenda] = useState(
    'Paste a CodePen or staging URL showing your responsive grid layout issue.'
  );
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const bioUrl = `https://swap15.com/@${currentUser.username}`;
  const offerUrl = `https://swap15.com/offer/${offerTopic.toLowerCase().replace(/[^a-z0-9-]/g, '-') || 'topic'}`;

  const copyText = async (key: string, text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Clipboard fallback in sandbox
    }
    setCopiedKey(key);
    onNotify(`${label} copied.`);
    setTimeout(() => setCopiedKey(null), 1800);
  };

  const downloadRecapPng = () => {
    const dims: Record<CardFormat, { w: number; h: number }> = {
      linkedin: { w: 1200, h: 627 },
      x: { w: 1200, h: 675 },
      story: { w: 1080, h: 1920 },
    };
    const { w, h } = dims[format];
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Background
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, w, h);

    // Subtle accent band
    ctx.fillStyle = '#1d4ed8';
    ctx.fillRect(0, 0, w, 12);

    const pad = format === 'story' ? 96 : 84;
    ctx.fillStyle = '#93c5fd';
    ctx.font = `600 ${format === 'story' ? 32 : 24}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillText('Swap15 · Verified 15-Minute Skill Barter', pad, pad + 32);

    ctx.fillStyle = '#ffffff';
    ctx.font = `700 ${format === 'story' ? 68 : 54}px "Bricolage Grotesque", sans-serif`;
    const quote = `Just traded 15 mins of ${recapDraft.taughtSkill} for 15 mins of ${recapDraft.learnedSkill} on Swap15.`;
    const words = quote.split(' ');
    const lines: string[] = [];
    let current = '';
    const maxWidth = w - pad * 2;
    for (const word of words) {
      const test = current ? `${current} ${word}` : word;
      if (ctx.measureText(test).width > maxWidth) {
        lines.push(current);
        current = word;
      } else {
        current = test;
      }
    }
    if (current) lines.push(current);

    let y = format === 'story' ? 520 : 210;
    const lineH = format === 'story' ? 88 : 70;
    for (const line of lines) {
      ctx.fillText(line, pad, y);
      y += lineH;
    }

    ctx.fillStyle = '#cbd5e1';
    ctx.font = `500 ${format === 'story' ? 34 : 26}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillText(
      `With ${recapDraft.partnerHandle} · Swap #${recapDraft.swapNumber} · ${currentUser.showUpScore}% on-time`,
      pad,
      h - pad - 54
    );

    ctx.fillStyle = '#60a5fa';
    ctx.font = `500 ${format === 'story' ? 28 : 22}px "JetBrains Mono", monospace`;
    ctx.fillText(`swap15.com/@${currentUser.username}`, pad, h - pad);

    const link = document.createElement('a');
    link.download = `swap15-recap-${format}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
    onNotify(`Downloaded ${format} recap card PNG.`);
  };

  const badges = [
    { title: '5 Swaps Completed', meta: `${currentUser.swapsCompleted} verified sessions`, unlocked: currentUser.swapsCompleted >= 5 },
    { title: '100% Show-Up Streak', meta: `Current score: ${currentUser.showUpScore}% on-time`, unlocked: currentUser.showUpScore >= 98 },
    { title: `Top Helper in ${currentUser.offers[0]?.label ?? 'CSS Grid'}`, meta: `${currentUser.offers[0]?.verifiedCount ?? 4} distinct Yes votes`, unlocked: true },
  ];

  return (
    <div className="mx-auto max-w-[1280px] px-4 py-8 sm:px-6 lg:px-8">
      <div className="border-b border-gray-200 pb-6">
        <p className="text-xs font-semibold text-blue-700">Phase 2 · Social Media &amp; Viral Loops</p>
        <h1 className="mt-1 font-display text-3xl font-bold tracking-tight text-gray-950">
          Turn every verified swap into organic distribution
        </h1>
        <p className="mt-1.5 max-w-2xl text-sm text-gray-600">
          No nagging popups to share a link. Public bio cards, one-click recap graphics, direct offer links for Reddit and Discord threads, and exportable karma badges.
        </p>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Post-Swap Recap Card Generator */}
        <section className="space-y-5 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-xl font-bold text-gray-950">
              Post-Swap Recap Card
            </h2>
            <div className="inline-flex rounded-lg bg-gray-100 p-1">
              {[
                { id: 'linkedin', label: 'LinkedIn' },
                { id: 'x', label: 'X Post' },
                { id: 'story', label: 'IG Story' },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setFormat(opt.id as CardFormat)}
                  className={`rounded-md px-3 py-1.5 text-xs font-semibold whitespace-nowrap cursor-pointer ${
                    format === opt.id ? 'bg-white text-gray-950 shadow-sm' : 'text-gray-600 hover:text-gray-950'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Preview Canvas Surface */}
          <div className="flex items-center justify-center rounded-xl border border-gray-200 bg-gray-100 p-6">
            <div
              className={`w-full overflow-hidden rounded-xl bg-slate-950 text-white shadow-lg transition-all ${
                format === 'story' ? 'max-w-[300px] aspect-[9/16] p-7' : format === 'x' ? 'max-w-[580px] aspect-[16/9] p-8' : 'max-w-[600px] aspect-[1.91/1] p-8'
              } flex flex-col justify-between border-t-4 border-t-blue-600`}
            >
              <p className="text-xs font-medium text-blue-300">
                Swap15 · Verified 15-Minute Skill Barter
              </p>

              <p
                className={`headline-balance font-display font-bold leading-tight tracking-tight text-white ${
                  format === 'story' ? 'text-2xl' : 'text-2xl sm:text-3xl'
                }`}
              >
                &ldquo;Just traded 15 mins of {recapDraft.taughtSkill} for 15 mins of {recapDraft.learnedSkill} on Swap15.&rdquo;
              </p>

              <div className="flex flex-wrap items-end justify-between gap-2 border-t border-white/10 pt-4 text-xs">
                <span className="text-gray-300">
                  With {recapDraft.partnerHandle} · {currentUser.showUpScore}% on-time
                </span>
                <span className="font-mono text-blue-300">
                  swap15.com/@{currentUser.username}
                </span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-medium text-gray-600">Skill you gave</label>
              <input
                type="text"
                value={recapDraft.taughtSkill}
                onChange={(e) => onUpdateRecap({ ...recapDraft, taughtSkill: e.target.value })}
                className="mt-1 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm focus:border-blue-700 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600">Skill you got</label>
              <input
                type="text"
                value={recapDraft.learnedSkill}
                onChange={(e) => onUpdateRecap({ ...recapDraft, learnedSkill: e.target.value })}
                className="mt-1 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm focus:border-blue-700 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600">Partner handle</label>
              <input
                type="text"
                value={recapDraft.partnerHandle}
                onChange={(e) => onUpdateRecap({ ...recapDraft, partnerHandle: e.target.value })}
                className="mt-1 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm focus:border-blue-700 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={downloadRecapPng}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2.5 text-xs font-semibold text-white hover:bg-blue-800 cursor-pointer"
            >
              <Download className="h-4 w-4" />
              Download {format === 'story' ? 'Story' : format === 'x' ? 'X' : 'LinkedIn'} PNG
            </button>
            <button
              type="button"
              onClick={() =>
                copyText(
                  'recap-copy',
                  `Just traded 15 mins of ${recapDraft.taughtSkill} for 15 mins of ${recapDraft.learnedSkill} on Swap15 (${bioUrl})`,
                  'Recap post text'
                )
              }
              className="inline-flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-xs font-medium text-gray-800 hover:bg-gray-50 cursor-pointer"
            >
              {copiedKey === 'recap-copy' ? <Check className="h-3.5 w-3.5 text-emerald-700" /> : <Copy className="h-3.5 w-3.5" />}
              Copy Post Caption
            </button>
          </div>
        </section>

        {/* Right Column: Personal Bio Card + 1-Click Offer Link + Badges */}
        <aside className="space-y-6 lg:col-span-5">
          {/* Personal Bio Card */}
          <div className="rounded-xl border border-gray-200 bg-white p-6">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold text-blue-700">Personal Bio Card</p>
              <span className="font-mono text-xs text-gray-500">swap15.com/@{currentUser.username}</span>
            </div>

            <div className="mt-4 flex items-center gap-3.5">
              <Avatar
                src={currentUser.avatarUrl}
                alt={currentUser.name}
                initials={currentUser.initials}
                toneClass={currentUser.avatarTone}
                sizeClass="h-12 w-12"
              />
              <div>
                <h3 className="font-display text-lg font-bold text-gray-950">{currentUser.name}</h3>
                <p className="text-xs text-gray-600">
                  {currentUser.showUpScore}% on-time · {currentUser.swapsCompleted} swaps · {currentUser.nextWindow}
                </p>
              </div>
            </div>

            <div className="mt-4 space-y-2 border-t border-gray-100 pt-4 text-xs">
              {currentUser.offers.map((o) => (
                <div key={o.id} className="flex items-center justify-between gap-2">
                  <span className="font-medium text-gray-900">{o.label}</span>
                  <span className={o.verifiedCount >= 3 ? 'text-emerald-700 font-medium' : 'text-gray-500'}>
                    {o.verifiedCount >= 3 ? 'Verified Helper' : `${o.verifiedCount}/3 Yes`}
                  </span>
                </div>
              ))}
            </div>

            <div className="mt-4 flex gap-2">
              <button
                type="button"
                onClick={() => copyText('bio', bioUrl, 'Bio card link')}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-gray-950 px-3 py-2 text-xs font-semibold text-white hover:bg-gray-800 cursor-pointer"
              >
                {copiedKey === 'bio' ? <Check className="h-3.5 w-3.5" /> : <Link2 className="h-3.5 w-3.5" />}
                Copy Bio Link
              </button>
              <button
                type="button"
                onClick={() => onNotify(`Public preview: ${bioUrl}`)}
                className="inline-flex items-center justify-center gap-1 rounded-lg border border-gray-300 bg-white px-3 py-2 text-xs font-medium text-gray-700 hover:bg-gray-50 cursor-pointer"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                Preview
              </button>
            </div>
          </div>

          {/* 1-Click Offer Link */}
          <div className="rounded-xl border border-gray-200 bg-white p-6">
            <h3 className="font-display text-lg font-semibold text-gray-950">1-Click Offer Link</h3>
            <p className="mt-1 text-xs text-gray-600">
              Drop straight into Reddit, Discord, or YouTube comments with a pre-filled agenda.
            </p>
            <div className="mt-3 space-y-2.5">
              <input
                type="text"
                value={offerTopic}
                onChange={(e) => setOfferTopic(e.target.value)}
                aria-label="Offer slug"
                className="w-full rounded-lg border border-gray-300 px-3 py-2 font-mono text-xs focus:border-blue-700 focus:outline-none"
              />
              <textarea
                rows={2}
                value={offerAgenda}
                onChange={(e) => setOfferAgenda(e.target.value)}
                aria-label="Pre-filled agenda"
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-xs focus:border-blue-700 focus:outline-none"
              />
              <div className="flex items-center justify-between gap-2 rounded-lg bg-[#f8f9fa] border border-gray-200 px-3 py-2">
                <span className="truncate font-mono text-xs text-gray-700">{offerUrl}</span>
                <button
                  type="button"
                  onClick={() => copyText('offer', offerUrl, '1-click offer link')}
                  className="text-xs font-semibold text-blue-700 whitespace-nowrap hover:underline cursor-pointer"
                >
                  {copiedKey === 'offer' ? 'Copied' : 'Copy'}
                </button>
              </div>
            </div>
          </div>

          {/* Streak & Karma Badges */}
          <div className="rounded-xl border border-gray-200 bg-white p-6">
            <h3 className="font-display text-lg font-semibold text-gray-950">Streak &amp; Karma Badges</h3>
            <p className="mt-1 text-xs text-gray-600">
              Exportable milestones for portfolios and LinkedIn Featured sections.
            </p>
            <ul className="mt-4 divide-y divide-gray-100">
              {badges.map((b) => (
                <li key={b.title} className="flex items-center justify-between gap-3 py-3">
                  <div className="flex items-center gap-3">
                    <Award className={`h-4 w-4 shrink-0 ${b.unlocked ? 'text-blue-700' : 'text-gray-300'}`} />
                    <div>
                      <p className="text-sm font-medium text-gray-950">{b.title}</p>
                      <p className="text-xs text-gray-500">{b.meta}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => copyText(b.title, `${b.title} — ${bioUrl}`, 'Badge link')}
                    className="text-xs font-medium text-blue-700 hover:underline whitespace-nowrap cursor-pointer"
                  >
                    Export
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </aside>
      </div>
    </div>
  );
};
