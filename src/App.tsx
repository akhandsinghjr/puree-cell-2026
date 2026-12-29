import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Cloud,
  Film,
  HardDrive,
  LayoutGrid,
  Play,
  Plus,
  RefreshCw,
  Rocket,
  Search,
  Share2,
  Sparkles,
} from 'lucide-react';
import { AppState, Category, MemberId, MemberReflection, Resolution, Resolution2027 } from './types';
import { createInitialState, MEMBER_ORDER } from './data/initialData';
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
import { GroupBoard } from './components/GroupBoard';
import { MemoriesReel } from './components/MemoriesReel';
import { Resolutions2027 } from './components/Resolutions2027';
import { SyncModal } from './components/SyncModal';
import { WrappedExperience, WrappedTarget } from './components/WrappedExperience';

type ActiveTab = MemberId | 'group' | 'memories' | '2027';

export function App() {
  const [state, setState] = useState<AppState>(() => createInitialState());
  const [syncMode, setSyncMode] = useState<SyncMode>('local');
  const [savingStatus, setSavingStatus] = useState<'idle' | 'saving' | 'saved'>('idle');
  const [refreshing, setRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState<ActiveTab>('prakhar');
  const [selectedCategory, setSelectedCategory] = useState<Category | 'All'>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [wrappedTarget, setWrappedTarget] = useState<WrappedTarget | null>(null);
  const [syncModalOpen, setSyncModalOpen] = useState(false);

  // Add bonus achievement state
  const [bonusTitle, setBonusTitle] = useState('');
  const [bonusCategory, setBonusCategory] = useState<Category>('Side Quests');
  const [showBonusForm, setShowBonusForm] = useState(false);

  const saveTimersRef = useRef<Record<string, ReturnType<typeof setTimeout>>>({});

  // Initial load from server or localStorage
  useEffect(() => {
    let mounted = true;
    loadInitialState().then(({ state: loaded, mode }) => {
      if (!mounted) return;
      setState(loaded);
      setSyncMode(mode);
    });
    return () => {
      mounted = false;
    };
  }, []);

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      const { state: loaded, mode } = await loadInitialState();
      setState(loaded);
      setSyncMode(mode);
    } finally {
      setRefreshing(false);
    }
  };

  const persistMemberUpdate = (nextState: AppState, memberId: MemberId) => {
    saveToLocal(nextState);
    if (syncMode !== 'local') {
      setSavingStatus('saving');
      clearTimeout(saveTimersRef.current[memberId]);
      saveTimersRef.current[memberId] = setTimeout(async () => {
        const ok = await saveMemberRemote(syncMode, memberId, nextState.members[memberId]);
        setSavingStatus(ok ? 'saved' : 'idle');
      }, 450);
    } else {
      setSavingStatus('saved');
      clearTimeout(saveTimersRef.current.local);
      saveTimersRef.current.local = setTimeout(() => setSavingStatus('idle'), 1200);
    }
  };

  const handleResolutionChange = (memberId: MemberId, updated: Resolution) => {
    setState((prev) => {
      const nextMember = {
        ...prev.members[memberId],
        lastUpdated: new Date().toISOString(),
        resolutions: prev.members[memberId].resolutions.map((r) =>
          r.id === updated.id ? updated : r
        ),
      };
      const nextState: AppState = {
        ...prev,
        updatedAt: new Date().toISOString(),
        members: { ...prev.members, [memberId]: nextMember },
      };
      persistMemberUpdate(nextState, memberId);
      return nextState;
    });
  };

  const handleReflectionChange = (memberId: MemberId, reflection: MemberReflection) => {
    setState((prev) => {
      const nextMember = {
        ...prev.members[memberId],
        lastUpdated: new Date().toISOString(),
        reflection,
      };
      const nextState: AppState = {
        ...prev,
        updatedAt: new Date().toISOString(),
        members: { ...prev.members, [memberId]: nextMember },
      };
      persistMemberUpdate(nextState, memberId);
      return nextState;
    });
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
    setState((prev) => {
      const nextMember = {
        ...prev.members[memberId],
        lastUpdated: new Date().toISOString(),
        resolutions: [newRes, ...prev.members[memberId].resolutions],
      };
      const nextState: AppState = {
        ...prev,
        updatedAt: new Date().toISOString(),
        members: { ...prev.members, [memberId]: nextMember },
      };
      persistMemberUpdate(nextState, memberId);
      return nextState;
    });
    setBonusTitle('');
    setShowBonusForm(false);
  };

  const handleDeleteBonus = (memberId: MemberId, resId: string) => {
    setState((prev) => {
      const nextMember = {
        ...prev.members[memberId],
        lastUpdated: new Date().toISOString(),
        resolutions: prev.members[memberId].resolutions.filter((r) => r.id !== resId),
      };
      const nextState: AppState = {
        ...prev,
        updatedAt: new Date().toISOString(),
        members: { ...prev.members, [memberId]: nextMember },
      };
      persistMemberUpdate(nextState, memberId);
      return nextState;
    });
  };

  const handleAdd2027 = (memberId: MemberId, item: Resolution2027) => {
    setState((prev) => {
      const existing = prev.members[memberId].resolutions2027 || [];
      const nextMember = {
        ...prev.members[memberId],
        lastUpdated: new Date().toISOString(),
        resolutions2027: [item, ...existing],
      };
      const nextState: AppState = {
        ...prev,
        updatedAt: new Date().toISOString(),
        members: { ...prev.members, [memberId]: nextMember },
      };
      persistMemberUpdate(nextState, memberId);
      return nextState;
    });
  };

  const handleDelete2027 = (memberId: MemberId, itemId: string) => {
    setState((prev) => {
      const existing = prev.members[memberId].resolutions2027 || [];
      const nextMember = {
        ...prev.members[memberId],
        lastUpdated: new Date().toISOString(),
        resolutions2027: existing.filter((r) => r.id !== itemId),
      };
      const nextState: AppState = {
        ...prev,
        updatedAt: new Date().toISOString(),
        members: { ...prev.members, [memberId]: nextMember },
      };
      persistMemberUpdate(nextState, memberId);
      return nextState;
    });
  };

  const handleMergeMember = (memberId: MemberId, incomingMember: AppState['members'][MemberId]) => {
    setState((prev) => {
      const merged = mergeWithInitial({
        ...prev,
        members: {
          ...prev.members,
          [memberId]: incomingMember,
        },
      });
      persistMemberUpdate(merged, memberId);
      return merged;
    });
  };

  const handleImportFullState = (incoming: AppState) => {
    const merged = mergeWithInitial(incoming);
    setState(merged);
    saveToLocal(merged);
    if (syncMode !== 'local') {
      saveFullStateRemote(syncMode, merged);
    }
  };

  const groupStats = useMemo(() => computeGroupStats(state), [state]);
  const activeMember =
    activeTab !== 'group' && activeTab !== 'memories' && activeTab !== '2027'
      ? state.members[activeTab]
      : null;
  const activeMemberStats = useMemo(
    () => (activeMember ? computeMemberStats(activeMember) : null),
    [activeMember]
  );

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
              <div className="flex items-center gap-1.5 sm:gap-2">
                <span className="truncate font-display text-sm sm:text-base font-extrabold tracking-tight text-white">
                  PUREE CELL
                </span>
                <span className="shrink-0 rounded-md border border-white/15 bg-white/[0.05] px-1.5 py-0.5 font-mono text-[10px] font-bold text-zinc-300">
                  2026
                </span>
              </div>
              <div className="flex items-center gap-1.5 truncate font-mono text-[10px] sm:text-[11px] text-zinc-500">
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

            <button
              type="button"
              onClick={() =>
                setWrappedTarget(
                  activeTab === 'group' || activeTab === 'memories' || activeTab === '2027'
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
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-6xl px-3.5 py-5 sm:px-6 sm:py-10">
        {/* Member Switcher + Group Board Tabs */}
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
                    {mStats.score}%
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

            <button
              type="button"
              onClick={() => setActiveTab('2027')}
              className={`flex shrink-0 items-center gap-2 rounded-2xl border px-3.5 py-2 sm:px-4 sm:py-2.5 text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                activeTab === '2027'
                  ? 'border-transparent bg-[#B8FF3B] text-[#08080A] shadow-lg shadow-[#B8FF3B]/20'
                  : 'border-[#B8FF3B]/25 bg-[#111114] text-[#D9FF8C] hover:border-[#B8FF3B]/50 hover:text-white'
              }`}
            >
              <Rocket className="h-4 w-4" />
              <span className="font-display font-bold">2027 Goals</span>
            </button>
          </div>
        </div>

        {/* Group Board, Memories Reel, 2027 Goals, OR Individual Member Tracker */}
        {activeTab === '2027' ? (
          <Resolutions2027
            state={state}
            onAdd2027={handleAdd2027}
            onDelete2027={handleDelete2027}
          />
        ) : activeTab === 'memories' ? (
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
                          {activeMemberStats.archetype.badge}
                        </span>
                        <span className="font-mono text-xs text-zinc-400">
                          {activeMemberStats.total} Resolutions · {activeMemberStats.verdict}
                        </span>
                      </div>
                      <h1 className="mt-2.5 font-display text-3xl sm:text-5xl font-extrabold tracking-tight text-white">
                        {activeMember.name}&rsquo;s 2026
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

                    <button
                      type="button"
                      onClick={() =>
                        setWrappedTarget({ type: 'member', memberId: activeMember.id })
                      }
                      className="inline-flex w-full items-center justify-center gap-2 rounded-2xl px-5 py-3.5 sm:w-auto sm:py-4 font-display text-sm font-bold text-[#08080A] shadow-lg transition hover:scale-[1.02] hover:brightness-110 active:scale-[0.99] cursor-pointer"
                      style={{ backgroundColor: activeMember.accent }}
                    >
                      <Play className="h-4 w-4 fill-current" />
                      Play {activeMember.name}&rsquo;s Wrapped
                    </button>
                  </div>
                </div>
              </section>

              {/* Filter Bar + Add Bonus W */}
              <div className="flex flex-col justify-between gap-3 md:flex-row md:items-center">
                <div className="no-scrollbar -mx-3.5 flex flex-nowrap items-center gap-1.5 overflow-x-auto px-3.5 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0">
                  {(['All', ...ALL_CATEGORIES] as const).map((cat) => {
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
                  <button
                    type="button"
                    onClick={() => setShowBonusForm((v) => !v)}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.06] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-white/10 cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" /> Bonus W
                  </button>
                </div>
              </div>

              {/* Add Bonus Achievement Drawer */}
              {showBonusForm && (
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
                    <select
                      value={bonusCategory}
                      onChange={(e) => setBonusCategory(e.target.value as Category)}
                      className="rounded-xl border border-white/10 bg-black/50 px-3 py-2.5 text-xs text-zinc-200 outline-none"
                    >
                      {ALL_CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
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
                      res.isBonus ? () => handleDeleteBonus(activeMember.id, res.id) : undefined
                    }
                  />
                ))}
              </div>

              {filteredResolutions.length === 0 && (
                <div className="rounded-2xl border border-white/[0.08] bg-[#111114] p-10 text-center text-sm text-zinc-400">
                  No resolutions match that filter.
                </div>
              )}

              {/* Member Liner Notes / Reflections for Wrapped */}
              <MemberReflections
                member={activeMember}
                onChange={(refl) => handleReflectionChange(activeMember.id, refl)}
              />
            </div>
          )
        )}
      </main>

      {/* Footer */}
      <footer className="mt-16 border-t border-white/[0.06] py-8 text-center font-mono text-xs text-zinc-600">
        PUREE CELL GROUP // 2026 RESOLUTIONS ARCHIVE · PRAKHAR · ANIRUDH · AKASH · AKHAND
      </footer>

      {/* Modals & Overlays */}
      <SyncModal
        open={syncModalOpen}
        onClose={() => setSyncModalOpen(false)}
        state={state}
        activeMemberId={
          activeTab === 'group' || activeTab === 'memories' || activeTab === '2027'
            ? 'prakhar'
            : activeTab
        }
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
