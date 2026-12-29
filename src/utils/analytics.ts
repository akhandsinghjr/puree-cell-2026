import { AppState, Category, MemberId, MemberProfile, Resolution, SharedQuestId } from '../types';
import { MEMBER_ORDER } from '../data/initialData';

export const ALL_CATEGORIES: Category[] = [
  'Code & Craft',
  'Career & Money',
  'Fitness & Health',
  'Culture & Media',
  'Life & Social',
  'Side Quests',
];

export interface MemberStats {
  memberId: MemberId;
  name: string;
  avatar: string;
  accent: string;
  total: number;
  completed: number;
  inProgress: number;
  pivoted: number;
  cooked: number;
  notStarted: number;
  bonusCount: number;
  /** Weighted completion score 0-100 */
  score: number;
  /** Exact % of completed resolutions */
  completionRate: number;
  notesWritten: number;
  topCategory: { category: Category; score: number; completed: number; total: number } | null;
  categoryBreakdown: Array<{
    category: Category;
    total: number;
    completed: number;
    avgProgress: number;
  }>;
  archetype: {
    title: string;
    subtitle: string;
    badge: string;
  };
  verdict: string;
  highlights: Resolution[];
  cookedList: Resolution[];
  metricsSummary: Array<{ label: string; current: number; target: number; unit: string }>;
}

export function getResolutionEffectiveProgress(r: Resolution): number {
  if (r.status === 'completed') return 100;
  if (r.status === 'cooked') return Math.min(r.progress, 15);
  if (r.status === 'pivoted') return Math.max(r.progress, 50);
  return r.progress;
}

export function computeMemberStats(member: MemberProfile): MemberStats {
  const resolutions = member.resolutions;
  const total = resolutions.length;
  const completed = resolutions.filter((r) => r.status === 'completed').length;
  const inProgress = resolutions.filter((r) => r.status === 'in_progress').length;
  const pivoted = resolutions.filter((r) => r.status === 'pivoted').length;
  const cooked = resolutions.filter((r) => r.status === 'cooked').length;
  const notStarted = resolutions.filter((r) => r.status === 'not_started').length;
  const bonusCount = resolutions.filter((r) => r.isBonus).length;
  const notesWritten = resolutions.filter((r) => r.note.trim().length > 0).length;

  const avgScore =
    total === 0
      ? 0
      : Math.round(
          resolutions.reduce((sum, r) => sum + getResolutionEffectiveProgress(r), 0) / total
        );

  const completionRate = total === 0 ? 0 : Math.round((completed / total) * 100);

  const uniqueCategories: Category[] = Array.from(
    new Set([...ALL_CATEGORIES, ...resolutions.map((r) => r.category)])
  );

  const categoryBreakdown = uniqueCategories.map((category) => {
    const items = resolutions.filter((r) => r.category === category);
    const catCompleted = items.filter((r) => r.status === 'completed').length;
    const avgProgress =
      items.length === 0
        ? 0
        : Math.round(
            items.reduce((sum, r) => sum + getResolutionEffectiveProgress(r), 0) / items.length
          );
    return {
      category,
      total: items.length,
      completed: catCompleted,
      avgProgress,
    };
  }).filter((c) => c.total > 0);

  const sortedCats = [...categoryBreakdown].sort((a, b) => {
    if (b.avgProgress !== a.avgProgress) return b.avgProgress - a.avgProgress;
    return b.completed - a.completed;
  });

  const topCat = sortedCats[0]
    ? {
        category: sortedCats[0].category,
        score: sortedCats[0].avgProgress,
        completed: sortedCats[0].completed,
        total: sortedCats[0].total,
      }
    : null;

  const archetype = computeArchetype(member, avgScore, topCat?.category ?? null, pivoted, cooked);
  const verdict = computeVerdict(avgScore, completed, cooked, pivoted);

  const highlights = resolutions
    .filter((r) => r.status === 'completed' || r.progress >= 75)
    .sort((a, b) => b.progress - a.progress)
    .slice(0, 5);

  const cookedList = resolutions
    .filter((r) => r.status === 'cooked' || r.status === 'pivoted')
    .slice(0, 5);

  const metricsSummary = resolutions
    .filter((r) => r.metric && (r.metric.current > 0 || r.status === 'completed'))
    .map((r) => ({
      label: r.title,
      current: r.status === 'completed' && r.metric!.current === 0 ? r.metric!.target : r.metric!.current,
      target: r.metric!.target,
      unit: r.metric!.unit,
    }));

  return {
    memberId: member.id,
    name: member.name,
    avatar: member.avatar,
    accent: member.accent,
    total,
    completed,
    inProgress,
    pivoted,
    cooked,
    notStarted,
    bonusCount,
    score: avgScore,
    completionRate,
    notesWritten,
    topCategory: topCat,
    categoryBreakdown,
    archetype,
    verdict,
    highlights,
    cookedList,
    metricsSummary,
  };
}

