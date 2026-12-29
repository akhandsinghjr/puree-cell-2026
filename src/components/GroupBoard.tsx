import React from 'react';
import { ArrowUpRight, Camera, Play, Swords, Trophy } from 'lucide-react';
import { AppState, MemberId } from '../types';
import { MEMBER_ORDER } from '../data/initialData';
import { computeGroupStats } from '../utils/analytics';

interface GroupBoardProps {
  state: AppState;
  onSelectMember: (id: MemberId) => void;
  onOpenMemberWrapped: (id: MemberId) => void;
  onOpenGroupWrapped: () => void;
}

export const GroupBoard: React.FC<GroupBoardProps> = ({
  state,
  onSelectMember,
  onOpenMemberWrapped,
  onOpenGroupWrapped,
}) => {
  const group = computeGroupStats(state);

  return (
    <div className="space-y-8">
      {/* Group Wrapped Hero Banner */}
      <div className="relative overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-[#151519] via-[#101014] to-[#1A0D12] p-6 sm:p-8">
        <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-[#FF3B5C]/15 blur-3xl" />
        <div className="relative flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex -space-x-2.5">
                {group.memberStats.map((m) => (
                  <img
                    key={m.memberId}
                    src={m.avatar}
                    alt={m.name}
                    className="h-9 w-9 rounded-full object-cover object-bottom ring-2 ring-[#111114]"
                    style={{ borderColor: m.accent }}
                  />
                ))}
              </div>
              <div className="inline-flex items-center gap-2 rounded-full border border-[#FF3B5C]/30 bg-[#FF3B5C]/10 px-3 py-1 font-mono text-xs uppercase tracking-widest text-[#FF6B84]">
                Puree Cell // {state.year} Combined Scoreboard
              </div>
            </div>
            <h2 className="mt-3 font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-white">
              4 Friends. {group.totalResolutions} Resolutions. {group.groupScore}% Done.
            </h2>
            <p className="mt-2 max-w-2xl text-sm sm:text-base text-zinc-400">
              {group.totalCompleted} crushed, {group.totalInProgress} in progress,{' '}
              {group.totalPivoted} plot twists, and {group.totalCooked} honestly cooked.
            </p>
          </div>
          {state.year === 2026 && (
            <button
              type="button"
              onClick={onOpenGroupWrapped}
              className="inline-flex shrink-0 items-center justify-center gap-2.5 rounded-2xl bg-[#FF3B5C] px-6 py-4 font-display text-base font-bold text-white shadow-lg shadow-[#FF3B5C]/20 transition hover:scale-[1.02] hover:bg-[#FF2449] active:scale-[0.99] cursor-pointer"
            >
              <Play className="h-4 w-4 fill-current" />
              Play Group Wrapped
            </button>
          )}
        </div>
      </div>

      {/* Member Leaderboard Cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {group.leaderboard.map((m, idx) => (
          <div
            key={m.memberId}
            className="group relative flex flex-col justify-between rounded-3xl border border-white/[0.08] bg-[#111114] p-5 transition hover:border-white/20"
          >
            <div>
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs font-bold text-zinc-500">
                  #{idx + 1} {idx === 0 && m.score > 0 ? '👑' : ''}
                </span>
                <span
                  className="rounded-full px-2.5 py-0.5 font-mono text-[11px] font-bold"
                  style={{ backgroundColor: `${m.accent}20`, color: m.accent }}
                >
                  {m.archetype.badge}
                </span>
              </div>

              <div className="mt-4 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <img
                    src={m.avatar}
                    alt={m.name}
                    className="h-12 w-12 rounded-2xl object-cover object-bottom ring-2"
                    style={{ '--tw-ring-color': m.accent } as React.CSSProperties}
                  />
                  <div>
                    <h3 className="font-display text-2xl font-extrabold leading-tight text-white">
                      {m.name}
                    </h3>
                    <p className="mt-0.5 text-xs text-zinc-400">{m.verdict}</p>
                  </div>
                </div>
                <span className="font-mono text-2xl font-bold" style={{ color: m.accent }}>
                  {m.score}%
                </span>
              </div>

              {/* Progress bar */}
              <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-white/[0.06]">
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{ width: `${m.score}%`, backgroundColor: m.accent }}
                />
              </div>

              {/* Mini stats */}
              <div className="mt-4 grid grid-cols-3 gap-2 rounded-2xl border border-white/[0.05] bg-black/30 p-3 text-center">
                <div>
                  <div className="font-mono text-base font-bold text-emerald-400">{m.completed}</div>
                  <div className="text-[10px] uppercase tracking-wider text-zinc-500">Crushed</div>
                </div>
                <div>
                  <div className="font-mono text-base font-bold text-amber-400">{m.inProgress}</div>
                  <div className="text-[10px] uppercase tracking-wider text-zinc-500">Active</div>
                </div>
                <div>
                  <div className="font-mono text-base font-bold text-rose-400">{m.cooked}</div>
                  <div className="text-[10px] uppercase tracking-wider text-zinc-500">Cooked</div>
                </div>
              </div>
            </div>

            <div className="mt-5 flex items-center gap-2">
              <button
                type="button"
                onClick={() => onSelectMember(m.memberId)}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-xs font-semibold text-zinc-200 transition hover:bg-white/10 cursor-pointer"
              >
                Edit List <ArrowUpRight className="h-3.5 w-3.5" />
              </button>
              {state.year === 2026 && (
                <button
                  type="button"
                  onClick={() => onOpenMemberWrapped(m.memberId)}
                  className="flex items-center justify-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold text-[#08080A] transition hover:brightness-110 cursor-pointer"
                  style={{ backgroundColor: m.accent }}
                >
                  <Play className="h-3 w-3 fill-current" /> Wrapped
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Shared Quests Showdown */}
      {group.sharedQuests.length > 0 && (
      <div className="rounded-3xl border border-white/[0.08] bg-[#111114] p-5 sm:p-7">
        <div className="mb-6 flex items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 font-mono text-xs uppercase tracking-widest text-zinc-400">
              <Swords className="h-3.5 w-3.5 text-[#FF3B5C]" />
              Head-to-Head Comparisons
            </div>
            <h3 className="mt-1 font-display text-2xl font-bold text-white">
              Shared Quests Showdown
            </h3>
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {group.sharedQuests.map((quest) => (
            <div
              key={quest.id}
              className="rounded-2xl border border-white/[0.06] bg-black/30 p-4 sm:p-5"
            >
              <div className="mb-3">
                <h4 className="font-display text-base font-bold text-white">{quest.title}</h4>
                <p className="text-xs text-zinc-500">{quest.subtitle}</p>
              </div>
              <div className="space-y-2.5">
                {quest.entries.map((entry) => (
                  <div key={entry.memberId} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-zinc-200">{entry.name}</span>
                      <span className="font-mono text-zinc-400">
                        {entry.resolution.metric
                          ? `${entry.resolution.metric.current}/${entry.resolution.metric.target} ${entry.resolution.metric.unit}`
                          : `${entry.resolution.progress}%`}
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/[0.06]">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{
                          width: `${entry.resolution.progress}%`,
                          backgroundColor: entry.accent,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
      )}

      {/* Squad Time Capsule (Jan 1 vs Dec 27) when anyone has uploaded a photo */}
      {MEMBER_ORDER.some(
        (id) => state.members[id].timeCapsule?.jan1 || state.members[id].timeCapsule?.dec27
      ) && (
        <div className="rounded-3xl border border-white/[0.08] bg-[#111114] p-5 sm:p-7">
          <div className="mb-5 flex items-center gap-2 font-mono text-xs uppercase tracking-widest text-zinc-400">
            <Camera className="h-3.5 w-3.5 text-[#B8FF3B]" />
            {state.year} Squad Time Capsule · Jan 1 vs Dec 27
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            {MEMBER_ORDER.map((id) => {
              const m = state.members[id];
              const tc = m.timeCapsule;
              if (!tc?.jan1 && !tc?.dec27) return null;
              return (
                <div
                  key={id}
                  className="rounded-2xl border border-white/[0.06] bg-black/35 p-4"
                >
                  <div className="mb-3 flex items-center justify-between">
                    <span className="font-display text-base font-bold" style={{ color: m.accent }}>
                      {m.name}
                    </span>
                    <button
                      type="button"
                      onClick={() => onSelectMember(id)}
                      className="font-mono text-[11px] text-zinc-400 hover:text-white cursor-pointer"
                    >
                      Open page →
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-2.5">
                    {(['jan1', 'dec27'] as const).map((slot) => {
                      const p = tc[slot];
                      return (
                        <div key={slot} className="space-y-1">
                          <div className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                            {slot === 'jan1' ? `Jan 1, ${state.year}` : `Dec 27, ${state.year}`}
                          </div>
                          {p ? (
                            <div className="aspect-[4/3] overflow-hidden rounded-xl border border-white/10 bg-black">
                              <img
                                src={p.dataUrl}
                                alt={`${m.name} ${slot}`}
                                className="h-full w-full object-cover"
                              />
                            </div>
                          ) : (
                            <div className="flex aspect-[4/3] items-center justify-center rounded-xl border border-dashed border-white/10 bg-white/[0.02] font-mono text-[10px] text-zinc-600">
                              Waiting...
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Superlatives Preview */}
      <div className="rounded-3xl border border-white/[0.08] bg-[#111114] p-5 sm:p-7">
        <div className="mb-5 flex items-center gap-2 font-mono text-xs uppercase tracking-widest text-zinc-400">
          <Trophy className="h-3.5 w-3.5 text-[#FBBF24]" />
          Live Puree Cell Superlatives
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              label: 'Most Locked In',
              winner: group.superlatives.mostDisciplined,
              stat: `${group.superlatives.mostDisciplined.score}% overall`,
            },
            {
              label: 'Most Ambitious List',
              winner: group.superlatives.mostAmbitious,
              stat: `${group.superlatives.mostAmbitious.total} resolutions`,
            },
            {
              label: 'Culture Vulture',
              winner: group.superlatives.cultureVulture,
              stat: 'Movies, Anime & Books',
            },
            {
              label: 'Most Receipts Written',
              winner: group.superlatives.bestStoryteller,
              stat: `${group.superlatives.bestStoryteller.notesWritten} stories logged`,
            },
          ].map((award) => (
            <div
              key={award.label}
              className="flex items-center gap-3 rounded-2xl border border-white/[0.06] bg-black/30 p-4"
            >
              <img
                src={award.winner.avatar}
                alt={award.winner.name}
                className="h-11 w-11 shrink-0 rounded-xl object-cover object-bottom ring-1 ring-white/15"
              />
              <div className="min-w-0">
                <div className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                  {award.label}
                </div>
                <div
                  className="mt-0.5 truncate font-display text-lg font-bold"
                  style={{ color: award.winner.accent }}
                >
                  {award.winner.name}
                </div>
                <div className="font-mono text-[11px] text-zinc-400">{award.stat}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
