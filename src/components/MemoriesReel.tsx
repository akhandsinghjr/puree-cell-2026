import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Film,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  Shuffle,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { ALBUM_TITLE, ALBUM_URL, MEMORY_PHOTOS, MemoryPhoto } from '../data/memoriesData';

type ReelMode = 'highlights' | 'all';
type SpeedPreset = 'chill' | 'vibe' | 'hype';

const SPEED_MS: Record<SpeedPreset, number> = {
  chill: 4500,
  vibe: 2800,
  hype: 1400,
};

function shuffleArray<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/** Warm lo-fi ambient chord progression using Web Audio API (no external MP3 needed) */
class AmbientSynth {
  private ctx: AudioContext | null = null;
  private timer: number | null = null;
  private masterGain: GainNode | null = null;
  private step = 0;

  // Nostalgic warm chords (Hz): Cmaj9 -> Am9 -> Fmaj9 -> G6
  private chords = [
    [261.63, 329.63, 392.0, 493.88, 587.33],
    [220.0, 261.63, 329.63, 392.0, 493.88],
    [174.61, 220.0, 261.63, 329.63, 392.0],
    [196.0, 246.94, 293.66, 329.63, 440.0],
  ];

  start() {
    if (this.ctx) return;
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    this.ctx = new AudioCtx();
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = 0.08;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 900;
    this.masterGain.connect(filter);
    filter.connect(this.ctx.destination);

    const playChord = () => {
      if (!this.ctx || !this.masterGain) return;
      const now = this.ctx.currentTime;
      const notes = this.chords[this.step % this.chords.length];
      this.step++;

      notes.forEach((freq, idx) => {
        if (!this.ctx || !this.masterGain) return;
        const osc = this.ctx.createOscillator();
        const noteGain = this.ctx.createGain();
        osc.type = idx === 0 ? 'sine' : 'triangle';
        osc.frequency.setValueAtTime(freq, now);

        noteGain.gain.setValueAtTime(0.0001, now);
        noteGain.gain.exponentialRampToValueAtTime(idx === 0 ? 0.35 : 0.16, now + 0.65);
        noteGain.gain.exponentialRampToValueAtTime(0.0001, now + 3.8);

        osc.connect(noteGain);
        noteGain.connect(this.masterGain);
        osc.start(now);
        osc.stop(now + 3.9);
      });
    };

    playChord();
    this.timer = window.setInterval(playChord, 3600);
  }

  stop() {
    if (this.timer !== null) {
      clearInterval(this.timer);
      this.timer = null;
    }
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
      this.masterGain = null;
    }
  }
}