function computeVerdict(score: number, completed: number, cooked: number, pivoted: number): string {
  if (score >= 80) return 'Absolute Menace (Locked In)';
  if (score >= 60) return 'Certified Compounder';
  if (score >= 40) return 'Solid Grind, Respectable Chaos';
  if (pivoted >= 3) return 'Master of the Plot Twist';
  if (cooked >= 5) return 'Character Development Arc';
  if (completed === 0 && score === 0) return 'Still Filling Out The Receipts';
  return 'Quietly Cooking Behind The Scenes';
}

function computeArchetype(
  member: MemberProfile,
  score: number,
  topCat: Category | null,
  pivoted: number,
  cooked: number
): { title: string; subtitle: string; badge: string } {
  if (score >= 80) {
    return {
      title: 'The Main Character',
      subtitle: 'Turned a chaotic Google Doc into actual 2026 receipts.',
      badge: 'S-TIER',
    };
  }
  if (pivoted >= 3) {
    return {
      title: 'The Plot Twist Architect',
      subtitle: 'Ignored the original script and improvised a better season.',
      badge: 'PIVOT KING',
    };
  }
  if (topCat === 'Code & Craft') {
    return {
      title: 'The 0-Vibe-Coding Purist',
      subtitle: 'Lived in the terminal, pushed commits, and refused slop.',
      badge: 'CRAFT',
    };
  }
  if (topCat === 'Culture & Media') {
    return {
      title: 'The Culture Archivist',
      subtitle: 'Letterboxd, MAL, and Goodreads owe you royalties this year.',
      badge: 'CULTURE',
    };
  }
  if (topCat === 'Fitness & Health') {
    return {
      title: 'The Iron Discipline',
      subtitle: 'Showed up when everyone else hit snooze.',
      badge: 'ATHLETE',
    };
  }
  if (topCat === 'Career & Money') {
    return {
      title: 'The Bag Chaser',
      subtitle: 'Focused on offers, leverage, and funding the Japan trip.',
      badge: 'HIGH ROI',
    };
  }
  if (topCat === 'Side Quests') {
    return {
      title: 'The Side-Quest Collector',
      subtitle: 'Main story? Optional. Weirdly specific skills? Mandatory.',
      badge: 'EXPLORER',
    };
  }
  if (cooked >= 4) {
    return {
      title: 'The Honest Survivor',
      subtitle: 'Took the L’s on the chin and kept the humor intact.',
      badge: 'REAL ONE',
    };
  }
  return {
    title: `${member.name} Unfiltered`,
    subtitle: '2026 was a year of lore, lessons, and Puree Cell banter.',
    badge: 'PUREE CELL',
  };
}

export interface SharedQuestComparison {
  id: SharedQuestId;
  title: string;
  subtitle: string;
  entries: Array<{
    memberId: MemberId;
    name: string;
    accent: string;
    resolution: Resolution;
  }>;
}

