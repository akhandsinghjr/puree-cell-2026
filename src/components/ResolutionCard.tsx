import React, { useState } from 'react';
import confetti from 'canvas-confetti';
import {
  BookOpen,
  Check,
  Clock,
  Film,
  Flame,
  Gamepad2,
  ListPlus,
  MessageSquare,
  Minus,
  Plus,
  Shuffle,
  Skull,
  Sparkles,
  Star,
  Trash2,
  Tv,
  X,
} from 'lucide-react';
import { MediaLogEntry, Resolution, ResolutionStatus } from '../types';

interface ResolutionCardProps {
  resolution: Resolution;
  accent: string;
  onChange: (updated: Resolution) => void;
  onDelete?: () => void;
}

const STATUS_OPTIONS: Array<{
  id: ResolutionStatus;
  label: string;
  icon: React.FC<{ className?: string }>;
  activeClass: string;
}> = [
  {
    id: 'completed',
    label: 'Crushed',
    icon: Check,
    activeClass: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/50',
  },
  {
    id: 'in_progress',
    label: 'In Progress',
    icon: Flame,
    activeClass: 'bg-amber-500/20 text-amber-300 border-amber-500/50',
  },
  {
    id: 'pivoted',
    label: 'Plot Twist',
    icon: Shuffle,
    activeClass: 'bg-sky-500/20 text-sky-300 border-sky-500/50',
  },
  {
    id: 'cooked',
    label: 'Cooked',
    icon: Skull,
    activeClass: 'bg-rose-500/20 text-rose-300 border-rose-500/50',
  },
  {
    id: 'not_started',
    label: 'Pending',
    icon: Clock,
    activeClass: 'bg-zinc-800 text-zinc-300 border-zinc-600',
  },
];

