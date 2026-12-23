export type RankKey = 'rookie' | 'pro' | 'captain' | 'legend';
export type QuizGameKey = 'career' | 'bool' | 'numbers';
export type GameKey = QuizGameKey | 'guess';

export const POINTS_PER_CORRECT = 10;
export const STREAK_BONUS_THRESHOLD = 5;
export const STREAK_BONUS_POINTS = 25;
export const GUESS_WIN_POINTS = 50;
export const LIFELINE_COST = 15;
export const PLAYER_NAME_MIN = 2;
export const PLAYER_NAME_MAX = 30;

export type LifelineKey = 'fiftyFifty' | 'swap' | 'freeze';

export interface LifelinesUsed {
  fiftyFifty: boolean;
  swap: boolean;
  freeze: boolean;
}

export const INITIAL_LIFELINES_USED: LifelinesUsed = {
  fiftyFifty: false,
  swap: false,
  freeze: false,
};

export type Rank = {
  key: RankKey;
  name: string;
  shortName: string;
  min: number;
  max: number;
  icon: string;
  color: string;
  glow: string;
};

export const RANKS: Rank[] = [
  {
    key: 'rookie',
    name: 'ناشئ (Rookie)',
    shortName: 'ناشئ',
    min: 0,
    max: 100,
    icon: '🌱',
    color: 'from-emerald-600 to-emerald-400',
    glow: 'shadow-emerald-500/40',
  },
  {
    key: 'pro',
    name: 'لاعب محترف (Pro)',
    shortName: 'محترف',
    min: 101,
    max: 250,
    icon: '⚽',
    color: 'from-sky-600 to-cyan-400',
    glow: 'shadow-sky-500/40',
  },
  {
    key: 'captain',
    name: 'كابتن الفريق (Captain)',
    shortName: 'كابتن',
    min: 251,
    max: 450,
    icon: '🏅',
    color: 'from-gold-600 to-gold-400',
    glow: 'shadow-yellow-500/40',
  },
  {
    key: 'legend',
    name: 'أسطورة الكورة (Legend)',
    shortName: 'أسطورة',
    min: 451,
    max: Infinity,
    icon: '👑',
    color: 'from-amber-500 via-gold-500 to-yellow-300',
    glow: 'shadow-amber-400/60',
  },
];

export function getRank(points: number): Rank {
  for (const r of RANKS) {
    if (points >= r.min && points <= r.max) return r;
  }
  return RANKS[RANKS.length - 1];
}

export function getNextRank(points: number): Rank | null {
  const idx = RANKS.findIndex((r) => points >= r.min && points <= r.max);
  return idx >= 0 && idx < RANKS.length - 1 ? RANKS[idx + 1] : null;
}

export function progressToNext(points: number): { pct: number; remaining: number } {
  const rank = getRank(points);
  const next = getNextRank(points);
  if (!next) return { pct: 100, remaining: 0 };
  const span = next.min - rank.min;
  const done = points - rank.min;
  return { pct: Math.min(100, Math.round((done / span) * 100)), remaining: next.min - points };
}

export type SolvedMap = Record<QuizGameKey, number[]>;

export type PlayerState = {
  uid: string;
  name: string;
  points: number;
  rankKey: RankKey;
  bestScores: Record<GameKey, number>;
  solved: SolvedMap;
};

export function createEmptySolved(): SolvedMap {
  return { career: [], bool: [], numbers: [] };
}

export function sanitizePlayerName(raw: string): string {
  return raw.trim().replace(/\s+/g, ' ').slice(0, PLAYER_NAME_MAX);
}

export function isValidPlayerName(raw: string): boolean {
  const name = sanitizePlayerName(raw);
  return name.length >= PLAYER_NAME_MIN && name.length <= PLAYER_NAME_MAX;
}
