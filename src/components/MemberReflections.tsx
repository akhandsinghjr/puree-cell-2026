import React from 'react';
import { Sparkles, Trophy, Skull, Quote, Heart } from 'lucide-react';
import { MemberProfile, MemberReflection } from '../types';

interface MemberReflectionsProps {
  member: MemberProfile;
  year: number;
  onChange: (reflection: MemberReflection) => void;
}

export const MemberReflections: React.FC<MemberReflectionsProps> = ({ member, year, onChange }) => {
  const updateField = (key: keyof MemberReflection, value: string) => {
    onChange({ ...member.reflection, [key]: value });
  };

  return (
    <section className="rounded-3xl border border-white/[0.08] bg-[#111114] p-5 sm:p-7">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 font-mono text-xs uppercase tracking-widest text-zinc-400">
            <Sparkles className="h-3.5 w-3.5" style={{ color: member.accent }} />
            Year-End Wrapped Prompts
          </div>
          <h2 className="mt-1 font-display text-xl sm:text-2xl font-bold text-white">
            {member.name}&rsquo;s {year} Liner Notes
          </h2>
          <p className="mt-1 text-sm text-zinc-400">
            Fill these in — they show up directly on your personal &amp; group Wrapped slides.
          </p>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="rounded-2xl border border-white/[0.06] bg-black/30 p-4">
          <label className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-emerald-300">
            <Trophy className="h-3.5 w-3.5" /> Biggest W of {year}
          </label>
          <textarea
            rows={2}
            value={member.reflection.biggestW}
            onChange={(e) => updateField('biggestW', e.target.value)}
            placeholder="The one moment or win you're genuinely proud of..."
            className="w-full resize-none rounded-xl border border-white/10 bg-[#0A0A0C] px-3 py-2 text-sm text-zinc-100 placeholder:text-zinc-600 outline-none focus:border-emerald-400/50"
          />
        </div>

        <div className="rounded-2xl border border-white/[0.06] bg-black/30 p-4">
          <label className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-rose-300">
            <Skull className="h-3.5 w-3.5" /> Biggest L / Plot Twist
          </label>
          <textarea
            rows={2}
            value={member.reflection.biggestL}
            onChange={(e) => updateField('biggestL', e.target.value)}
            placeholder="The funniest fail, abandoned goal, or unexpected detour..."
            className="w-full resize-none rounded-xl border border-white/10 bg-[#0A0A0C] px-3 py-2 text-sm text-zinc-100 placeholder:text-zinc-600 outline-none focus:border-rose-400/50"
          />
        </div>

        <div className="rounded-2xl border border-white/[0.06] bg-black/30 p-4">
          <label className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-amber-300">
            <Heart className="h-3.5 w-3.5" /> Favorite Puree Cell Memory
          </label>
          <textarea
            rows={2}
            value={member.reflection.favoriteMemory}
            onChange={(e) => updateField('favoriteMemory', e.target.value)}
            placeholder="Best hangout, co-op session, trip, or 2 AM call..."
            className="w-full resize-none rounded-xl border border-white/10 bg-[#0A0A0C] px-3 py-2 text-sm text-zinc-100 placeholder:text-zinc-600 outline-none focus:border-amber-400/50"
          />
        </div>

        <div className="rounded-2xl border border-white/[0.06] bg-black/30 p-4">
          <label className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-sky-300">
            <Quote className="h-3.5 w-3.5" /> Message to Puree Cell for {year + 1}
          </label>
          <textarea
            rows={2}
            value={member.reflection.messageFor2027}
            onChange={(e) => updateField('messageFor2027', e.target.value)}
            placeholder={`One line for the boys heading into ${year + 1}...`}
            className="w-full resize-none rounded-xl border border-white/10 bg-[#0A0A0C] px-3 py-2 text-sm text-zinc-100 placeholder:text-zinc-600 outline-none focus:border-sky-400/50"
          />
        </div>
      </div>

      <div className="mt-4 rounded-2xl border border-white/[0.06] bg-black/30 p-4">
        <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-zinc-400">
          One-Word Vibe for Your {year}
        </label>
        <input
          type="text"
          maxLength={28}
          value={member.reflection.oneWordVibe}
          onChange={(e) => updateField('oneWordVibe', e.target.value)}
          placeholder="e.g. LOCKED-IN, CHAOTIC, COMPOUNDING, COOKED, LINUX-PILLED"
          className="w-full rounded-xl border border-white/10 bg-[#0A0A0C] px-3.5 py-2.5 font-mono text-sm font-semibold uppercase tracking-wider text-white placeholder:text-zinc-600 outline-none focus:border-white/30"
        />
      </div>
    </section>
  );
};