export const MemoriesReel: React.FC = () => {
  const [mode, setMode] = useState<ReelMode>('highlights');
  const [speed, setSpeed] = useState<SpeedPreset>('vibe');
  const [deck, setDeck] = useState<MemoryPhoto[]>(() =>
    shuffleArray(MEMORY_PHOTOS).slice(0, 30)
  );
  const [currentIdx, setCurrentIdx] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [theaterOpen, setTheaterOpen] = useState(false);
  const [musicOn, setMusicOn] = useState(false);
  const [visibleCount, setVisibleCount] = useState(36);

  const synthRef = useRef<AmbientSynth | null>(null);
  const touchStartX = useRef<number | null>(null);
  const playerTopRef = useRef<HTMLDivElement>(null);

  const currentPhoto = deck[currentIdx] || MEMORY_PHOTOS[0];

  // Clean up audio on unmount
  useEffect(() => {
    return () => {
      synthRef.current?.stop();
    };
  }, []);

  const toggleMusic = () => {
    if (musicOn) {
      synthRef.current?.stop();
      setMusicOn(false);
    } else {
      if (!synthRef.current) synthRef.current = new AmbientSynth();
      synthRef.current.start();
      setMusicOn(true);
    }
  };

  const handleModeChange = (nextMode: ReelMode) => {
    setMode(nextMode);
    setCurrentIdx(0);
    if (nextMode === 'highlights') {
      setDeck(shuffleArray(MEMORY_PHOTOS).slice(0, 30));
    } else {
      setDeck([...MEMORY_PHOTOS]);
    }
  };

  const handleShuffle = () => {
    const shuffled = shuffleArray(MEMORY_PHOTOS);
    setDeck(mode === 'highlights' ? shuffled.slice(0, 30) : shuffled);
    setCurrentIdx(0);
    setPlaying(true);
  };

  const goNext = useCallback(() => {
    setCurrentIdx((i) => (i + 1) % deck.length);
  }, [deck.length]);

  const goPrev = useCallback(() => {
    setCurrentIdx((i) => (i - 1 + deck.length) % deck.length);
  }, [deck.length]);

  // Auto-advance slideshow
  useEffect(() => {
    if (!playing || deck.length === 0) return;
    const id = window.setInterval(goNext, SPEED_MS[speed]);
    return () => clearInterval(id);
  }, [playing, speed, goNext, deck.length]);

  // Preload next 2 photos for silky transitions
  useEffect(() => {
    [1, 2].forEach((offset) => {
      const next = deck[(currentIdx + offset) % deck.length];
      if (next) {
        const img = new Image();
        img.src = `${next.baseUrl}=w1200`;
      }
    });
  }, [currentIdx, deck]);

  // Keyboard shortcuts in theater mode
  useEffect(() => {
    if (!theaterOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') goNext();
      else if (e.key === 'ArrowLeft') goPrev();
      else if (e.key === ' ') {
        e.preventDefault();
        setPlaying((p) => !p);
      } else if (e.key === 'Escape') {
        setTheaterOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [theaterOpen, goNext, goPrev]);

  const handleSelectFromGrid = (photo: MemoryPhoto) => {
    const idxInDeck = deck.findIndex((p) => p.id === photo.id);
    if (idxInDeck >= 0) {
      setCurrentIdx(idxInDeck);
    } else {
      setMode('all');
      const allIdx = MEMORY_PHOTOS.findIndex((p) => p.id === photo.id);
      setDeck([...MEMORY_PHOTOS]);
      setCurrentIdx(allIdx >= 0 ? allIdx : 0);
    }
    setPlaying(true);
    playerTopRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  // Alternate subtle Ken Burns direction per slide
  const kenBurns = useMemo(() => {
    const even = currentIdx % 2 === 0;
    return {
      initial: { scale: even ? 1.0 : 1.08, x: even ? -8 : 8, opacity: 0 },
      animate: { scale: even ? 1.08 : 1.0, x: even ? 8 : -8, opacity: 1 },
      exit: { opacity: 0 },
    };
  }, [currentIdx]);

  const renderStage = (isFull: boolean) => (
    <div
      className={
        isFull
          ? 'fixed inset-0 z-50 flex h-[100dvh] flex-col bg-[#050507] text-white select-none'
          : 'relative overflow-hidden rounded-3xl border border-white/10 bg-[#0A0A0D] shadow-2xl select-none'
      }
      onTouchStart={(e) => {
        touchStartX.current = e.touches[0]?.clientX ?? null;
      }}
      onTouchEnd={(e) => {
        if (touchStartX.current === null) return;
        const delta = (e.changedTouches[0]?.clientX ?? touchStartX.current) - touchStartX.current;
        touchStartX.current = null;
        if (delta < -45) goNext();
        else if (delta > 45) goPrev();
      }}
    >
      {/* Cinema Canvas */}
      <div
        className={`relative w-full overflow-hidden bg-black ${
          isFull ? 'flex-1' : 'aspect-[4/5] sm:aspect-[16/9] max-h-[72vh]'
        }`}
      >
        {/* Blurred color-matched ambient background */}
        <img
          src={`${currentPhoto.baseUrl}=w600`}
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full scale-110 object-cover opacity-40 blur-3xl transition-all duration-700"
        />

        {/* Subtle film vignette */}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-black/45 z-10" />

        {/* Foreground Photo with Ken Burns motion */}
        <AnimatePresence mode="wait">
          <motion.div
            key={currentPhoto.id}
            initial={kenBurns.initial}
            animate={kenBurns.animate}
            exit={kenBurns.exit}
            transition={{
              opacity: { duration: 0.45 },
              scale: { duration: SPEED_MS[speed] / 1000 + 0.6, ease: 'linear' },
              x: { duration: SPEED_MS[speed] / 1000 + 0.6, ease: 'linear' },
            }}
            className="absolute inset-0 flex items-center justify-center p-2 sm:p-4"
          >
            <img
              src={`${currentPhoto.baseUrl}=w1400`}
              alt={`Puree Cell 2026 memory ${currentIdx + 1}`}
              className="max-h-full max-w-full rounded-xl object-contain shadow-2xl"
            />
          </motion.div>
        </AnimatePresence>

        {/* Top Overlay Bar */}
        <div className="absolute inset-x-0 top-0 z-20 flex items-center justify-between gap-2 p-3.5 sm:p-5">
          <div className="flex items-center gap-2 rounded-full border border-white/15 bg-black/50 px-3 py-1 backdrop-blur-md">
            <span className="h-2 w-2 animate-pulse rounded-full bg-[#FF3B5C]" />
            <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-white">
              {ALBUM_TITLE}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <span className="rounded-full border border-white/15 bg-black/50 px-2.5 py-1 font-mono text-[11px] text-zinc-200 backdrop-blur-md">
              {currentIdx + 1} / {deck.length}
            </span>
            <button
              type="button"
              onClick={toggleMusic}
              title={musicOn ? 'Mute ambient soundtrack' : 'Play ambient soundtrack'}
              className={`flex h-8 w-8 items-center justify-center rounded-full border backdrop-blur-md transition cursor-pointer ${
                musicOn
                  ? 'border-[#B8FF3B]/50 bg-[#B8FF3B]/20 text-[#B8FF3B]'
                  : 'border-white/15 bg-black/50 text-zinc-200 hover:bg-white/15'
              }`}
            >
              {musicOn ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={() => setTheaterOpen((v) => !v)}
              title={isFull ? 'Exit Fullscreen' : 'Fullscreen Theater'}
              className="flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-black/50 text-zinc-200 backdrop-blur-md transition hover:bg-white/15 cursor-pointer"
            >
              {isFull ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {/* Left / Right Tap Arrows */}
        <button
          type="button"
          onClick={goPrev}
          aria-label="Previous photo"
          className="absolute left-2.5 top-1/2 z-20 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/15 bg-black/45 text-white backdrop-blur-md transition hover:bg-black/75 cursor-pointer"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>
        <button
          type="button"
          onClick={goNext}
          aria-label="Next photo"
          className="absolute right-2.5 top-1/2 z-20 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/15 bg-black/45 text-white backdrop-blur-md transition hover:bg-black/75 cursor-pointer"
        >
          <ChevronRight className="h-5 w-5" />
        </button>

        {/* Bottom Overlay Controls */}
        <div className="absolute inset-x-0 bottom-0 z-20 p-3.5 sm:p-5">
          {/* Progress Bar */}
          <div className="mb-3 h-1 w-full overflow-hidden rounded-full bg-white/20">
            <div
              className="h-full rounded-full bg-[#FF3B5C] transition-all duration-300"
              style={{ width: `${((currentIdx + 1) / deck.length) * 100}%` }}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setPlaying((p) => !p)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3.5 py-2 font-display text-xs font-bold text-[#08080A] transition hover:bg-zinc-200 cursor-pointer"
              >
                {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5 fill-current" />}
                {playing ? 'Pause' : 'Play'}
              </button>

              <button
                type="button"
                onClick={handleShuffle}
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-black/50 px-3 py-2 text-xs font-semibold text-white backdrop-blur-md transition hover:bg-white/15 cursor-pointer"
              >
                <Shuffle className="h-3.5 w-3.5" /> Shuffle
              </button>
            </div>

            {/* Speed Selector */}
            <div className="flex items-center gap-1 rounded-xl border border-white/15 bg-black/50 p-1 backdrop-blur-md">
              {(['chill', 'vibe', 'hype'] as SpeedPreset[]).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setSpeed(s)}
                  className={`rounded-lg px-2.5 py-1 font-mono text-[10px] font-bold uppercase transition cursor-pointer ${
                    speed === s ? 'bg-[#FF3B5C] text-white' : 'text-zinc-300 hover:text-white'
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div ref={playerTopRef} className="space-y-8">
      {/* Header Banner */}
      <div className="flex flex-col justify-between gap-4 rounded-3xl border border-white/[0.08] bg-[#111114] p-5 sm:flex-row sm:items-center sm:p-7">
        <div>
          <div className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-widest text-[#FF6B84]">
            <Film className="h-3.5 w-3.5" /> Google Photos · {MEMORY_PHOTOS.length} Memories
          </div>
          <h2 className="mt-1.5 font-display text-2xl sm:text-4xl font-extrabold tracking-tight text-white">
            Puree Cell // 2026 Memories Reel
          </h2>
          <p className="mt-1 text-sm text-zinc-400">
            Turn on the ambient soundtrack, hit Fullscreen, and relive the year.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 rounded-xl border border-white/10 bg-black/40 p-1">
            <button
              type="button"
              onClick={() => handleModeChange('highlights')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                mode === 'highlights'
                  ? 'bg-white text-[#08080A]'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              <Sparkles className="h-3.5 w-3.5" /> 30 Highlights
            </button>
            <button
              type="button"
              onClick={() => handleModeChange('all')}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                mode === 'all' ? 'bg-white text-[#08080A]' : 'text-zinc-400 hover:text-white'
              }`}
            >
              All {MEMORY_PHOTOS.length}
            </button>
          </div>

          <a
            href={ALBUM_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2 text-xs font-semibold text-zinc-200 transition hover:bg-white/10"
          >
            Google Photos <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>
      </div>

      {/* Main Cinema Stage */}
      {!theaterOpen && renderStage(false)}
      {theaterOpen && renderStage(true)}

      {/* Photo Wall */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-display text-xl font-bold text-white">
            Full Album Wall{' '}
            <span className="font-mono text-xs font-normal text-zinc-500">
              ({MEMORY_PHOTOS.length} photos — tap any to play)
            </span>
          </h3>
        </div>

        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
          {MEMORY_PHOTOS.slice(0, visibleCount).map((photo, idx) => {
            const isCurrent = currentPhoto.id === photo.id;
            return (
              <button
                key={photo.id}
                type="button"
                onClick={() => handleSelectFromGrid(photo)}
                className={`group relative aspect-square overflow-hidden rounded-2xl border bg-[#111114] transition cursor-pointer ${
                  isCurrent
                    ? 'border-[#FF3B5C] ring-2 ring-[#FF3B5C]/40'
                    : 'border-white/[0.06] hover:border-white/25'
                }`}
              >
                <img
                  src={`${photo.baseUrl}=w480`}
                  alt={`Memory ${idx + 1}`}
                  loading="lazy"
                  className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                />
                <span className="absolute bottom-1.5 right-1.5 rounded-md bg-black/65 px-1.5 py-0.5 font-mono text-[10px] text-zinc-300 opacity-0 backdrop-blur-sm transition group-hover:opacity-100">
                  #{idx + 1}
                </span>
              </button>
            );
          })}
        </div>

        {visibleCount < MEMORY_PHOTOS.length && (
          <div className="pt-2 text-center">
            <button
              type="button"
              onClick={() => setVisibleCount((c) => Math.min(MEMORY_PHOTOS.length, c + 36))}
              className="inline-flex items-center gap-2 rounded-2xl border border-white/15 bg-white/[0.05] px-6 py-3 font-display text-sm font-bold text-white transition hover:bg-white/10 cursor-pointer"
            >
              Load More Photos ({MEMORY_PHOTOS.length - visibleCount} remaining)
            </button>
          </div>
        )}
      </section>
    </div>
  );
};
