import React, { useEffect, useMemo, useRef, useState } from 'react';
import confetti from 'canvas-confetti';
import {
  Cloud,
  Film,
  HardDrive,
  LayoutGrid,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Share2,
  Sparkles,
  Target,
} from 'lucide-react';
import { AppState, Category, MemberId, MemberReflection, MemberTimeCapsule, Resolution } from './types';
import { AppYear, createInitialState, MEMBER_ORDER } from './data/initialData';
import { ALL_CATEGORIES, computeGroupStats, computeMemberStats } from './utils/analytics';
import {
  loadInitialState,
  mergeWithInitial,
  saveFullStateRemote,
  saveMemberRemote,
  saveToLocal,
  SyncMode,
} from './utils/storage';
import { ResolutionCard } from './components/ResolutionCard';
import { MemberReflections } from './components/MemberReflections';
import { TimeCapsulePhotos } from './components/TimeCapsulePhotos';
import { GroupBoard } from './components/GroupBoard';
import { MemoriesReel } from './components/MemoriesReel';
import { DarkDropdown } from './components/DarkDropdown';
import { SyncModal } from './components/SyncModal';
import { WrappedExperience, WrappedTarget } from './components/WrappedExperience';

type ActiveTab = MemberId | 'group' | 'memories';

const LOG_LABEL_OPTIONS = ['', 'Movie', 'Book', 'Manga', 'Anime', 'TV Series', 'Game'] as const;

