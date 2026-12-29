import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { toPng } from 'html-to-image';
import confetti from 'canvas-confetti';
import {
  Award,
  ChevronLeft,
  ChevronRight,
  Download,
  Flame,
  Pause,
  Play,
  Quote,
  Skull,
  Sparkles,
  Swords,
  Trophy,
  X,
} from 'lucide-react';
import { AppState, MemberId } from '../types';
import { computeGroupStats, computeMemberStats } from '../utils/analytics';
import { MEMBER_ORDER } from '../data/initialData';

export type WrappedTarget =
  | { type: 'group' }
  | { type: 'member'; memberId: MemberId };

interface WrappedExperienceProps {
  state: AppState;
  target: WrappedTarget;
  onClose: () => void;
  onSwitchTarget: (target: WrappedTarget) => void;
}

const SLIDE_DURATION_MS = 7500;

export const WrappedExperience: React.FC<WrappedExperienceProps> = ({
  state,
  target,
  onClose,
  onSwitchTarget,
}) => {
  const [slideIndex, setSlideIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const posterRef = useRef<HTMLDivElement>(null);
  const touchStartXRef = useRef<number | null>(null);

  const isGroup = target.type === 'group';
  const member = !isGroup ? state.members[target.memberId] : null;
  const memberStats = useMemo(() => (member ? computeMemberStats(member) : null), [member]);
  const groupStats = useMemo(() => computeGroupStats(state), [state]);

  const accent = isGroup ? '#FF3B5C' : member!.accent;
  const totalSlides = 8;

  // Reset slide index when switching target
  useEffect(() => {
    setSlideIndex(0);
    setPaused(false);
  }, [target]);

  // Celebratory confetti on the final poster slide
  useEffect(() => {
    if (slideIndex === totalSlides - 1) {
      confetti({
        particleCount: 70,
        spread: 80,
        origin: { y: 0.65 },
        colors: [accent, '#FFFFFF', '#FBBF24', '#22D3EE'],
        disableForReducedMotion: true,
      });
    }
  }, [slideIndex, accent]);

  const goNext = useCallback(() => {
    setSlideIndex((i) => (i < totalSlides - 1 ? i + 1 : i));
  }, []);

  const goPrev = useCallback(() => {
    setSlideIndex((i) => (i > 0 ? i - 1 : 0));
  }, []);

  // Auto-advance timer (stops on last slide)
  useEffect(() => {
    if (paused || slideIndex >= totalSlides - 1) return;
    const timer = setTimeout(goNext, SLIDE_DURATION_MS);
    return () => clearTimeout(timer);
  }, [paused, slideIndex, goNext]);

  // Keyboard navigation
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') goNext();
      else if (e.key === 'ArrowLeft') goPrev();
      else if (e.key === ' ') {
        e.preventDefault();
        setPaused((p) => !p);
      } else if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [goNext, goPrev, onClose]);

  const handleDownloadPoster = async () => {
    if (!posterRef.current) return;
    try {
      setDownloading(true);
      const dataUrl = await toPng(posterRef.current, {
        cacheBust: true,
        pixelRatio: 2,
        backgroundColor: '#08080A',
      });
      const link = document.createElement('a');
      link.download = isGroup
        ? `puree-cell-${state.year}-group-wrapped.png`
        : `puree-cell-${state.year}-${member!.id}-wrapped.png`;
      link.href = dataUrl;
      link.click();
    } catch (err) {
      console.error('Poster export failed:', err);
    } finally {
      setDownloading(false);
    }
  };

  // Distinct kinetic background gradients per slide
  const slideBg = useMemo(() => {
    const palettes = [
      `radial-gradient(circle at 20% 20%, ${accent}38 0%, #08080A 60%)`,
      `radial-gradient(circle at 80% 30%, ${accent}30 0%, #0A0A0E 65%)`,
      `radial-gradient(circle at 50% 85%, ${accent}2E 0%, #08080B 62%)`,
      `radial-gradient(circle at 15% 75%, ${accent}32 0%, #09090D 60%)`,
      `radial-gradient(circle at 85% 15%, #10B98130 0%, #08080A 60%)`,
      `radial-gradient(circle at 25% 25%, #F43F5E30 0%, #0A080B 60%)`,
      `radial-gradient(circle at 50% 40%, ${accent}42 0%, #070709 65%)`,
      `radial-gradient(circle at 50% 15%, ${accent}28 0%, #08080A 70%)`,
    ];
    return palettes[slideIndex % palettes.length];
  }, [slideIndex, accent]);

  return (
    <div
      className="fixed inset-0 z-50 flex h-[100dvh] flex-col overflow-hidden bg-[#08080A] text-white select-none"
      style={{ backgroundImage: slideBg }}
      onTouchStart={(e) => {
        touchStartXRef.current = e.touches[0]?.clientX ?? null;
      }}
      onTouchEnd={(e) => {
        if (touchStartXRef.current === null) return;
        const endX = e.changedTouches[0]?.clientX ?? touchStartXRef.current;
        const delta = endX - touchStartXRef.current;
        touchStartXRef.current = null;
        if (delta < -50) goNext();
        else if (delta > 50) goPrev();
      }}
    >
      {/* Subtle geometric grid overlay */}
      <div className="wrapped-grid pointer-events-none absolute inset-0 opacity-60" />

      {/* Top Chrome: Story Bars + Controls */}
      <div className="relative z-20 mx-auto w-full max-w-3xl px-4 pt-4 sm:px-6 sm:pt-6">
        {/* Progress bars */}
        <div className="grid grid-cols-8 gap-1.5">
          {Array.from({ length: totalSlides }).map((_, i) => (
            <button
              key={i}
              type="button"
              onClick={() => setSlideIndex(i)}
              className="h-1.5 overflow-hidden rounded-full bg-white/15 cursor-pointer"
              aria-label={`Slide ${i + 1}`}
            >
              {i < slideIndex && (
                <div className="h-full w-full rounded-full" style={{ backgroundColor: accent }} />
              )}
              {i === slideIndex && (
                <motion.div
                  key={`${isGroup ? 'group' : member!.id}-${slideIndex}-${paused}`}
                  initial={{ width: '0%' }}
                  animate={{ width: paused || slideIndex === totalSlides - 1 ? '100%' : '100%' }}
                  transition={{
                    duration:
                      paused || slideIndex === totalSlides - 1 ? 0 : SLIDE_DURATION_MS / 1000,
                    ease: 'linear',
                  }}
                  className="h-full rounded-full"
                  style={{ backgroundColor: accent }}
                />
              )}
            </button>
          ))}
        </div>

        {/* Header Row */}
        <div className="mt-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span
              className="h-2.5 w-2.5 rounded-full"
              style={{ backgroundColor: accent, boxShadow: `0 0 12px ${accent}` }}
            />
            <span className="font-mono text-xs font-bold uppercase tracking-widest text-zinc-200">
              {isGroup ? `Puree Cell // ${state.year} Wrapped` : `${member!.name} // ${state.year} Wrapped`}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setPaused((p) => !p)}
              className="rounded-full border border-white/10 bg-white/[0.06] p-2 text-zinc-200 transition hover:bg-white/15 cursor-pointer"
              title={paused ? 'Resume' : 'Pause'}
            >
              {paused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-full border border-white/10 bg-white/[0.06] p-2 text-zinc-200 transition hover:bg-white/15 cursor-pointer"
              title="Close Wrapped"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Main Slide Canvas */}
      <div className="relative z-10 flex flex-1 overflow-y-auto px-4 py-4 sm:px-8 sm:py-6">
        <div className="m-auto w-full max-w-2xl">
          <AnimatePresence mode="wait">
            <motion.div
              key={`${isGroup ? 'group' : member!.id}-${slideIndex}`}
              initial={{ opacity: 0, y: 24, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -20, scale: 0.97 }}
              transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            >
              {isGroup
                ? renderGroupSlide(
                    slideIndex,
                    state,
                    groupStats,
                    accent,
                    posterRef,
                    handleDownloadPoster,
                    downloading
                  )
                : renderMemberSlide(
                    slideIndex,
                    state.year,
                    member!,
                    memberStats!,
                    posterRef,
                    handleDownloadPoster,
                    downloading
                  )}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      {/* Bottom Controls + Quick Switcher */}
      <div className="relative z-20 mx-auto flex w-full max-w-3xl items-center justify-between gap-2 px-4 pb-4 pt-2 sm:px-6 sm:pb-6">
        {/* Quick switch between Group & Friends */}
        <div className="no-scrollbar flex min-w-0 flex-1 flex-nowrap items-center gap-1.5 overflow-x-auto py-0.5">
          <button
            type="button"
            onClick={() => onSwitchTarget({ type: 'group' })}
            className={`shrink-0 rounded-full px-3 py-1.5 font-mono text-[11px] font-semibold transition cursor-pointer ${
              isGroup
                ? 'bg-[#FF3B5C] text-white'
                : 'border border-white/10 bg-white/[0.04] text-zinc-400 hover:text-white'
            }`}
          >
            Group
          </button>
          {MEMBER_ORDER.map((id) => {
            const m = state.members[id];
            const active = !isGroup && target.memberId === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onSwitchTarget({ type: 'member', memberId: id })}
                className={`shrink-0 rounded-full px-3 py-1.5 font-mono text-[11px] font-semibold transition cursor-pointer ${
                  active
                    ? 'text-[#08080A]'
                    : 'border border-white/10 bg-white/[0.04] text-zinc-400 hover:text-white'
                }`}
                style={active ? { backgroundColor: m.accent } : undefined}
              >
                {m.name}
              </button>
            );
          })}
        </div>

        {/* Prev / Next */}
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <span className="mr-1 font-mono text-xs text-zinc-500">
            {slideIndex + 1} / {totalSlides}
          </span>
          <button
            type="button"
            onClick={goPrev}
            disabled={slideIndex === 0}
            className="flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-white/[0.06] text-white transition hover:bg-white/15 disabled:opacity-30 cursor-pointer"
            aria-label="Previous slide"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={goNext}
            disabled={slideIndex === totalSlides - 1}
            className="flex h-10 w-10 items-center justify-center rounded-full text-[#08080A] transition hover:brightness-110 disabled:opacity-30 cursor-pointer"
            style={{ backgroundColor: accent }}
            aria-label="Next slide"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/*                            PER-MEMBER SLIDES                               */
