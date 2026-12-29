export type MemberId = 'prakhar' | 'anirudh' | 'akash' | 'akhand';

export type ResolutionStatus = 'not_started' | 'in_progress' | 'completed' | 'pivoted' | 'cooked';

export type DefaultCategory =
  | 'Code & Craft'
  | 'Career & Money'
  | 'Fitness & Health'
  | 'Culture & Media'
  | 'Life & Social'
  | 'Side Quests';

export type Category = DefaultCategory | (string & {});

export type SharedQuestId =
  | 'codeforces'
  | 'no-vibe-coding'
  | 'research-paper'
  | 'open-source'
  | 'offer'
  | 'movies'
  | 'books'
  | 'anime'
  | 'games'
  | 'cook'
  | 'drive'
  | 'gym'
  | 'japan';

export interface ResolutionMetric {
  target: number;
  current: number;
  unit: string;
  step?: number;
  /** If true, reaching the exact target (e.g., weight) rather than >= target */
  isExactTarget?: boolean;
}

export interface MediaLogEntry {
  id: string;
  title: string;
  rating?: number;
  addedAt: string;
}

export interface Resolution {
  id: string;
  title: string;
  category: Category;
  status: ResolutionStatus;
  /** 0 - 100 completion percentage */
  progress: number;
  /** Story / what actually happened in 2026 */
  note: string;
  metric?: ResolutionMetric;
  /** Enables a titled log drawer (e.g. "Movie", "Book", "Manga", "Anime", "Game", "TV Series") */
  logLabel?: string;
  entries?: MediaLogEntry[];
  sharedQuest?: SharedQuestId;
  isBonus?: boolean;
}

export interface MemberReflection {
  biggestW: string;
  biggestL: string;
  oneWordVibe: string;
  messageFor2027: string;
  favoriteMemory: string;
}

export interface Resolution2027 {
  id: string;
  title: string;
  category: Category;
  target?: string;
  note?: string;
  carriedFrom2026?: boolean;
  createdAt: string;
}

export interface TimeCapsulePhoto {
  dataUrl: string;
  caption?: string;
  uploadedAt: string;
}

export interface MemberTimeCapsule {
  jan1?: TimeCapsulePhoto;
  dec27?: TimeCapsulePhoto;
}

export interface MemberProfile {
  id: MemberId;
  name: string;
  handle: string;
  avatar: string;
  tagline: string;
  accent: string;
  accentMuted: string;
  accentBg: string;
  resolutions: Resolution[];
  resolutions2027?: Resolution2027[];
  timeCapsule?: MemberTimeCapsule;
  reflection: MemberReflection;
  lastUpdated?: string;
}

export interface AppState {
  version: number;
  year: number;
  groupName: string;
  updatedAt: string;
  members: Record<MemberId, MemberProfile>;
}
