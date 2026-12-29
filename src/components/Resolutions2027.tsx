import React, { useMemo, useState } from 'react';
import confetti from 'canvas-confetti';
import {
  Check,
  Copy,
  Plus,
  RotateCcw,
  Sparkles,
  Target,
  Trash2,
} from 'lucide-react';
import { AppState, Category, MemberId, Resolution2027 } from '../types';
import { MEMBER_ORDER } from '../data/initialData';
import { ALL_CATEGORIES } from '../utils/analytics';

interface Resolutions2027Props {
  state: AppState;
  defaultMemberId?: MemberId;
  onAdd2027: (memberId: MemberId, item: Resolution2027) => void;
  onDelete2027: (memberId: MemberId, itemId: string) => void;
}

export const Resolutions2027: React.FC<Resolutions2027Props> = ({
  state,
  defaultMemberId = 'prakhar',
  onAdd2027,
  onDelete2027,
}) => {
  const [selectedAuthor, setSelectedAuthor] = useState<MemberId>(defaultMemberId);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<Category>('Code & Craft');
  const [target, setTarget] = useState('');
  const [note, setNote] = useState('');
  const [showCarryOver, setShowCarryOver] = useState(false);
  const [copiedAll, setCopiedAll] = useState(false);

  const authorProfile = state.members[selectedAuthor];
  const author2027 = authorProfile.resolutions2027 || [];

  const total2027Count = useMemo(
    () =>
      MEMBER_ORDER.reduce(
        (sum, id) => sum + (state.members[id].resolutions2027?.length || 0),
        0
      ),
    [state]
  );

  // Unfinished 2026 resolutions that haven't been carried over yet
  const carryOverCandidates = useMemo(() => {
    const existingTitles = new Set(author2027.map((r) => r.title.trim().toLowerCase()));
    return authorProfile.resolutions.filter(
      (r) =>
        r.status !== 'completed' &&
        !existingTitles.has(r.title.trim().toLowerCase())
    );
  }, [authorProfile, author2027]);

  const handleSubmit = (e?: React.FormEvent) => {
    e?.preventDefault();
    const cleanTitle = title.trim();
    if (!cleanTitle) return;

    const newItem: Resolution2027 = {
      id: `r27-${selectedAuthor}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title: cleanTitle,
      category,
      target: target.trim() || undefined,
      note: note.trim() || undefined,
      createdAt: new Date().toISOString(),
    };

    onAdd2027(selectedAuthor, newItem);
    confetti({
      particleCount: 30,
      spread: 55,
      origin: { y: 0.7 },
      colors: [authorProfile.accent, '#FFFFFF', '#F4F4F0'],
      disableForReducedMotion: true,
    });
    setTitle('');
    setTarget('');
    setNote('');
  };

  const handleCarryOver = (resId: string) => {
    const found = authorProfile.resolutions.find((r) => r.id === resId);
    if (!found) return;
    const newItem: Resolution2027 = {
      id: `r27-${selectedAuthor}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title: found.title,
      category: found.category,
      target: found.metric ? `${found.metric.target} ${found.metric.unit}` : undefined,
      carriedFrom2026: true,
      createdAt: new Date().toISOString(),
    };
    onAdd2027(selectedAuthor, newItem);
  };

  const handleCopyMarkdown = async () => {
    const lines: string[] = ['PUREE CELL GROUP — 2027 RESOLUTIONS', ''];
    for (const id of MEMBER_ORDER) {
      const m = state.members[id];
      const list = m.resolutions2027 || [];
      lines.push(`${m.name}:`);
      if (list.length === 0) {
        lines.push('  (none added yet)');
      } else {
        for (const item of list) {
          const extras = [
            item.target ? `[Target: ${item.target}]` : '',
            item.carriedFrom2026 ? '(Run it back from 2026)' : '',
            item.note ? `— ${item.note}` : '',
          ]
            .filter(Boolean)
            .join(' ');
          lines.push(`* ${item.title}${extras ? ` ${extras}` : ''}`);
        }
      }
      lines.push('');
    }
    await navigator.clipboard.writeText(lines.join('\n'));
    setCopiedAll(true);
    setTimeout(() => setCopiedAll(false), 2000);
  };

  return (
    <div className="space-y-8">
      {/* 2027 Hero Banner */}
      <section className="relative overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-[#13141A] via-[#101014] to-[#111916] p-5 sm:p-8">
        <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-[#B8FF3B]/15 blur-3xl" />
        <div className="relative flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-[#B8FF3B]/35 bg-[#B8FF3B]/10 px-3 py-1 font-mono text-xs font-bold uppercase tracking-widest text-[#B8FF3B]">
              <Sparkles className="h-3.5 w-3.5" /> Next Season · Puree Cell 2027
            </div>
            <h2 className="mt-3 font-display text-3xl sm:text-5xl font-extrabold tracking-tight text-white">
              2027 New Year Resolutions
            </h2>
            <p className="mt-2 max-w-2xl text-sm sm:text-base text-zinc-400">
              Lock in your 2027 goals right here—auto-synced live for all 4 of you.{' '}
              <span className="font-mono text-zinc-300">
                {total2027Count} {total2027Count === 1 ? 'resolution' : 'resolutions'} locked in so far.
              </span>
            </p>
          </div>

          <button
            type="button"
            onClick={handleCopyMarkdown}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-2xl border border-white/15 bg-white/[0.06] px-4 py-3 text-xs sm:text-sm font-semibold text-white transition hover:bg-white/10 cursor-pointer"
          >
            {copiedAll ? <Check className="h-4 w-4 text-emerald-400" /> : <Copy className="h-4 w-4" />}
            {copiedAll ? 'Copied 2027 List!' : 'Copy All 2027 Goals'}
          </button>
        </div>
      </section>

      {/* Add 2027 Resolution Composer */}
      <section className="rounded-3xl border border-white/[0.09] bg-[#111114] p-5 sm:p-7">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="font-mono text-[11px] uppercase tracking-widest text-zinc-500">
              Draft a 2027 Resolution
            </div>
            <h3 className="mt-0.5 font-display text-xl font-bold text-white">
              Who&rsquo;s adding?
            </h3>
          </div>

          {/* Author Picker */}
          <div className="no-scrollbar flex flex-nowrap items-center gap-2 overflow-x-auto py-0.5">
            {MEMBER_ORDER.map((id) => {
              const m = state.members[id];
              const active = selectedAuthor === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setSelectedAuthor(id)}
                  className={`flex shrink-0 items-center gap-2 rounded-xl border px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                    active
                      ? 'border-transparent text-[#08080A]'
                      : 'border-white/10 bg-black/40 text-zinc-300 hover:border-white/20'
                  }`}
                  style={active ? { backgroundColor: m.accent } : undefined}
                >
                  <img
                    src={m.avatar}
                    alt={m.name}
                    className="h-5 w-5 rounded-full object-cover object-bottom"
                  />
                  <span>{m.name}</span>
                </button>
              );
            })}
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="flex flex-col gap-3 md:flex-row">
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={`Add a 2027 resolution for ${authorProfile.name}... (e.g. "Actually go to Japan", "1900 CF", "Run a half marathon")`}
              className="flex-1 rounded-xl border border-white/10 bg-black/50 px-4 py-3 text-sm text-white placeholder:text-zinc-600 outline-none transition focus:border-white/30"
            />
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as Category)}
              className="rounded-xl border border-white/10 bg-black/50 px-3.5 py-3 text-xs font-medium text-zinc-200 outline-none"
            >
              {ALL_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="relative">
              <Target className="pointer-events-none absolute left-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500" />
              <input
                type="text"
                value={target}
                onChange={(e) => setTarget(e.target.value)}
                placeholder="Optional target (e.g. 50 movies, 1800 CF, 75 kgs)"
                className="w-full rounded-xl border border-white/10 bg-black/40 py-2.5 pl-9 pr-3.5 text-xs text-zinc-100 placeholder:text-zinc-600 outline-none focus:border-white/25"
              />
            </div>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Optional stakes or note (e.g. 'If I fail, I pay for dinner')"
              className="w-full rounded-xl border border-white/10 bg-black/40 px-3.5 py-2.5 text-xs text-zinc-100 placeholder:text-zinc-600 outline-none focus:border-white/25"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <button
              type="button"
              onClick={() => setShowCarryOver((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.03] px-3.5 py-2 text-xs font-medium text-zinc-300 transition hover:bg-white/10 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" style={{ color: authorProfile.accent }} />
              Run it back from 2026 ({carryOverCandidates.length} unfinished)
            </button>

            <button
              type="submit"
              disabled={!title.trim()}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl px-5 py-2.5 sm:w-auto font-display text-sm font-bold text-[#08080A] shadow-lg transition hover:brightness-110 disabled:opacity-40 cursor-pointer"
              style={{ backgroundColor: authorProfile.accent }}
            >
              <Plus className="h-4 w-4" /> Lock In for 2027
            </button>
          </div>
        </form>

        {/* Carry Over Drawer */}
        {showCarryOver && (
          <div className="mt-4 rounded-2xl border border-white/[0.08] bg-black/40 p-4">
            <div className="mb-2.5 flex items-center justify-between">
              <span className="font-mono text-[11px] uppercase tracking-wider text-zinc-400">
                Carry over {authorProfile.name}&rsquo;s unfinished 2026 goals
              </span>
              <span className="font-mono text-[10px] text-zinc-500">Tap to add to 2027</span>
            </div>
            {carryOverCandidates.length > 0 ? (
              <div className="flex max-h-52 flex-wrap gap-2 overflow-y-auto pr-1">
                {carryOverCandidates.map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => handleCarryOver(r.id)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-1.5 text-left text-xs text-zinc-200 transition hover:border-white/25 hover:bg-white/10 cursor-pointer"
                  >
                    <Plus className="h-3 w-3 shrink-0" style={{ color: authorProfile.accent }} />
                    <span className="line-clamp-1">{r.title}</span>
                  </button>
                ))}
              </div>
            ) : (
              <div className="text-xs text-zinc-500">
                Nothing left to carry over — either everything is crushed or already added to 2027!
              </div>
            )}
          </div>
        )}
      </section>

      {/* All 4 Friends' 2027 Lists */}
      <div className="grid gap-5 lg:grid-cols-2">
        {MEMBER_ORDER.map((id) => {
          const m = state.members[id];
          const list = m.resolutions2027 || [];
          return (
            <div
              key={id}
              className="flex flex-col rounded-3xl border border-white/[0.08] bg-[#111114] p-5 sm:p-6"
            >
              <div className="mb-4 flex items-center justify-between gap-3 border-b border-white/[0.06] pb-4">
                <div className="flex items-center gap-3">
                  <img
                    src={m.avatar}
                    alt={m.name}
                    className="h-11 w-11 rounded-2xl object-cover object-bottom border-2"
                    style={{ borderColor: m.accent }}
                  />
                  <div>
                    <h3 className="font-display text-xl font-extrabold text-white">
                      {m.name}&rsquo;s 2027
                    </h3>
                    <div className="font-mono text-[11px] text-zinc-500">
                      {list.length} {list.length === 1 ? 'resolution' : 'resolutions'} locked in
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedAuthor(id);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="inline-flex items-center gap-1 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-1.5 font-mono text-[11px] font-semibold text-zinc-200 transition hover:bg-white/10 cursor-pointer"
                >
                  <Plus className="h-3 w-3" style={{ color: m.accent }} /> Add
                </button>
              </div>

              {list.length > 0 ? (
                <div className="space-y-2.5">
                  {list.map((item, idx) => (
                    <div
                      key={item.id}
                      className="group flex items-start justify-between gap-3 rounded-2xl border border-white/[0.06] bg-black/35 p-3.5 transition hover:border-white/15"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="mb-1.5 flex flex-wrap items-center gap-1.5">
                          <span className="font-mono text-[10px] font-bold text-zinc-500">
                            #{idx + 1}
                          </span>
                          <span className="rounded-md border border-white/10 bg-white/[0.04] px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-zinc-400">
                            {item.category}
                          </span>
                          {item.target && (
                            <span
                              className="rounded-md px-1.5 py-0.5 font-mono text-[10px] font-bold"
                              style={{ backgroundColor: `${m.accent}20`, color: m.accent }}
                            >
                              {item.target}
                            </span>
                          )}
                          {item.carriedFrom2026 && (
                            <span className="inline-flex items-center gap-1 rounded-md border border-amber-500/30 bg-amber-500/10 px-1.5 py-0.5 font-mono text-[10px] text-amber-300">
                              <RotateCcw className="h-2.5 w-2.5" /> Run it back
                            </span>
                          )}
                        </div>
                        <div className="text-sm font-semibold text-zinc-100">{item.title}</div>
                        {item.note && (
                          <div className="mt-1 text-xs text-zinc-400">&ldquo;{item.note}&rdquo;</div>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => onDelete2027(id, item.id)}
                        title="Remove 2027 resolution"
                        className="shrink-0 rounded-lg p-1.5 text-zinc-600 transition hover:bg-rose-500/10 hover:text-rose-400 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="flex flex-1 flex-col items-center justify-center rounded-2xl border border-dashed border-white/10 bg-black/20 py-8 text-center">
                  <Sparkles className="h-6 w-6 text-zinc-600" />
                  <p className="mt-2 text-xs text-zinc-500">
                    No 2027 resolutions yet for {m.name}.
                  </p>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