/* -------------------------------------------------------------------------- */
function renderMemberSlide(
  index: number,
  year: number,
  member: AppState['members'][MemberId],
  stats: ReturnType<typeof computeMemberStats>,
  posterRef: React.RefObject<HTMLDivElement | null>,
  onDownload: () => void,
  downloading: boolean
) {
  switch (index) {
    case 0:
      return (
        <div className="text-center">
          <motion.div
            initial={{ scale: 0.85, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: 0.05 }}
            className="mx-auto mb-5 h-28 w-28 sm:h-32 sm:w-32 overflow-hidden rounded-full border-[3px] shadow-2xl"
            style={{
              borderColor: member.accent,
              boxShadow: `0 0 40px ${member.accent}45`,
            }}
          >
            <img
              src={member.avatar}
              alt={member.name}
              className="h-full w-full object-cover object-bottom"
            />
          </motion.div>
          <motion.div
            initial={{ scale: 0.85, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: 0.1 }}
            className="inline-flex items-center gap-2 rounded-full border px-4 py-1.5 font-mono text-xs font-bold uppercase tracking-widest"
            style={{
              borderColor: `${member.accent}55`,
              backgroundColor: `${member.accent}18`,
              color: member.accent,
            }}
          >
            <Sparkles className="h-3.5 w-3.5" /> Puree Cell Group · {year} Edition
          </motion.div>
          <h1 className="mt-6 font-display text-5xl sm:text-7xl font-extrabold tracking-tight leading-[0.95]">
            {member.name}
            <span className="block" style={{ color: member.accent }}>
              WRAPPED.
            </span>
          </h1>
          <p className="mx-auto mt-5 max-w-md text-base sm:text-lg text-zinc-300">
            {member.tagline}
          </p>
          <div className="mt-8 inline-flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.04] px-5 py-3 font-mono text-sm text-zinc-300">
            <span>{stats.total} resolutions entered the ring.</span>
            <span style={{ color: member.accent }}>Let&rsquo;s see what survived.</span>
          </div>
        </div>
      );

    case 1:
      return (
        <div className="text-center">
          <div className="font-mono text-xs uppercase tracking-widest text-zinc-400">
            The {year} Verdict
          </div>
          <div
            className="mt-4 font-display text-7xl sm:text-9xl font-extrabold leading-none tracking-tighter"
            style={{ color: member.accent }}
          >
            {stats.score}%
          </div>
          <h2 className="mt-4 font-display text-2xl sm:text-4xl font-bold text-white">
            {stats.verdict}
          </h2>
          <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              { label: 'Crushed', val: stats.completed, color: '#34D399' },
              { label: 'In Progress', val: stats.inProgress, color: '#FBBF24' },
              { label: 'Plot Twists', val: stats.pivoted, color: '#38BDF8' },
              { label: 'Cooked', val: stats.cooked, color: '#FB7185' },
            ].map((item) => (
              <div
                key={item.label}
                className="rounded-2xl border border-white/10 bg-black/40 p-4 backdrop-blur"
              >
                <div className="font-mono text-3xl font-bold" style={{ color: item.color }}>
                  {item.val}
                </div>
                <div className="mt-1 font-mono text-[11px] uppercase tracking-wider text-zinc-400">
                  {item.label}
                </div>
              </div>
            ))}
          </div>
        </div>
      );

    case 2:
      return (
        <div>
          <div className="font-mono text-xs uppercase tracking-widest text-zinc-400">
            Where You Locked In
          </div>
          <h2 className="mt-2 font-display text-3xl sm:text-5xl font-extrabold text-white">
            Top Arena:{' '}
            <span style={{ color: member.accent }}>
              {stats.topCategory ? stats.topCategory.category : 'All-Rounder'}
            </span>
          </h2>
          <div className="mt-7 space-y-4">
            {stats.categoryBreakdown.map((cat, idx) => (
              <div key={cat.category} className="space-y-1.5">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-semibold text-zinc-100">{cat.category}</span>
                  <span className="font-mono text-xs text-zinc-400">
                    {cat.completed}/{cat.total} crushed · {cat.avgProgress}%
                  </span>
                </div>
                <div className="h-3 w-full overflow-hidden rounded-full bg-white/10">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${Math.max(4, cat.avgProgress)}%` }}
                    transition={{ delay: 0.1 + idx * 0.08, duration: 0.6 }}
                    className="h-full rounded-full"
                    style={{
                      backgroundColor: idx === 0 ? member.accent : 'rgba(255,255,255,0.45)',
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      );

    case 3: {
      const loggedMedia = member.resolutions
        .filter((r) => r.logLabel && r.entries && r.entries.length > 0)
        .flatMap((r) =>
          (r.entries || []).map((e) => ({
            ...e,
            kind: r.logLabel!,
          }))
        );
      return (
        <div>
          <div className="font-mono text-xs uppercase tracking-widest text-zinc-400">
            2026 By The Numbers
          </div>
          <h2 className="mt-2 font-display text-3xl sm:text-4xl font-extrabold text-white">
            The Official Receipt
          </h2>
          {stats.metricsSummary.length > 0 || loggedMedia.length > 0 ? (
            <div className="mt-6 space-y-4">
              {stats.metricsSummary.length > 0 && (
                <div className="rounded-3xl border border-white/15 bg-black/50 p-5 font-mono">
                  <div className="mb-3 flex items-center justify-between border-b border-dashed border-white/15 pb-3 text-xs text-zinc-400">
                    <span>PUREE CELL AUDIT // 2026</span>
                    <span>{member.handle.toUpperCase()}</span>
                  </div>
                  <div className="space-y-3">
                    {stats.metricsSummary.slice(0, 6).map((m) => (
                      <div
                        key={m.label}
                        className="flex items-center justify-between gap-4 text-xs sm:text-sm"
                      >
                        <span className="truncate text-zinc-200">{m.label}</span>
                        <span className="shrink-0 font-bold" style={{ color: member.accent }}>
                          {m.current} / {m.target} {m.unit}
                        </span>
                      </div>
                    ))}
                  </div>
                  <div className="mt-4 border-t border-dashed border-white/15 pt-3 text-right text-xs text-zinc-500">
                    {stats.notesWritten} stories · {loggedMedia.length} titles logged
                  </div>
                </div>
              )}

              {loggedMedia.length > 0 && (
                <div className="rounded-2xl border border-white/10 bg-black/45 p-4">
                  <div className="mb-2.5 font-mono text-[11px] uppercase tracking-widest text-zinc-400">
                    2026 Culture Shelf ({loggedMedia.length} logged)
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {loggedMedia.slice(0, 14).map((item) => (
                      <span
                        key={item.id}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.05] px-2.5 py-1 text-xs text-zinc-100"
                      >
                        <span className="font-mono text-[10px] uppercase text-zinc-400">
                          {item.kind}
                        </span>
                        <span className="font-medium">{item.title}</span>
                        {item.rating && (
                          <span className="font-mono text-[10px] text-amber-300">
                            ★{item.rating}
                          </span>
                        )}
                      </span>
                    ))}
                    {loggedMedia.length > 14 && (
                      <span className="rounded-lg bg-white/[0.04] px-2.5 py-1 font-mono text-xs text-zinc-400">
                        +{loggedMedia.length - 14} more
                      </span>
                    )}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="mt-6 rounded-3xl border border-white/10 bg-black/40 p-8 text-center">
              <Flame className="mx-auto h-10 w-10" style={{ color: member.accent }} />
              <p className="mt-3 text-base text-zinc-300">
                No numeric counters or titles logged yet — head back to your list to log your
                movies, books, CF rating, or mangas!
              </p>
            </div>
          )}
        </div>
      );
    }

    case 4:
      return (
        <div>
          <div className="flex items-center gap-2 font-mono text-xs uppercase tracking-widest text-emerald-400">
            <Trophy className="h-4 w-4" /> Hall of W&rsquo;s
          </div>
          <h2 className="mt-2 font-display text-3xl sm:text-4xl font-extrabold text-white">
            What You Actually Crushed
          </h2>

          {member.reflection.biggestW.trim() && (
            <div className="mt-5 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4">
              <div className="font-mono text-[11px] uppercase tracking-wider text-emerald-300">
                Your Biggest W of 2026
              </div>
              <p className="mt-1.5 text-base font-medium text-white">
                &ldquo;{member.reflection.biggestW}&rdquo;
              </p>
            </div>
          )}

          <div className="mt-5 space-y-2.5">
            {stats.highlights.length > 0 ? (
              stats.highlights.map((r) => (
                <div
                  key={r.id}
                  className="flex items-start justify-between gap-3 rounded-2xl border border-white/10 bg-black/40 p-3.5"
                >
                  <div>
                    <div className="text-sm font-semibold text-white">{r.title}</div>
                    {r.note.trim() && (
                      <div className="mt-1 text-xs text-zinc-400">&ldquo;{r.note}&rdquo;</div>
                    )}
                  </div>
                  <span className="shrink-0 rounded-lg bg-emerald-500/20 px-2 py-1 font-mono text-xs font-bold text-emerald-300">
                    {r.progress}%
                  </span>
                </div>
              ))
            ) : (
              <div className="rounded-2xl border border-white/10 bg-black/40 p-6 text-center text-sm text-zinc-400">
                Mark a few resolutions as Crushed to populate your Hall of W&rsquo;s!
              </div>
            )}
          </div>
        </div>
      );

    case 5:
      return (
        <div>
          <div className="flex items-center gap-2 font-mono text-xs uppercase tracking-widest text-rose-400">
            <Skull className="h-4 w-4" /> The Honest Section
          </div>
          <h2 className="mt-2 font-display text-3xl sm:text-4xl font-extrabold text-white">
            Plot Twists &amp; Cooked Goals
          </h2>

          {member.reflection.biggestL.trim() && (
            <div className="mt-5 rounded-2xl border border-rose-500/30 bg-rose-500/10 p-4">
              <div className="font-mono text-[11px] uppercase tracking-wider text-rose-300">
                Biggest L / Plot Twist
              </div>
              <p className="mt-1.5 text-base font-medium text-white">
                &ldquo;{member.reflection.biggestL}&rdquo;
              </p>
            </div>
          )}

          <div className="mt-5 space-y-2.5">
            {stats.cookedList.length > 0 ? (
              stats.cookedList.map((r) => (
                <div
                  key={r.id}
                  className="flex items-start justify-between gap-3 rounded-2xl border border-white/10 bg-black/40 p-3.5"
                >
                  <div>
                    <div className="text-sm font-semibold text-zinc-100">{r.title}</div>
                    {r.note.trim() && (
                      <div className="mt-1 text-xs text-zinc-400">&ldquo;{r.note}&rdquo;</div>
                    )}
                  </div>
                  <span
                    className={`shrink-0 rounded-lg px-2 py-1 font-mono text-[11px] font-bold uppercase ${
                      r.status === 'pivoted'
                        ? 'bg-sky-500/20 text-sky-300'
                        : 'bg-rose-500/20 text-rose-300'
                    }`}
                  >
                    {r.status === 'pivoted' ? 'Plot Twist' : 'Cooked'}
                  </span>
                </div>
              ))
            ) : (
              <div className="rounded-2xl border border-white/10 bg-black/40 p-6 text-center text-sm text-zinc-300">
                Zero goals marked Cooked yet. Either you&rsquo;re superhuman or still in denial.
              </div>
            )}
          </div>
        </div>
      );

    case 6:
      return (
        <div className="text-center">
          <div className="font-mono text-xs uppercase tracking-widest text-zinc-400">
            Your 2026 Archetype
          </div>
          <div
            className="mx-auto mt-6 inline-flex items-center gap-2 rounded-full px-5 py-2 font-mono text-sm font-extrabold tracking-widest text-[#08080A]"
            style={{ backgroundColor: member.accent }}
          >
            <Award className="h-4 w-4" /> {stats.archetype.badge}
          </div>
          <h2 className="mt-5 font-display text-4xl sm:text-6xl font-extrabold tracking-tight text-white">
            {stats.archetype.title}
          </h2>
          <p className="mx-auto mt-4 max-w-md text-base sm:text-lg text-zinc-300">
            {stats.archetype.subtitle}
          </p>

          {member.reflection.oneWordVibe.trim() && (
            <div className="mt-8 inline-block rounded-2xl border border-white/15 bg-black/50 px-6 py-4">
              <div className="font-mono text-[10px] uppercase tracking-widest text-zinc-500">
                Self-Declared 2026 Vibe
              </div>
              <div
                className="mt-1 font-display text-2xl font-extrabold uppercase tracking-wider"
                style={{ color: member.accent }}
              >
                {member.reflection.oneWordVibe}
              </div>
            </div>
          )}
        </div>
      );

    default:
      return (
        <div className="flex flex-col items-center">
          {/* Downloadable Spotify-Wrapped Style Poster */}
          <div
            ref={posterRef}
            className="relative w-full max-w-md overflow-hidden rounded-[2rem] border border-white/15 bg-[#0A0A0D] p-6 sm:p-7 shadow-2xl"
          >
            <div
              className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full blur-3xl"
              style={{ backgroundColor: `${member.accent}35` }}
            />
            <div className="relative">
              <div className="flex items-center justify-between font-mono text-[11px] uppercase tracking-widest text-zinc-400">
                <span>PUREE CELL // {year}</span>
                <span style={{ color: member.accent }}>WRAPPED</span>
              </div>

              <div className="mt-5 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3.5">
                  <img
                    src={member.avatar}
                    alt={member.name}
                    crossOrigin="anonymous"
                    className="h-14 w-14 rounded-2xl object-cover object-bottom border-2"
                    style={{ borderColor: member.accent }}
                  />
                  <div>
                    <h3 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-white">
                      {member.name}
                    </h3>
                    <div className="mt-0.5 font-mono text-xs text-zinc-400">
                      {stats.archetype.title}
                    </div>
                  </div>
                </div>
                <div
                  className="font-display text-5xl font-extrabold leading-none"
                  style={{ color: member.accent }}
                >
                  {stats.score}%
                </div>
              </div>

              <div className="mt-5 grid grid-cols-3 gap-2 rounded-2xl border border-white/10 bg-white/[0.03] p-3 text-center">
                <div>
                  <div className="font-mono text-xl font-bold text-emerald-400">
                    {stats.completed}
                  </div>
                  <div className="font-mono text-[10px] uppercase text-zinc-500">Crushed</div>
                </div>
                <div>
                  <div className="font-mono text-xl font-bold text-amber-400">
                    {stats.inProgress}
                  </div>
                  <div className="font-mono text-[10px] uppercase text-zinc-500">Active</div>
                </div>
                <div>
                  <div className="font-mono text-xl font-bold text-rose-400">{stats.cooked}</div>
                  <div className="font-mono text-[10px] uppercase text-zinc-500">Cooked</div>
                </div>
              </div>

              <div className="mt-5 space-y-2">
                <div className="font-mono text-[10px] uppercase tracking-widest text-zinc-500">
                  Top Arena &amp; Highlights
                </div>
                <div className="rounded-xl border border-white/10 bg-black/40 px-3.5 py-2.5 text-xs text-zinc-200">
                  <span className="font-bold" style={{ color: member.accent }}>
                    {stats.topCategory?.category ?? 'All-Rounder'}
                  </span>{' '}
                  · {stats.verdict}
                </div>
                {stats.highlights.slice(0, 2).map((h) => (
                  <div
                    key={h.id}
                    className="truncate rounded-xl border border-white/[0.06] bg-white/[0.02] px-3.5 py-2 text-xs text-zinc-300"
                  >
                    ✓ {h.title}
                  </div>
                ))}
              </div>

              {member.reflection.messageFor2027.trim() && (
                <div className="mt-4 rounded-xl border border-white/10 bg-black/50 p-3 text-xs italic text-zinc-300">
                  &ldquo;{member.reflection.messageFor2027}&rdquo;
                </div>
              )}

              <div className="mt-5 flex items-center justify-between border-t border-white/10 pt-3 font-mono text-[10px] uppercase tracking-widest text-zinc-500">
                <span>{member.reflection.oneWordVibe || stats.archetype.badge}</span>
                <span>PUREE CELL GROUP · {year}</span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onDownload}
            disabled={downloading}
            className="mt-5 inline-flex items-center gap-2 rounded-2xl px-6 py-3 font-display text-sm font-bold text-[#08080A] shadow-lg transition hover:brightness-110 cursor-pointer"
            style={{ backgroundColor: member.accent }}
          >
            <Download className="h-4 w-4" />
            {downloading ? 'Rendering PNG...' : `Download ${member.name}'s Wrapped Card`}
          </button>
        </div>
      );
  }
}

/* -------------------------------------------------------------------------- */
/*                              GROUP SLIDES                                  */
/* -------------------------------------------------------------------------- */
function renderGroupSlide(
  index: number,
  state: AppState,
  group: ReturnType<typeof computeGroupStats>,
  accent: string,
  posterRef: React.RefObject<HTMLDivElement | null>,
  onDownload: () => void,
  downloading: boolean
) {
  switch (index) {
    case 0:
      return (
        <div className="text-center">
          <div className="mb-6 flex items-center justify-center -space-x-3">
            {MEMBER_ORDER.map((id) => {
              const m = state.members[id];
              return (
                <img
                  key={id}
                  src={m.avatar}
                  alt={m.name}
                  className="h-16 w-16 sm:h-20 sm:w-20 rounded-full object-cover object-bottom border-2 shadow-xl"
                  style={{ borderColor: m.accent }}
                />
              );
            })}
          </div>
          <div className="inline-flex items-center gap-2 rounded-full border border-[#FF3B5C]/40 bg-[#FF3B5C]/15 px-4 py-1.5 font-mono text-xs font-bold uppercase tracking-widest text-[#FF7A91]">
            <Sparkles className="h-3.5 w-3.5" /> Official Year-End Archive
          </div>
          <h1 className="mt-6 font-display text-5xl sm:text-7xl font-extrabold leading-[0.95] tracking-tight">
            PUREE CELL
            <span className="block text-[#FF3B5C]">{state.year} WRAPPED.</span>
          </h1>
          <p className="mx-auto mt-5 max-w-md text-base sm:text-lg text-zinc-300">
            Prakhar. Anirudh. Akash. Akhand.
            <br />
            <span className="font-mono text-sm text-zinc-400">
              {group.totalResolutions} resolutions written in January. Time to check the receipts.
            </span>
          </p>
        </div>
      );

    case 1:
      return (
        <div className="text-center">
          <div className="font-mono text-xs uppercase tracking-widest text-zinc-400">
            Collective 2026 Score
          </div>
          <div className="mt-3 font-display text-7xl sm:text-9xl font-extrabold leading-none text-[#FF3B5C]">
            {group.groupScore}%
          </div>
          <p className="mt-3 text-base text-zinc-300">
            {group.totalCompleted} resolutions completely crushed across the squad.
          </p>
          <div className="mt-7 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              { label: 'Movies Logged', val: group.mediaTotals.movies },
              { label: 'Books Read', val: group.mediaTotals.books },
              { label: 'Mangas Read', val: group.mediaTotals.mangas },
              { label: 'Anime Watched', val: group.mediaTotals.anime },
            ].map((item) => (
              <div
                key={item.label}
                className="rounded-2xl border border-white/10 bg-black/45 p-4"
              >
                <div className="font-mono text-3xl font-bold text-white">{item.val}</div>
                <div className="mt-1 font-mono text-[10px] uppercase tracking-wider text-zinc-400">
                  {item.label}
                </div>
              </div>
            ))}
          </div>
        </div>
      );

    case 2:
      return (
        <div>
          <div className="font-mono text-xs uppercase tracking-widest text-zinc-400">
            The Puree Cell Standings
          </div>
          <h2 className="mt-2 font-display text-3xl sm:text-5xl font-extrabold text-white">
            2026 Leaderboard
          </h2>
          <div className="mt-6 space-y-4">
            {group.leaderboard.map((m, idx) => (
              <div
                key={m.memberId}
                className="rounded-2xl border border-white/10 bg-black/45 p-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-lg font-extrabold text-zinc-500">
                      #{idx + 1}
                    </span>
                    <img
                      src={m.avatar}
                      alt={m.name}
                      className="h-10 w-10 rounded-full object-cover object-bottom border"
                      style={{ borderColor: m.accent }}
                    />
                    <div>
                      <div className="font-display text-xl font-bold text-white">{m.name}</div>
                      <div className="font-mono text-xs text-zinc-400">{m.archetype.title}</div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-mono text-2xl font-extrabold" style={{ color: m.accent }}>
                      {m.score}%
                    </div>
                    <div className="font-mono text-[11px] text-zinc-500">
                      {m.completed}/{m.total} crushed
                    </div>
                  </div>
                </div>
                <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-white/10">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${Math.max(4, m.score)}%` }}
                    transition={{ delay: 0.12 * idx, duration: 0.6 }}
                    className="h-full rounded-full"
                    style={{ backgroundColor: m.accent }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      );

    case 3:
      return (
        <div>
          <div className="flex items-center gap-2 font-mono text-xs uppercase tracking-widest text-[#FF7A91]">
            <Swords className="h-4 w-4" /> Shared Quests Showdown
          </div>
          <h2 className="mt-2 font-display text-3xl sm:text-4xl font-extrabold text-white">
            Same Goal, Different Chaos
          </h2>
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            {group.sharedQuests.slice(0, 4).map((q) => (
              <div
                key={q.id}
                className="rounded-2xl border border-white/10 bg-black/45 p-4"
              >
                <div className="font-display text-sm font-bold text-white">{q.title}</div>
                <div className="mt-3 space-y-2">
                  {q.entries.map((e) => (
                    <div key={e.memberId} className="flex items-center justify-between text-xs">
                      <span className="font-semibold" style={{ color: e.accent }}>
                        {e.name}
                      </span>
                      <span className="font-mono text-zinc-300">
                        {e.resolution.metric
                          ? `${e.resolution.metric.current}/${e.resolution.metric.target} ${e.resolution.metric.unit}`
                          : `${e.resolution.progress}%`}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      );

    case 4:
      return (
        <div>
          <div className="flex items-center gap-2 font-mono text-xs uppercase tracking-widest text-amber-400">
            <Trophy className="h-4 w-4" /> Puree Cell Awards
          </div>
          <h2 className="mt-2 font-display text-3xl sm:text-4xl font-extrabold text-white">
            2026 Group Superlatives
          </h2>
          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            {[
              {
                title: 'Most Locked In',
                winner: group.superlatives.mostDisciplined,
                detail: `${group.superlatives.mostDisciplined.score}% overall score`,
              },
              {
                title: 'Most Ambitious List',
                winner: group.superlatives.mostAmbitious,
                detail: `${group.superlatives.mostAmbitious.total} resolutions in 2026`,
              },
              {
                title: 'Culture Vulture',
                winner: group.superlatives.cultureVulture,
                detail: 'Dominated movies, books, anime & games',
              },
              {
                title: 'Most Honest Survivor',
                winner: group.superlatives.mostHonestCooked,
                detail: `${group.superlatives.mostHonestCooked.cooked} goals marked Cooked`,
              },
            ].map((item) => (
              <div
                key={item.title}
                className="flex items-center gap-3.5 rounded-2xl border border-white/10 bg-black/45 p-4"
              >
                <img
                  src={item.winner.avatar}
                  alt={item.winner.name}
                  className="h-12 w-12 shrink-0 rounded-xl object-cover object-bottom border"
                  style={{ borderColor: item.winner.accent }}
                />
                <div className="min-w-0">
                  <div className="font-mono text-[11px] uppercase tracking-wider text-zinc-400">
                    {item.title}
                  </div>
                  <div
                    className="mt-0.5 font-display text-2xl font-extrabold"
                    style={{ color: item.winner.accent }}
                  >
                    {item.winner.name}
                  </div>
                  <div className="mt-0.5 font-mono text-xs text-zinc-400">{item.detail}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      );

    case 5:
      return (
        <div>
          <div className="font-mono text-xs uppercase tracking-widest text-emerald-400">
            Peak Moments
          </div>
          <h2 className="mt-2 font-display text-3xl sm:text-4xl font-extrabold text-white">
            The Boys&rsquo; Biggest W&rsquo;s
          </h2>
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            {MEMBER_ORDER.map((id) => {
              const m = state.members[id];
              const topDone = m.resolutions.find((r) => r.status === 'completed');
              const quote =
                m.reflection.biggestW.trim() ||
                (topDone ? `Crushed: ${topDone.title}` : 'Still typing up the 2026 receipts...');
              return (
                <div
                  key={id}
                  className="rounded-2xl border border-white/10 bg-black/45 p-4"
                >
                  <div className="flex items-center gap-2.5">
                    <img
                      src={m.avatar}
                      alt={m.name}
                      className="h-8 w-8 rounded-full object-cover object-bottom border"
                      style={{ borderColor: m.accent }}
                    />
                    <div className="font-display text-lg font-bold" style={{ color: m.accent }}>
                      {m.name}
                    </div>
                  </div>
                  <p className="mt-2.5 text-sm text-zinc-200">&ldquo;{quote}&rdquo;</p>
                </div>
              );
            })}
          </div>
        </div>
      );

    case 6:
      return (
        <div>
          <div className="flex items-center gap-2 font-mono text-xs uppercase tracking-widest text-sky-400">
            <Quote className="h-4 w-4" /> Signing Off 2026
          </div>
          <h2 className="mt-2 font-display text-3xl sm:text-4xl font-extrabold text-white">
            Messages for 2027
          </h2>
          <div className="mt-5 space-y-3">
            {MEMBER_ORDER.map((id) => {
              const m = state.members[id];
              const msg =
                m.reflection.messageFor2027.trim() ||
                `Japan trip 2027? ${m.name} hasn't written a 2027 note yet.`;
              return (
                <div
                  key={id}
                  className="flex items-start gap-3 rounded-2xl border border-white/10 bg-black/45 p-4"
                >
                  <img
                    src={m.avatar}
                    alt={m.name}
                    className="h-9 w-9 shrink-0 rounded-full object-cover object-bottom border"
                    style={{ borderColor: m.accent }}
                  />
                  <div>
                    <span className="font-display text-sm font-bold" style={{ color: m.accent }}>
                      {m.name}
                    </span>
                    <p className="mt-0.5 text-sm text-zinc-200">&ldquo;{msg}&rdquo;</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      );

    default:
      return (
        <div className="flex flex-col items-center">
          <div
            ref={posterRef}
            className="relative w-full max-w-md overflow-hidden rounded-[2rem] border border-white/15 bg-[#0A0A0D] p-6 sm:p-7 shadow-2xl"
          >
            <div
              className="pointer-events-none absolute -right-16 -top-16 h-60 w-60 rounded-full blur-3xl"
              style={{ backgroundColor: `${accent}35` }}
            />
            <div className="relative">
              <div className="flex items-center justify-between font-mono text-[11px] uppercase tracking-widest text-zinc-400">
                <span>PUREE CELL GROUP</span>
                <span className="text-[#FF3B5C]">{state.year} WRAPPED</span>
              </div>

              <div className="mt-4 flex items-end justify-between">
                <div>
                  <h3 className="font-display text-3xl font-extrabold tracking-tight text-white">
                    THE SQUAD
                  </h3>
                  <div className="mt-0.5 font-mono text-xs text-zinc-400">
                    {group.totalCompleted} / {group.totalResolutions} Resolutions Crushed
                  </div>
                </div>
                <div className="font-display text-5xl font-extrabold leading-none text-[#FF3B5C]">
                  {group.groupScore}%
                </div>
              </div>

              <div className="mt-5 space-y-2.5">
                {group.leaderboard.map((m, idx) => (
                  <div
                    key={m.memberId}
                    className="flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.03] px-3.5 py-2.5"
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="font-mono text-xs font-bold text-zinc-500">#{idx + 1}</span>
                      <img
                        src={m.avatar}
                        alt={m.name}
                        crossOrigin="anonymous"
                        className="h-7 w-7 rounded-full object-cover object-bottom border"
                        style={{ borderColor: m.accent }}
                      />
                      <span className="font-display text-sm font-bold text-white">{m.name}</span>
                      <span className="font-mono text-[10px] text-zinc-400">
                        · {m.archetype.badge}
                      </span>
                    </div>
                    <span className="font-mono text-sm font-bold" style={{ color: m.accent }}>
                      {m.score}%
                    </span>
                  </div>
                ))}
              </div>

              <div className="mt-5 grid grid-cols-3 gap-2 rounded-xl border border-white/10 bg-black/50 p-3 text-center font-mono">
                <div>
                  <div className="text-base font-bold text-white">{group.mediaTotals.movies}</div>
                  <div className="text-[9px] uppercase text-zinc-500">Movies</div>
                </div>
                <div>
                  <div className="text-base font-bold text-white">{group.mediaTotals.mangas}</div>
                  <div className="text-[9px] uppercase text-zinc-500">Mangas</div>
                </div>
                <div>
                  <div className="text-base font-bold text-white">{group.mediaTotals.books}</div>
                  <div className="text-[9px] uppercase text-zinc-500">Books</div>
                </div>
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-white/10 pt-3 font-mono text-[10px] uppercase tracking-widest text-zinc-500">
                <span>PRAKHAR · ANIRUDH · AKASH · AKHAND</span>
                <span>{state.year}</span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onDownload}
            disabled={downloading}
            className="mt-5 inline-flex items-center gap-2 rounded-2xl bg-[#FF3B5C] px-6 py-3 font-display text-sm font-bold text-white shadow-lg shadow-[#FF3B5C]/20 transition hover:bg-[#FF2449] cursor-pointer"
          >
            <Download className="h-4 w-4" />
            {downloading ? 'Rendering PNG...' : 'Download Group Wrapped Card'}
          </button>
        </div>
      );
  }
}