export const SHARED_QUEST_META: Array<{ id: SharedQuestId; title: string; subtitle: string }> = [
  { id: 'codeforces', title: 'Codeforces Rating War', subtitle: 'Prakhar 1900 · Akash 1800 · Anirudh 1600 · Akhand 1600' },
  { id: 'no-vibe-coding', title: 'Anti-Vibe-Coding Pact', subtitle: 'Real engineering, zero LLM crutches' },
  { id: 'offer', title: 'The Offer & Bag Chase', subtitle: '50 LPA, dev roles, backups & referrals' },
  { id: 'research-paper', title: 'Research Paper Arc', subtitle: 'Publishing instead of perishing' },
  { id: 'open-source', title: 'Open Source Contributions', subtitle: 'Merged PRs in the wild' },
  { id: 'movies', title: 'The Cinema Marathon', subtitle: 'Prakhar 50 · Akash 60 · Akhand 48' },
  { id: 'cook', title: 'Chef Era (Less Fast Food)', subtitle: 'Cooking at home vs KFC & takeout' },
  { id: 'gym', title: 'Routine & Fitness Grind', subtitle: 'Gym, tennis, sports & meaningful routines' },
];

export function computeGroupStats(state: AppState) {
  const memberStats = MEMBER_ORDER.map((id) => computeMemberStats(state.members[id]));

  const totalResolutions = memberStats.reduce((s, m) => s + m.total, 0);
  const totalCompleted = memberStats.reduce((s, m) => s + m.completed, 0);
  const totalInProgress = memberStats.reduce((s, m) => s + m.inProgress, 0);
  const totalPivoted = memberStats.reduce((s, m) => s + m.pivoted, 0);
  const totalCooked = memberStats.reduce((s, m) => s + m.cooked, 0);
  const groupScore =
    totalResolutions === 0
      ? 0
      : Math.round(
          MEMBER_ORDER.flatMap((id) => state.members[id].resolutions).reduce(
            (sum, r) => sum + getResolutionEffectiveProgress(r),
            0
          ) / totalResolutions
        );

  const leaderboard = [...memberStats].sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return b.completed - a.completed;
  });

  // Aggregate fun numeric totals across group
  const allRes = MEMBER_ORDER.flatMap((id) => state.members[id].resolutions);
  const sumUnit = (unit: string) =>
    allRes
      .filter((r) => r.metric?.unit === unit)
      .reduce((sum, r) => sum + (r.metric?.current || 0), 0);

  const totalMovies = sumUnit('movies');
  const totalBooks = sumUnit('books');
  const totalMangas = sumUnit('mangas');
  const totalAnime = sumUnit('anime');
  const totalDiaryDays = sumUnit('days');

  const sharedQuests: SharedQuestComparison[] = SHARED_QUEST_META.map((meta) => {
    const entries: SharedQuestComparison['entries'] = [];
    for (const id of MEMBER_ORDER) {
      const member = state.members[id];
      const match = member.resolutions.find((r) => r.sharedQuest === meta.id);
      if (match) {
        entries.push({
          memberId: id,
          name: member.name,
          accent: member.accent,
          resolution: match,
        });
      }
    }
    return { ...meta, entries };
  }).filter((q) => q.entries.length >= 2);

  // Superlatives
  const mostDisciplined = leaderboard[0];
  const mostAmbitious = [...memberStats].sort((a, b) => b.total - a.total)[0];
  const cultureVulture = [...memberStats].sort((a, b) => {
    const aMedia = a.categoryBreakdown.find((c) => c.category === 'Culture & Media')?.avgProgress ?? 0;
    const bMedia = b.categoryBreakdown.find((c) => c.category === 'Culture & Media')?.avgProgress ?? 0;
    return bMedia - aMedia;
  })[0];
  const mostHonestCooked = [...memberStats].sort((a, b) => b.cooked - a.cooked)[0];
  const bestStoryteller = [...memberStats].sort((a, b) => b.notesWritten - a.notesWritten)[0];

  return {
    memberStats,
    leaderboard,
    totalResolutions,
    totalCompleted,
    totalInProgress,
    totalPivoted,
    totalCooked,
    groupScore,
    mediaTotals: {
      movies: totalMovies,
      books: totalBooks,
      mangas: totalMangas,
      anime: totalAnime,
      diaryDays: totalDiaryDays,
    },
    sharedQuests,
    superlatives: {
      mostDisciplined,
      mostAmbitious,
      cultureVulture,
      mostHonestCooked,
      bestStoryteller,
    },
  };
}
