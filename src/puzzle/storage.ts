import { APP_VERSION, REMOTE_NEWS_URL } from './appVersion';
import { GameMode, HighScores, Language } from './types';

export const HIGH_SCORES_KEY = 'novaplay_highscores_v1';
export const LANG_KEY = 'novaplay_lang';
const APP_META_KEY = 'novaplay_meta_v1';
const SEEN_NEWS_ID_KEY = 'novaplay_seen_news_id';
const TOP_RUNS_KEY = 'novaplay_top_runs_v1';

export type TopRunsMap = Record<GameMode, number[]>;

interface AppMeta {
  schemaVersion: number;
  lastSeenVersion: string;
  updatedAt: number;
}

export interface RemoteNewsPayload {
  id: string;
  minVersion?: string;
  title?: Partial<Record<Language, string>>;
  subtitle?: Partial<Record<Language, string>>;
  items?: Partial<Record<Language, string[]>>;
}

export function loadTopRuns(): TopRunsMap {
  const empty: TopRunsMap = { adventure: [], puzzle8x8: [], classic_tetris: [] };
  try {
    const raw = localStorage.getItem(TOP_RUNS_KEY);
    if (!raw) return empty;
    const parsed = JSON.parse(raw) as Partial<TopRunsMap>;
    const sanitize = (arr: unknown): number[] =>
      Array.isArray(arr)
        ? arr.filter((n): n is number => typeof n === 'number' && n > 0).slice(0, 3)
        : [];
    return {
      adventure: sanitize(parsed.adventure),
      puzzle8x8: sanitize(parsed.puzzle8x8),
      classic_tetris: sanitize(parsed.classic_tetris),
    };
  } catch {
    return empty;
  }
}