export function App() {
  const [activeYear, setActiveYear] = useState<AppYear>(2027);
  const [stateByYear, setStateByYear] = useState<Record<AppYear, AppState>>(() => ({
    2026: createInitialState(2026),
    2027: createInitialState(2027),
  }));
  const [syncMode, setSyncMode] = useState<SyncMode>('local');
  const [savingStatus, setSavingStatus] = useState<'idle' | 'saving' | 'saved'>('idle');
  const [refreshing, setRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState<ActiveTab>('prakhar');
  const [selectedCategory, setSelectedCategory] = useState<Category | 'All'>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [wrappedTarget, setWrappedTarget] = useState<WrappedTarget | null>(null);
  const [syncModalOpen, setSyncModalOpen] = useState(false);

  // Add bonus achievement state (2026)
  const [bonusTitle, setBonusTitle] = useState('');
  const [bonusCategory, setBonusCategory] = useState<Category>('Side Quests');
  const [showBonusForm, setShowBonusForm] = useState(false);

  // Add 2027 resolution composer state
  const [new2027Title, setNew2027Title] = useState('');
  const [new2027Category, setNew2027Category] = useState<Category>('Code & Craft');
  const [new2027TargetNum, setNew2027TargetNum] = useState('');
  const [new2027TargetUnit, setNew2027TargetUnit] = useState('');
  const [new2027LogLabel, setNew2027LogLabel] = useState<string>('');
  const [showCarryOver, setShowCarryOver] = useState(false);

  const saveTimersRef = useRef<Record<string, ReturnType<typeof setTimeout>>>({});

  const state = stateByYear[activeYear];

  // Initial load for both 2026 and 2027 from server / Upstash / localStorage
  useEffect(() => {
    let mounted = true;
    Promise.all([loadInitialState(2026), loadInitialState(2027)]).then(([res26, res27]) => {
      if (!mounted) return;
      setStateByYear({
        2026: res26.state,
        2027: res27.state,
      });
      setSyncMode(res26.mode);
    });
    return () => {
      mounted = false;
    };
  }, []);

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      const [res26, res27] = await Promise.all([loadInitialState(2026), loadInitialState(2027)]);
      setStateByYear({
        2026: res26.state,
        2027: res27.state,
      });
      setSyncMode(res26.mode);
    } finally {
      setRefreshing(false);
    }
  };

  const persistMemberUpdate = (nextState: AppState, memberId: MemberId, year: AppYear) => {
    saveToLocal(nextState, year);
    const timerKey = `${year}-${memberId}`;
    if (syncMode !== 'local') {
      setSavingStatus('saving');
      clearTimeout(saveTimersRef.current[timerKey]);
      saveTimersRef.current[timerKey] = setTimeout(async () => {
        const ok = await saveMemberRemote(syncMode, memberId, nextState.members[memberId], year);
        setSavingStatus(ok ? 'saved' : 'idle');
      }, 450);
    } else {
      setSavingStatus('saved');
      clearTimeout(saveTimersRef.current.local);
      saveTimersRef.current.local = setTimeout(() => setSavingStatus('idle'), 1200);
    }
  };

  const updateYearState = (
    year: AppYear,
    memberId: MemberId,
    updater: (member: AppState['members'][MemberId]) => AppState['members'][MemberId]
  ) => {
    setStateByYear((prev) => {
      const prevYear = prev[year];
      const nextMember = {
        ...updater(prevYear.members[memberId]),
        lastUpdated: new Date().toISOString(),
      };
      const nextYearState: AppState = {
        ...prevYear,
        updatedAt: new Date().toISOString(),
        members: { ...prevYear.members, [memberId]: nextMember },
      };
      persistMemberUpdate(nextYearState, memberId, year);
      return { ...prev, [year]: nextYearState };
    });
  };

  const handleResolutionChange = (memberId: MemberId, updated: Resolution) => {
    updateYearState(activeYear, memberId, (member) => ({
      ...member,
      resolutions: member.resolutions.map((r) => (r.id === updated.id ? updated : r)),
    }));
  };

  const handleReflectionChange = (memberId: MemberId, reflection: MemberReflection) => {
    updateYearState(activeYear, memberId, (member) => ({
      ...member,
      reflection,
    }));
  };

  const handleTimeCapsuleChange = (memberId: MemberId, timeCapsule: MemberTimeCapsule) => {
    updateYearState(activeYear, memberId, (member) => ({
      ...member,
      timeCapsule,
    }));
  };

  const handleAddBonus = (memberId: MemberId) => {
    if (!bonusTitle.trim()) return;
    const newRes: Resolution = {
      id: `bonus-${memberId}-${Date.now()}`,
      title: bonusTitle.trim(),
      category: bonusCategory,
      status: 'completed',
      progress: 100,
      note: '',
      isBonus: true,
    };
    updateYearState(activeYear, memberId, (member) => ({
      ...member,
      resolutions: [newRes, ...member.resolutions],
    }));
    setBonusTitle('');
    setShowBonusForm(false);
  };

  const handleAdd2027Resolution = (memberId: MemberId, e?: React.FormEvent) => {
    e?.preventDefault();
    const clean = new2027Title.trim();
    if (!clean) return;

    const targetNum = parseFloat(new2027TargetNum);
    const hasMetric = !Number.isNaN(targetNum) && targetNum > 0;

    const newRes: Resolution = {
      id: `r27-${memberId}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title: clean,
      category: new2027Category,
      status: 'not_started',
      progress: 0,
      note: '',
      metric: hasMetric
        ? {
            target: targetNum,
            current: 0,
            unit: new2027TargetUnit.trim() || 'count',
            step: targetNum >= 100 ? 10 : 1,
          }
        : undefined,
      logLabel: new2027LogLabel || undefined,
      entries: new2027LogLabel ? [] : undefined,
    };

    updateYearState(2027, memberId, (member) => ({
      ...member,
      resolutions: [newRes, ...member.resolutions],
    }));

    confetti({
      particleCount: 28,
      spread: 50,
      origin: { y: 0.65 },
      colors: [stateByYear[2027].members[memberId].accent, '#FFFFFF'],
      disableForReducedMotion: true,
    });

    setNew2027Title('');
    setNew2027TargetNum('');
    setNew2027TargetUnit('');
    setNew2027LogLabel('');
  };

  const handleCarryOverFrom2026 = (memberId: MemberId, res2026: Resolution) => {
    const carried: Resolution = {
      id: `r27-${memberId}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title: res2026.title,
      category: res2026.category,
      status: 'not_started',
      progress: 0,
      note: '',
      metric: res2026.metric ? { ...res2026.metric, current: 0 } : undefined,
      logLabel: res2026.logLabel,
      entries: res2026.logLabel ? [] : undefined,
      sharedQuest: res2026.sharedQuest,
    };

    updateYearState(2027, memberId, (member) => ({
      ...member,
      resolutions: [carried, ...member.resolutions],
    }));
  };

  const handleDeleteResolution = (memberId: MemberId, resId: string) => {
    updateYearState(activeYear, memberId, (member) => ({
      ...member,
      resolutions: member.resolutions.filter((r) => r.id !== resId),
    }));
  };

  const handleMergeMember = (memberId: MemberId, incomingMember: AppState['members'][MemberId]) => {
    setStateByYear((prev) => {
      const prevYear = prev[activeYear];
      const merged = mergeWithInitial(
        {
          ...prevYear,
          members: {
            ...prevYear.members,
            [memberId]: incomingMember,
          },
        },
        activeYear
      );
      persistMemberUpdate(merged, memberId, activeYear);
      return { ...prev, [activeYear]: merged };
    });
  };

  const handleImportFullState = (incoming: AppState) => {
    const merged = mergeWithInitial(incoming, activeYear);
    setStateByYear((prev) => ({ ...prev, [activeYear]: merged }));
    saveToLocal(merged, activeYear);
    if (syncMode !== 'local') {
      saveFullStateRemote(syncMode, merged, activeYear);
    }
  };

  const groupStats = useMemo(() => computeGroupStats(state), [state]);
  const activeMember =
    activeTab !== 'group' && activeTab !== 'memories' ? state.members[activeTab] : null;
  const activeMemberStats = useMemo(
    () => (activeMember ? computeMemberStats(activeMember) : null),
    [activeMember]
  );

  // Unfinished 2026 resolutions for "Run it back" on a member's 2027 page
  const carryOverCandidates = useMemo(() => {
    if (activeYear !== 2027 || !activeMember) return [];
    const existingTitles = new Set(
      activeMember.resolutions.map((r) => r.title.trim().toLowerCase())
    );
    return stateByYear[2026].members[activeMember.id].resolutions.filter(
      (r) => r.status !== 'completed' && !existingTitles.has(r.title.trim().toLowerCase())
    );
  }, [activeYear, activeMember, stateByYear]);

  // Dynamic categories list = defaults + any custom tags created by this member
  const memberCategories = useMemo(() => {
    const custom = activeMember
      ? activeMember.resolutions.map((r) => r.category).filter(Boolean)
      : [];
    const extra = [new2027Category, bonusCategory].filter(Boolean);
    return Array.from(new Set([...ALL_CATEGORIES, ...custom, ...extra]));
  }, [activeMember, new2027Category, bonusCategory]);

  const categoryDropdownOptions = useMemo(
    () => memberCategories.map((c) => ({ value: c, label: c })),
    [memberCategories]
  );

  const logDropdownOptions = useMemo(() => {
    const base = [
      { value: '', label: 'No title log' },
      ...LOG_LABEL_OPTIONS.filter(Boolean).map((lbl) => ({
        value: lbl,
        label: `Log ${lbl} titles`,
      })),
    ];
    if (
      new2027LogLabel &&
      !base.some((o) => o.value.toLowerCase() === new2027LogLabel.toLowerCase())
    ) {
      base.push({ value: new2027LogLabel, label: `Log ${new2027LogLabel} titles` });
    }
    return base;
  }, [new2027LogLabel]);

  const filteredResolutions = useMemo(() => {
    if (!activeMember) return [];
    return activeMember.resolutions.filter((r) => {
      const catMatch = selectedCategory === 'All' || r.category === selectedCategory;
      const q = searchQuery.trim().toLowerCase();
      const textMatch =
        !q || r.title.toLowerCase().includes(q) || r.note.toLowerCase().includes(q);
      return catMatch && textMatch;
    });
  }, [activeMember, selectedCategory, searchQuery]);

  return (
    <div className="grain-overlay min-h-screen bg-[#08080A] text-[#F4F4F0]">
      {/* Sticky Top Navbar */}
      <header className="sticky top-0 z-30 border-b border-white/[0.08] bg-[#08080A]/90 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 sm:gap-4 px-3.5 py-3 sm:px-6 sm:py-3.5">
          <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
            <div className="flex h-8 w-8 sm:h-9 sm:w-9 shrink-0 items-center justify-center rounded-xl bg-white text-[#08080A] font-display text-xs sm:text-sm font-extrabold">
              PC
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="hidden xs:inline truncate font-display text-sm sm:text-base font-extrabold tracking-tight text-white">
                  PUREE CELL
                </span>
                {/* Year Switcher Pill: 2026 | 2027 */}
                <div className="inline-flex items-center rounded-lg border border-white/15 bg-black/60 p-0.5">
                  {([2026, 2027] as AppYear[]).map((yr) => {
                    const isYr = activeYear === yr;
                    return (
                      <button
                        key={yr}
                        type="button"
                        onClick={() => {
                          setActiveYear(yr);
                          setSelectedCategory('All');
                          setSearchQuery('');
                          setShowCarryOver(false);
                        }}
                        className={`rounded-md px-2 py-0.5 font-mono text-[11px] font-bold transition cursor-pointer ${
                          isYr
                            ? yr === 2027
                              ? 'bg-[#B8FF3B] text-[#08080A]'
                              : 'bg-white text-[#08080A]'
                            : 'text-zinc-400 hover:text-white'
                        }`}
                      >
                        {yr}
                      </button>
                    );
                  })}
                </div>
              </div>
              <div className="mt-0.5 flex items-center gap-1.5 truncate font-mono text-[10px] sm:text-[11px] text-zinc-500">
                {syncMode === 'cloud-server' || syncMode === 'cloud-direct' ? (
                  <>
                    <Cloud className="h-3 w-3 shrink-0 text-emerald-400" />
                    <span className="truncate text-emerald-400/90">
                      {savingStatus === 'saving'
                        ? 'Syncing...'
                        : savingStatus === 'saved'
                          ? 'Saved to Cloud'
                          : 'Cloud Synced'}
                    </span>
                  </>
                ) : syncMode === 'server' ? (
                  <>
                    <Cloud className="h-3 w-3 shrink-0 text-sky-400" />
                    <span className="truncate">
                      {savingStatus === 'saving'
                        ? 'Syncing...'
                        : savingStatus === 'saved'
                          ? 'Saved to server'
                          : 'Server mode'}
                    </span>
                  </>
                ) : (
                  <>
                    <HardDrive className="h-3 w-3 shrink-0 text-amber-400" />
                    <span className="truncate">
                      {savingStatus === 'saved' ? 'Saved locally' : 'Local mode'}
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            {syncMode !== 'local' && (
              <button
                type="button"
                onClick={handleRefresh}
                disabled={refreshing}
                title="Pull latest updates from friends"
                className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-zinc-200 transition hover:bg-white/10 cursor-pointer"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
              </button>
            )}

            <button
              type="button"
              onClick={() => setSyncModalOpen(true)}
              title="Sync / Share"
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] px-2.5 sm:px-3 text-xs font-semibold text-zinc-200 transition hover:bg-white/10 cursor-pointer"
            >
              <Share2 className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Sync / Share</span>
            </button>

            {activeYear === 2026 && (
              <button
                type="button"
                onClick={() =>
                  setWrappedTarget(
                    activeTab === 'group' || activeTab === 'memories'
                      ? { type: 'group' }
                      : { type: 'member', memberId: activeTab }
                  )
                }
                className="inline-flex h-9 items-center gap-1.5 sm:gap-2 rounded-xl bg-[#FF3B5C] px-3 sm:px-3.5 font-display text-xs sm:text-sm font-bold text-white shadow-lg shadow-[#FF3B5C]/20 transition hover:bg-[#FF2449] cursor-pointer"
              >
                <Play className="h-3.5 w-3.5 fill-current" />
                <span className="sm:hidden">Wrapped</span>
                <span className="hidden sm:inline">2026 Wrapped</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-6xl px-3.5 py-5 sm:px-6 sm:py-10">
        {/* Member Switcher + Group Board + Memories Tabs */}
        <div className="mb-6 sm:mb-8">
          <div className="no-scrollbar -mx-3.5 flex flex-nowrap items-center gap-2 overflow-x-auto px-3.5 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0">
            {MEMBER_ORDER.map((id) => {
              const m = state.members[id];
              const mStats = groupStats.memberStats.find((s) => s.memberId === id)!;
              const isActive = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    setActiveTab(id);
                    setSelectedCategory('All');
                    setSearchQuery('');
                    setShowCarryOver(false);
                  }}
                  className={`group flex shrink-0 items-center gap-2 rounded-2xl border px-3 py-2 sm:px-3.5 text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                    isActive
                      ? 'border-transparent text-[#08080A] shadow-lg'
                      : 'border-white/[0.08] bg-[#111114] text-zinc-300 hover:border-white/20 hover:text-white'
                  }`}
                  style={isActive ? { backgroundColor: m.accent } : undefined}
                >
                  <img
                    src={m.avatar}
                    alt={m.name}
                    className={`h-6 w-6 rounded-full object-cover object-bottom ring-1 ${
                      isActive ? 'ring-[#08080A]/40' : 'ring-white/20'
                    }`}
                  />
                  <span className="font-display font-bold">{m.name}</span>
                  <span
                    className={`font-mono text-[11px] sm:text-xs ${
                      isActive ? 'text-[#08080A]/75 font-bold' : 'text-zinc-500'
                    }`}
                  >
                    {activeYear === 2027 && mStats.total === 0
                      ? '0'
                      : activeYear === 2027 && mStats.score === 0
                        ? `${mStats.total}`
                        : `${mStats.score}%`}
                  </span>
                </button>
              );
            })}

            <button
              type="button"
              onClick={() => setActiveTab('group')}
              className={`flex shrink-0 items-center gap-2 rounded-2xl border px-3.5 py-2 sm:px-4 sm:py-2.5 text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                activeTab === 'group'
                  ? 'border-[#FF3B5C]/40 bg-[#FF3B5C] text-white shadow-lg shadow-[#FF3B5C]/20'
                  : 'border-white/[0.08] bg-[#111114] text-zinc-300 hover:border-white/20 hover:text-white'
              }`}
            >
              <LayoutGrid className="h-4 w-4" />
              <span className="font-display font-bold">Group Board</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('memories')}
              className={`flex shrink-0 items-center gap-2 rounded-2xl border px-3.5 py-2 sm:px-4 sm:py-2.5 text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                activeTab === 'memories'
                  ? 'border-white/30 bg-white text-[#08080A] shadow-lg'
                  : 'border-white/[0.08] bg-[#111114] text-zinc-300 hover:border-white/20 hover:text-white'
              }`}
            >
              <Film className="h-4 w-4" />
              <span className="font-display font-bold">Memories Reel</span>
            </button>
          </div>
        </div>

        {/* Group Board, Memories Reel, OR Individual Member Tracker (2026 or 2027) */}
        {activeTab === 'memories' ? (
          <MemoriesReel />
        ) : activeTab === 'group' ? (
          <GroupBoard
            state={state}
            onSelectMember={(id) => setActiveTab(id)}
            onOpenMemberWrapped={(id) => setWrappedTarget({ type: 'member', memberId: id })}
            onOpenGroupWrapped={() => setWrappedTarget({ type: 'group' })}
          />
        ) : (
          activeMember &&
          activeMemberStats && (
            <div className="space-y-8">
              {/* Member Hero Summary Card */}
              <section className="relative overflow-hidden rounded-3xl border border-white/[0.08] bg-[#111114] p-6 sm:p-8">
                <div
                  className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full blur-3xl"
                  style={{ backgroundColor: `${activeMember.accent}20` }}
                />
                <div className="relative flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
                  <div className="flex items-center gap-4 sm:gap-5">
                    <div
                      className="h-20 w-20 sm:h-24 sm:w-24 shrink-0 overflow-hidden rounded-2xl border-2 shadow-lg"
                      style={{
                        borderColor: activeMember.accent,
                        boxShadow: `0 0 28px ${activeMember.accent}28`,
                      }}
                    >
                      <img
                        src={activeMember.avatar}
                        alt={activeMember.name}
                        className="h-full w-full object-cover object-bottom"
                      />
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className="rounded-full px-3 py-1 font-mono text-[11px] font-bold uppercase tracking-wider text-[#08080A]"
                          style={{ backgroundColor: activeMember.accent }}
                        >
                          {activeYear === 2027 ? '2027 SEASON' : activeMemberStats.archetype.badge}
                        </span>
                        <span className="font-mono text-xs text-zinc-400">
                          {activeMemberStats.total} Resolutions · {activeMemberStats.verdict}
                        </span>
                      </div>
                      <h1 className="mt-2.5 font-display text-3xl sm:text-5xl font-extrabold tracking-tight text-white">
                        {activeMember.name}&rsquo;s {activeYear}
                      </h1>
                      <p className="mt-1 text-sm sm:text-base text-zinc-400">
                        {activeMember.tagline}
                      </p>
                    </div>
                  </div>

                  {/* Stats + Personal Wrapped Button */}
                  <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:items-center sm:gap-4">
                    <div className="grid grid-cols-4 gap-2 rounded-2xl border border-white/[0.08] bg-black/40 px-3 py-3 text-center sm:flex sm:items-center sm:gap-5 sm:px-5 sm:py-3.5 sm:text-left">
                      <div>
                        <div
                          className="font-display text-2xl sm:text-3xl font-extrabold leading-none"
                          style={{ color: activeMember.accent }}
                        >
                          {activeMemberStats.score}%
                        </div>
                        <div className="mt-1 font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                          Overall
                        </div>
                      </div>
                      <div className="hidden h-8 w-px bg-white/10 sm:block" />
                      <div>
                        <div className="font-mono text-lg sm:text-xl font-bold text-emerald-400">
                          {activeMemberStats.completed}
                        </div>
                        <div className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                          Crushed
                        </div>
                      </div>
                      <div>
                        <div className="font-mono text-lg sm:text-xl font-bold text-amber-400">
                          {activeMemberStats.inProgress}
                        </div>
                        <div className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                          Active
                        </div>
                      </div>
                      <div>
                        <div className="font-mono text-lg sm:text-xl font-bold text-rose-400">
                          {activeMemberStats.cooked}
                        </div>
                        <div className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                          Cooked
                        </div>
                      </div>
                    </div>

                    {activeYear === 2026 && (
                      <button
                        type="button"
                        onClick={() =>
                          setWrappedTarget({ type: 'member', memberId: activeMember.id })
                        }
                        className="inline-flex w-full items-center justify-center gap-2 rounded-2xl px-5 py-3.5 sm:w-auto sm:py-4 font-display text-sm font-bold text-[#08080A] shadow-lg transition hover:scale-[1.02] hover:brightness-110 active:scale-[0.99] cursor-pointer"
                        style={{ backgroundColor: activeMember.accent }}
                      >
                        <Play className="h-4 w-4 fill-current" />
                        Play {activeMember.name}&rsquo;s 2026 Wrapped
                      </button>
                    )}
                  </div>
                </div>
              </section>

              {/* 2027 Resolution Composer (shown directly on each person's 2027 page!) */}
              {activeYear === 2027 && (
                <section className="rounded-3xl border border-white/[0.1] bg-[#121217] p-5 sm:p-6">
                  <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 font-mono text-xs uppercase tracking-widest text-zinc-300">
                      <Sparkles className="h-3.5 w-3.5" style={{ color: activeMember.accent }} />
                      Add a 2027 Resolution for {activeMember.name}
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowCarryOver((v) => !v)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-zinc-300 transition hover:bg-white/10 cursor-pointer"
                    >
                      <RotateCcw className="h-3.5 w-3.5" style={{ color: activeMember.accent }} />
                      Run it back from 2026 ({carryOverCandidates.length})
                    </button>
                  </div>

                  <form
                    onSubmit={(e) => handleAdd2027Resolution(activeMember.id, e)}
                    className="space-y-3"
                  >
                    <div className="flex flex-col gap-2.5 md:flex-row">
                      <input
                        type="text"
                        value={new2027Title}
                        onChange={(e) => setNew2027Title(e.target.value)}
                        placeholder={`What's ${activeMember.name} locking in for 2027? (e.g. "50 movies", "1900 CF", "Japan trip")`}
                        className="flex-1 rounded-xl border border-white/10 bg-black/50 px-4 py-3 text-sm text-white placeholder:text-zinc-600 outline-none focus:border-white/30"
                      />
                      <DarkDropdown
                        value={new2027Category}
                        options={categoryDropdownOptions}
                        onChange={(val) => setNew2027Category(val)}
                        accent={activeMember.accent}
                        allowCustom
                        customPlaceholder="Add custom tag..."
                        className="w-full md:w-52"
                      />
                    </div>

                    <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
                      <div className="flex flex-1 items-center gap-2">
                        <div className="relative w-28 sm:w-32">
                          <Target className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500" />
                          <input
                            type="number"
                            min={1}
                            step="any"
                            value={new2027TargetNum}
                            onChange={(e) => setNew2027TargetNum(e.target.value)}
                            placeholder="Target #"
                            className="w-full rounded-xl border border-white/10 bg-black/40 py-2.5 pl-8 pr-2.5 font-mono text-xs text-white placeholder:text-zinc-600 outline-none focus:border-white/25"
                          />
                        </div>
                        <input
                          type="text"
                          value={new2027TargetUnit}
                          onChange={(e) => setNew2027TargetUnit(e.target.value)}
                          placeholder="Unit (movies, books, rating...)"
                          className="flex-1 rounded-xl border border-white/10 bg-black/40 px-3 py-2.5 text-xs text-zinc-100 placeholder:text-zinc-600 outline-none focus:border-white/25"
                        />
                      </div>

                      <div className="flex items-center gap-2">
                        <DarkDropdown
                          value={new2027LogLabel}
                          options={logDropdownOptions}
                          onChange={(val) => setNew2027LogLabel(val)}
                          accent={activeMember.accent}
                          allowCustom
                          customPlaceholder="Custom log (e.g. Paper)..."
                          className="flex-1 sm:w-44 sm:flex-none"
                        />

                        <button
                          type="submit"
                          disabled={!new2027Title.trim()}
                          className="inline-flex shrink-0 items-center gap-1.5 rounded-xl px-5 py-2.5 font-display text-xs sm:text-sm font-bold text-[#08080A] transition hover:brightness-110 disabled:opacity-40 cursor-pointer"
                          style={{ backgroundColor: activeMember.accent }}
                        >
                          <Plus className="h-4 w-4" /> Add Goal
                        </button>
                      </div>
                    </div>
                  </form>

                  {/* Run It Back from 2026 Drawer */}
                  {showCarryOver && (
                    <div className="mt-4 rounded-2xl border border-white/[0.08] bg-black/40 p-4">
                      <div className="mb-2.5 flex items-center justify-between">
                        <span className="font-mono text-[11px] uppercase tracking-wider text-zinc-400">
                          Tap any unfinished 2026 goal to copy into {activeMember.name}&rsquo;s 2027
                        </span>
                      </div>
                      {carryOverCandidates.length > 0 ? (
                        <div className="flex max-h-48 flex-wrap gap-2 overflow-y-auto pr-1">
                          {carryOverCandidates.map((r) => (
                            <button
                              key={r.id}
                              type="button"
                              onClick={() => handleCarryOverFrom2026(activeMember.id, r)}
                              className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-1.5 text-left text-xs text-zinc-200 transition hover:border-white/25 hover:bg-white/10 cursor-pointer"
                            >
                              <Plus
                                className="h-3 w-3 shrink-0"
                                style={{ color: activeMember.accent }}
                              />
                              <span className="line-clamp-1">{r.title}</span>
                            </button>
                          ))}
                        </div>
                      ) : (
                        <div className="text-xs text-zinc-500">
                          All unfinished 2026 goals are already in {activeMember.name}&rsquo;s 2027
                          list!
                        </div>
                      )}
                    </div>
                  )}
                </section>
              )}

              {/* Filter Bar + Add Bonus W (for 2026) */}
              <div className="flex flex-col justify-between gap-3 md:flex-row md:items-center">
                <div className="no-scrollbar -mx-3.5 flex flex-nowrap items-center gap-1.5 overflow-x-auto px-3.5 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0">
                  {(['All', ...memberCategories] as const).map((cat) => {
                    const active = selectedCategory === cat;
                    return (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setSelectedCategory(cat)}
                        className={`shrink-0 rounded-xl border px-3 py-1.5 text-xs font-medium transition cursor-pointer ${
                          active
                            ? 'border-white/25 bg-white text-[#08080A] font-semibold'
                            : 'border-white/[0.07] bg-[#111114] text-zinc-400 hover:border-white/15 hover:text-zinc-200'
                        }`}
                      >
                        {cat}
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-center gap-2">
                  <div className="relative flex-1 md:w-56">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Filter resolutions..."
                      className="w-full rounded-xl border border-white/10 bg-[#111114] py-2 pl-9 pr-3 text-xs text-zinc-100 placeholder:text-zinc-600 outline-none focus:border-white/25"
                    />
                  </div>
                  {activeYear === 2026 && (
                    <button
                      type="button"
                      onClick={() => setShowBonusForm((v) => !v)}
                      className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.06] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-white/10 cursor-pointer"
                    >
                      <Plus className="h-3.5 w-3.5" /> Bonus W
                    </button>
                  )}
                </div>
              </div>

              {/* Add Bonus Achievement Drawer (2026) */}
              {activeYear === 2026 && showBonusForm && (
                <div className="rounded-2xl border border-white/15 bg-[#131318] p-4 sm:p-5">
                  <div className="mb-3 flex items-center gap-2 font-mono text-xs uppercase tracking-wider text-zinc-300">
                    <Sparkles className="h-3.5 w-3.5" style={{ color: activeMember.accent }} />
                    Log an unplanned 2026 achievement
                  </div>
                  <div className="flex flex-col gap-3 sm:flex-row">
                    <input
                      type="text"
                      value={bonusTitle}
                      onChange={(e) => setBonusTitle(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && handleAddBonus(activeMember.id)}
                      placeholder="Something awesome you did in 2026 that wasn't even on the doc..."
                      className="flex-1 rounded-xl border border-white/10 bg-black/50 px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-600 outline-none focus:border-white/30"
                    />
                    <DarkDropdown
                      value={bonusCategory}
                      options={categoryDropdownOptions}
                      onChange={(val) => setBonusCategory(val)}
                      accent={activeMember.accent}
                      allowCustom
                      customPlaceholder="Add custom tag..."
                      className="w-full sm:w-48"
                    />
                    <button
                      type="button"
                      onClick={() => handleAddBonus(activeMember.id)}
                      className="rounded-xl px-5 py-2.5 text-xs font-bold text-[#08080A] transition hover:brightness-110 cursor-pointer"
                      style={{ backgroundColor: activeMember.accent }}
                    >
                      Add Bonus W
                    </button>
                  </div>
                </div>
              )}

              {/* Resolutions Grid */}
              <div className="grid gap-4 md:grid-cols-2">
                {filteredResolutions.map((res) => (
                  <ResolutionCard
                    key={res.id}
                    resolution={res}
                    accent={activeMember.accent}
                    onChange={(updated) => handleResolutionChange(activeMember.id, updated)}
                    onDelete={
                      activeYear === 2027 || res.isBonus
                        ? () => handleDeleteResolution(activeMember.id, res.id)
                        : undefined
                    }
                  />
                ))}
              </div>

              {filteredResolutions.length === 0 && (
                <div className="rounded-2xl border border-dashed border-white/[0.1] bg-[#111114] p-10 text-center text-sm text-zinc-400">
                  {activeYear === 2027 && activeMember.resolutions.length === 0
                    ? `${activeMember.name} hasn't added any 2027 resolutions yet — use the composer above or click "Run it back from 2026"!`
                    : 'No resolutions match that filter.'}
                </div>
              )}

              {/* Jan 1 vs Dec 27 Photo Time Capsule */}
              <TimeCapsulePhotos
                member={activeMember}
                year={activeYear}
                onChange={(capsule) => handleTimeCapsuleChange(activeMember.id, capsule)}
              />

              {/* Member Liner Notes / Reflections for Wrapped (2026 year-end) */}
              {activeYear === 2026 && (
                <MemberReflections
                  member={activeMember}
                  year={activeYear}
                  onChange={(refl) => handleReflectionChange(activeMember.id, refl)}
                />
              )}
            </div>
          )
        )}
      </main>

      {/* Footer */}
      <footer className="mt-16 border-t border-white/[0.06] py-8 text-center font-mono text-xs text-zinc-600">
        PUREE CELL GROUP // {activeYear} RESOLUTIONS ARCHIVE · PRAKHAR · ANIRUDH · AKASH · AKHAND
      </footer>

      {/* Modals & Overlays */}
      <SyncModal
        open={syncModalOpen}
        onClose={() => setSyncModalOpen(false)}
        state={state}
        activeMemberId={activeTab === 'group' || activeTab === 'memories' ? 'prakhar' : activeTab}
        syncMode={syncMode}
        onMergeMember={handleMergeMember}
        onImportFullState={handleImportFullState}
      />

      {wrappedTarget && (
        <WrappedExperience
          state={state}
          target={wrappedTarget}
          onClose={() => setWrappedTarget(null)}
          onSwitchTarget={(next) => setWrappedTarget(next)}
        />
      )}
    </div>
  );
}

export default App;