export const ResolutionCard: React.FC<ResolutionCardProps> = ({
  resolution,
  accent,
  onChange,
  onDelete,
}) => {
  const [noteOpen, setNoteOpen] = useState(resolution.note.trim().length > 0);
  const [logOpen, setLogOpen] = useState(Boolean(resolution.entries && resolution.entries.length > 0));
  const [entryTitle, setEntryTitle] = useState('');
  const [entryRating, setEntryRating] = useState<number>(0);

  const entries = resolution.entries || [];

  const getLogIcon = () => {
    switch (resolution.logLabel) {
      case 'Movie':
        return Film;
      case 'Book':
      case 'Manga':
        return BookOpen;
      case 'Game':
        return Gamepad2;
      case 'Anime':
      case 'TV Series':
        return Tv;
      default:
        return ListPlus;
    }
  };
  const LogIcon = getLogIcon();

  const handleAddEntry = () => {
    const clean = entryTitle.trim();
    if (!clean) return;
    const newEntry: MediaLogEntry = {
      id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title: clean,
      rating: entryRating > 0 ? entryRating : undefined,
      addedAt: new Date().toISOString(),
    };
    const nextEntries = [newEntry, ...entries];

    let nextMetric = resolution.metric ? { ...resolution.metric } : undefined;
    let nextProgress = resolution.progress;
    let nextStatus = resolution.status;

    if (nextMetric) {
      // Keep metric at least as high as the number of logged titles
      nextMetric.current = Math.max(nextMetric.current + 1, nextEntries.length);
      nextProgress = Math.min(100, Math.round((nextMetric.current / nextMetric.target) * 100));
      if (nextProgress >= 100) {
        nextStatus = 'completed';
      } else if (nextStatus === 'not_started') {
        nextStatus = 'in_progress';
      }
    } else if (nextStatus === 'not_started') {
      nextStatus = 'in_progress';
      nextProgress = Math.max(nextProgress, 25);
    }

    onChange({
      ...resolution,
      status: nextStatus,
      progress: nextProgress,
      metric: nextMetric,
      entries: nextEntries,
    });
    setEntryTitle('');
    setEntryRating(0);
  };

  const handleRemoveEntry = (entryId: string) => {
    const nextEntries = entries.filter((e) => e.id !== entryId);
    let nextMetric = resolution.metric ? { ...resolution.metric } : undefined;
    let nextProgress = resolution.progress;
    let nextStatus = resolution.status;

    if (nextMetric && nextMetric.current === entries.length) {
      nextMetric.current = nextEntries.length;
      nextProgress = Math.min(100, Math.round((nextMetric.current / nextMetric.target) * 100));
      if (nextProgress < 100 && nextStatus === 'completed') {
        nextStatus = nextMetric.current > 0 ? 'in_progress' : 'not_started';
      }
    }

    onChange({
      ...resolution,
      status: nextStatus,
      progress: nextProgress,
      metric: nextMetric,
      entries: nextEntries,
    });
  };

  const handleStatusChange = (status: ResolutionStatus) => {
    let nextProgress = resolution.progress;
    let nextMetric = resolution.metric ? { ...resolution.metric } : undefined;

    if (status === 'completed') {
      nextProgress = 100;
      if (nextMetric && nextMetric.current === 0) {
        nextMetric.current = nextMetric.target;
      }
      confetti({
        particleCount: 36,
        spread: 55,
        origin: { y: 0.72 },
        colors: [accent, '#FFFFFF', '#F4F4F0'],
        disableForReducedMotion: true,
      });
    } else if (status === 'not_started') {
      nextProgress = 0;
    } else if (status === 'in_progress' && nextProgress === 0) {
      nextProgress = 50;
    } else if (status === 'in_progress' && nextProgress === 100) {
      nextProgress = 75;
    } else if (status === 'cooked') {
      nextProgress = Math.min(nextProgress, 10);
    } else if (status === 'pivoted' && nextProgress === 0) {
      nextProgress = 60;
    }

    onChange({
      ...resolution,
      status,
      progress: nextProgress,
      metric: nextMetric,
    });
  };

  const handleMetricChange = (nextVal: number) => {
    if (!resolution.metric) return;
    const clamped = Math.max(0, Number(nextVal.toFixed(1)));
    const pct = resolution.metric.isExactTarget
      ? clamped === resolution.metric.target
        ? 100
        : Math.max(0, Math.min(99, Math.round((1 - Math.abs(clamped - resolution.metric.target) / resolution.metric.target) * 100)))
      : Math.min(100, Math.round((clamped / resolution.metric.target) * 100));

    let nextStatus = resolution.status;
    if (pct >= 100) {
      nextStatus = 'completed';
    } else if (clamped > 0 && (resolution.status === 'not_started' || resolution.status === 'completed')) {
      nextStatus = 'in_progress';
    } else if (clamped === 0 && resolution.status === 'in_progress') {
      nextStatus = 'not_started';
    }

    onChange({
      ...resolution,
      status: nextStatus,
      progress: pct,
      metric: {
        ...resolution.metric,
        current: clamped,
      },
    });
  };

  const isCompleted = resolution.status === 'completed';

  return (
    <div
      className={`group relative rounded-2xl border transition-all duration-200 ${
        isCompleted
          ? 'bg-[#111314] border-emerald-500/30'
          : 'bg-[#111114] border-white/[0.08] hover:border-white/[0.16]'
      }`}
    >
      {/* Top progress hairline */}
      <div className="h-[2px] w-full overflow-hidden rounded-t-2xl bg-white/[0.04]">
        <div
          className="h-full transition-all duration-300"
          style={{
            width: `${resolution.progress}%`,
            backgroundColor: isCompleted ? '#34D399' : resolution.status === 'cooked' ? '#F43F5E' : accent,
          }}
        />
      </div>

      <div className="p-4 sm:p-5">
        {/* Header Row */}
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="mb-2 flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center rounded-md border border-white/10 bg-white/[0.04] px-2 py-0.5 font-mono text-[11px] uppercase tracking-wider text-zinc-400">
                {resolution.category}
              </span>
              {resolution.isBonus && (
                <span
                  className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 font-mono text-[11px] uppercase tracking-wider"
                  style={{ backgroundColor: `${accent}20`, color: accent }}
                >
                  <Sparkles className="h-3 w-3" /> Bonus W
                </span>
              )}
              {resolution.sharedQuest && (
                <span className="inline-flex items-center rounded-md border border-white/10 bg-white/[0.02] px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                  Shared Quest
                </span>
              )}
            </div>

            <h3
              className={`text-[15px] sm:text-base font-semibold leading-snug tracking-tight ${
                isCompleted ? 'text-white' : 'text-zinc-100'
              }`}
            >
              {resolution.title}
            </h3>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <span
              className="font-mono text-sm font-bold tabular-nums"
              style={{
                color: isCompleted
                  ? '#34D399'
                  : resolution.status === 'cooked'
                    ? '#FB7185'
                    : resolution.progress > 0
                      ? accent
                      : '#71717A',
              }}
            >
              {resolution.progress}%
            </span>
            {resolution.isBonus && onDelete && (
              <button
                type="button"
                onClick={onDelete}
                title="Remove bonus item"
                className="rounded-lg p-1.5 text-zinc-500 transition hover:bg-rose-500/10 hover:text-rose-400"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>

        {/* Status Pills */}
        <div className="mt-4 flex flex-wrap items-center gap-1.5">
          {STATUS_OPTIONS.map((opt) => {
            const Icon = opt.icon;
            const active = resolution.status === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => handleStatusChange(opt.id)}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-all cursor-pointer ${
                  active
                    ? opt.activeClass
                    : 'border-white/[0.06] bg-white/[0.02] text-zinc-400 hover:border-white/15 hover:text-zinc-200'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {opt.label}
              </button>
            );
          })}

          {resolution.logLabel && (
            <button
              type="button"
              onClick={() => setLogOpen((v) => !v)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-all cursor-pointer ${
                logOpen || entries.length > 0
                  ? 'border-white/25 bg-white/[0.08] text-white'
                  : 'border-white/[0.06] bg-transparent text-zinc-400 hover:border-white/15 hover:text-zinc-200'
              }`}
            >
              <LogIcon className="h-3.5 w-3.5" style={{ color: accent }} />
              {entries.length > 0
                ? `${entries.length} ${resolution.logLabel}${entries.length === 1 ? '' : 's'} logged`
                : `Log ${resolution.logLabel}s`}
            </button>
          )}

          <button
            type="button"
            onClick={() => setNoteOpen((v) => !v)}
            className={`${resolution.logLabel ? '' : 'ml-auto '}inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-all cursor-pointer ${
              noteOpen || resolution.note.trim()
                ? 'border-white/20 bg-white/[0.07] text-zinc-100'
                : 'border-white/[0.06] bg-transparent text-zinc-400 hover:border-white/15 hover:text-zinc-200'
            }`}
          >
            <MessageSquare className="h-3.5 w-3.5" />
            {resolution.note.trim() ? 'Story added' : 'Add story'}
          </button>
        </div>

        {/* Numeric Counter OR Progress Slider */}
        <div className="mt-3.5 flex flex-wrap items-center gap-3">
          {resolution.metric ? (
            <div className="flex w-full flex-wrap items-center justify-between gap-2.5 rounded-xl border border-white/[0.06] bg-black/30 px-3 py-2">
              <span className="font-mono text-[11px] sm:text-xs text-zinc-400">
                {resolution.metric.isExactTarget ? 'Current vs Target' : 'Logged Progress'}
              </span>
              <div className="flex items-center gap-1.5 sm:gap-2">
                <button
                  type="button"
                  onClick={() =>
                    handleMetricChange(resolution.metric!.current - (resolution.metric!.step || 1))
                  }
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 bg-white/[0.04] text-zinc-300 transition hover:bg-white/10 cursor-pointer"
                  aria-label="Decrease"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <input
                  type="number"
                  step={resolution.metric.step || 1}
                  min={0}
                  value={resolution.metric.current}
                  onChange={(e) => handleMetricChange(parseFloat(e.target.value) || 0)}
                  className="w-16 sm:w-20 rounded-lg border border-white/10 bg-[#0A0A0C] px-1.5 py-1 text-center font-mono text-sm font-semibold text-white outline-none focus:border-white/30"
                />
                <button
                  type="button"
                  onClick={() =>
                    handleMetricChange(resolution.metric!.current + (resolution.metric!.step || 1))
                  }
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 bg-white/[0.04] text-zinc-300 transition hover:bg-white/10 cursor-pointer"
                  aria-label="Increase"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
                <span className="font-mono text-xs text-zinc-400">
                  / {resolution.metric.target} {resolution.metric.unit}
                </span>
              </div>
            </div>
          ) : (
            (resolution.status === 'in_progress' || resolution.status === 'pivoted') && (
              <div className="flex w-full items-center gap-3 rounded-xl border border-white/[0.06] bg-black/30 px-3 py-2">
                <span className="font-mono text-[11px] uppercase tracking-wider text-zinc-500">
                  Progress
                </span>
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={5}
                  value={resolution.progress}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    onChange({
                      ...resolution,
                      progress: val,
                      status: val === 100 ? 'completed' : resolution.status,
                    });
                  }}
                  style={{ accentColor: accent }}
                  className="h-1.5 flex-1 cursor-pointer appearance-none rounded-lg bg-zinc-800"
                />
              </div>
            )
          )}
        </div>

        {/* Media / Reading Log Drawer */}
        {resolution.logLabel && logOpen && (
          <div className="mt-3.5 rounded-xl border border-white/[0.08] bg-black/40 p-3">
            <div className="mb-2 flex items-center justify-between">
              <span className="flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-zinc-400">
                <LogIcon className="h-3.5 w-3.5" style={{ color: accent }} />
                {resolution.logLabel} Log
              </span>
              <span className="font-mono text-[10px] text-zinc-500">
                {entries.length} logged
              </span>
            </div>

            {/* Add entry row */}
            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                type="text"
                value={entryTitle}
                onChange={(e) => setEntryTitle(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddEntry();
                  }
                }}
                placeholder={`Type ${resolution.logLabel.toLowerCase()} title & press Enter...`}
                className="flex-1 rounded-lg border border-white/10 bg-[#0A0A0C] px-3 py-1.5 text-xs text-white placeholder:text-zinc-600 outline-none focus:border-white/30"
              />
              <div className="flex items-center justify-between gap-2">
                {/* Optional 1-5 star rating */}
                <div className="flex items-center gap-0.5 rounded-lg border border-white/10 bg-[#0A0A0C] px-2 py-1">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setEntryRating((prev) => (prev === star ? 0 : star))}
                      title={`Rate ${star}/5`}
                      className="p-0.5 cursor-pointer"
                    >
                      <Star
                        className={`h-3.5 w-3.5 transition ${
                          star <= entryRating
                            ? 'fill-amber-400 text-amber-400'
                            : 'text-zinc-600 hover:text-zinc-400'
                        }`}
                      />
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={handleAddEntry}
                  disabled={!entryTitle.trim()}
                  className="inline-flex shrink-0 items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-bold text-[#08080A] transition hover:brightness-110 disabled:opacity-40 cursor-pointer"
                  style={{ backgroundColor: accent }}
                >
                  <Plus className="h-3.5 w-3.5" /> Log
                </button>
              </div>
            </div>

            {/* Logged entries list */}
            {entries.length > 0 && (
              <div className="mt-2.5 flex max-h-44 flex-wrap gap-1.5 overflow-y-auto pr-1">
                {entries.map((entry, idx) => (
                  <span
                    key={entry.id}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1 text-xs text-zinc-200"
                  >
                    <span className="font-mono text-[10px] text-zinc-500">
                      #{entries.length - idx}
                    </span>
                    <span className="font-medium">{entry.title}</span>
                    {entry.rating && (
                      <span className="inline-flex items-center gap-0.5 font-mono text-[10px] text-amber-300">
                        ★{entry.rating}
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => handleRemoveEntry(entry.id)}
                      className="ml-0.5 text-zinc-500 transition hover:text-rose-400 cursor-pointer"
                      aria-label={`Remove ${entry.title}`}
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Expandable Story Note */}
        {noteOpen && (
          <div className="mt-3">
            <textarea
              rows={2}
              value={resolution.note}
              onChange={(e) => onChange({ ...resolution, note: e.target.value })}
              placeholder="What actually happened in 2026? Drop the receipts, excuses, or plot twists..."
              className="w-full resize-none rounded-xl border border-white/10 bg-black/40 px-3.5 py-2.5 text-sm text-zinc-100 placeholder:text-zinc-600 outline-none transition focus:border-white/25"
            />
          </div>
        )}
      </div>
    </div>
  );
};