export function recordTopRun(mode: GameMode, score: number): TopRunsMap {
  const current = loadTopRuns();
  if (score <= 0) return current;
  const updatedList = [...current[mode], score]
    .sort((a, b) => b - a)
    .slice(0, 3);
  const next: TopRunsMap = {
    ...current,
    [mode]: updatedList,
  };
  try {
    localStorage.setItem(TOP_RUNS_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors
  }
  return next;
}

export function loadHighScores(): HighScores {
  try {
    const raw = localStorage.getItem(HIGH_SCORES_KEY);
    if (!raw) return { adventure: 0, adventureLevel: 1, puzzle8x8: 0, classic_tetris: 0 };
    const parsed = JSON.parse(raw) as Partial<HighScores>;
    return {
      adventure: typeof parsed.adventure === 'number' && parsed.adventure >= 0 ? parsed.adventure : 0,
      adventureLevel:
        typeof parsed.adventureLevel === 'number' && parsed.adventureLevel >= 1
          ? parsed.adventureLevel
          : 1,
      puzzle8x8: typeof parsed.puzzle8x8 === 'number' && parsed.puzzle8x8 >= 0 ? parsed.puzzle8x8 : 0,
      classic_tetris:
        typeof parsed.classic_tetris === 'number' && parsed.classic_tetris >= 0
          ? parsed.classic_tetris
          : 0,
    };
  } catch {
    return { adventure: 0, adventureLevel: 1, puzzle8x8: 0, classic_tetris: 0 };
  }
}

export function saveHighScores(scores: HighScores): void {
  try {
    localStorage.setItem(HIGH_SCORES_KEY, JSON.stringify(scores));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadLanguage(): Language {
  try {
    const saved = localStorage.getItem(LANG_KEY);
    if (saved === 'ru' || saved === 'en') return saved;
    if (typeof navigator !== 'undefined') {
      const navLang = navigator.language.toLowerCase();
      if (navLang.startsWith('en')) return 'en';
    }
    return 'ru';
  } catch {
    return 'ru';
  }
}

export function saveLanguage(lang: Language): void {
  try {
    localStorage.setItem(LANG_KEY, lang);
  } catch {
    // Ignore storage errors
  }
}

/**
 * Preserves all existing player progress across Play Store / PWA updates
 * and detects when a returning player launches a newly updated version.
 */
export function syncAppVersionAndMigration(): { justUpdatedFrom: string | null } {
  try {
    const hasExistingProgress =
      localStorage.getItem(HIGH_SCORES_KEY) !== null || localStorage.getItem(LANG_KEY) !== null;
    const rawMeta = localStorage.getItem(APP_META_KEY);

    if (!rawMeta) {
      const initialMeta: AppMeta = {
        schemaVersion: 1,
        lastSeenVersion: APP_VERSION,
        updatedAt: Date.now(),
      };
      localStorage.setItem(APP_META_KEY, JSON.stringify(initialMeta));
      // Returning user from pre-1.1.0 build gets notified cleanly while keeping all scores
      return { justUpdatedFrom: hasExistingProgress ? '1.0.0' : null };
    }

    const parsed = JSON.parse(rawMeta) as Partial<AppMeta>;
    const prevVersion = typeof parsed.lastSeenVersion === 'string' ? parsed.lastSeenVersion : '';
    if (prevVersion && prevVersion !== APP_VERSION) {
      const nextMeta: AppMeta = {
        schemaVersion: 1,
        lastSeenVersion: APP_VERSION,
        updatedAt: Date.now(),
      };
      localStorage.setItem(APP_META_KEY, JSON.stringify(nextMeta));
      return { justUpdatedFrom: prevVersion };
    }

    return { justUpdatedFrom: null };
  } catch {
    return { justUpdatedFrom: null };
  }
}

export async function fetchPendingLiveNews(): Promise<RemoteNewsPayload | null> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) return null;
  try {
    const res = await fetch(`${REMOTE_NEWS_URL}?t=${Math.floor(Date.now() / 3600000)}`, {
      cache: 'no-store',
    });
    if (!res.ok) return null;
    const data = (await res.json()) as RemoteNewsPayload;
    if (!data || typeof data.id !== 'string' || !data.id) return null;
    const seenId = localStorage.getItem(SEEN_NEWS_ID_KEY);
    if (seenId === data.id) return null;
    return data;
  } catch {
    return null;
  }
}

export function markLiveNewsSeen(id: string): void {
  try {
    localStorage.setItem(SEEN_NEWS_ID_KEY, id);
  } catch {
    // Ignore
  }
}

const DAILY_STREAK_KEY = 'novaplay_daily_streak_v1';

interface DailyStreakState {
  streakDays: number;
  lastDate: string;
}

function formatLocalDay(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function syncDailyPlayStreak(): { streakDays: number; bonusHints: number } {
  const today = new Date();
  const todayStr = formatLocalDay(today);
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);
  const yesterdayStr = formatLocalDay(yesterday);

  try {
    const raw = localStorage.getItem(DAILY_STREAK_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<DailyStreakState>;
      if (parsed.streakDays === 0 && parsed.lastDate === '') {
        return { streakDays: 0, bonusHints: 0 };
      }
      if (parsed.lastDate === todayStr && typeof parsed.streakDays === 'number') {
        const days = Math.max(1, parsed.streakDays);
        return { streakDays: days, bonusHints: days >= 2 ? Math.min(2, days - 1) : 0 };
      }
      if (parsed.lastDate === yesterdayStr && typeof parsed.streakDays === 'number') {
        const next: DailyStreakState = {
          streakDays: Math.max(1, parsed.streakDays) + 1,
          lastDate: todayStr,
        };
        localStorage.setItem(DAILY_STREAK_KEY, JSON.stringify(next));
        return {
          streakDays: next.streakDays,
          bonusHints: next.streakDays >= 2 ? Math.min(2, next.streakDays - 1) : 0,
        };
      }
    }
    const next: DailyStreakState = { streakDays: 1, lastDate: todayStr };
    localStorage.setItem(DAILY_STREAK_KEY, JSON.stringify(next));
    return { streakDays: 1, bonusHints: 0 };
  } catch {
    return { streakDays: 1, bonusHints: 0 };
  }
}

export function recordStreakPlayToday(): { streakDays: number; bonusHints: number } {
  const todayStr = formatLocalDay(new Date());
  try {
    const raw = localStorage.getItem(DAILY_STREAK_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<DailyStreakState>;
      if (parsed.lastDate === todayStr && typeof parsed.streakDays === 'number' && parsed.streakDays > 0) {
        return {
          streakDays: parsed.streakDays,
          bonusHints: parsed.streakDays >= 2 ? Math.min(2, parsed.streakDays - 1) : 0,
        };
      }
    }
  } catch {
    // Ignore parse error
  }
  return syncDailyPlayStreakForPlay();
}

function syncDailyPlayStreakForPlay(): { streakDays: number; bonusHints: number } {
  const today = new Date();
  const todayStr = formatLocalDay(today);
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);
  const yesterdayStr = formatLocalDay(yesterday);

  try {
    const raw = localStorage.getItem(DAILY_STREAK_KEY);
    let days = 1;
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<DailyStreakState>;
      if (parsed.lastDate === todayStr && typeof parsed.streakDays === 'number' && parsed.streakDays > 0) {
        days = parsed.streakDays;
      } else if (parsed.lastDate === yesterdayStr && typeof parsed.streakDays === 'number' && parsed.streakDays > 0) {
        days = parsed.streakDays + 1;
      }
    }
    const next: DailyStreakState = { streakDays: days, lastDate: todayStr };
    localStorage.setItem(DAILY_STREAK_KEY, JSON.stringify(next));
    return { streakDays: days, bonusHints: days >= 2 ? Math.min(2, days - 1) : 0 };
  } catch {
    return { streakDays: 1, bonusHints: 0 };
  }
}

export function resetDailyPlayStreak(): { streakDays: number; bonusHints: number } {
  try {
    const resetState: DailyStreakState = { streakDays: 0, lastDate: '' };
    localStorage.setItem(DAILY_STREAK_KEY, JSON.stringify(resetState));
  } catch {
    // Ignore storage errors
  }
  return { streakDays: 0, bonusHints: 0 };
}
