import type { Language } from '@/lib/i18n/languages';
import { huntSupported, legacyHuntLanguage } from './languages';
import { huntLetters } from './graphemes';
import { expandedHuntBoard } from './expanded-board';
import { neighbours, solve } from './solver';
import { loadHuntLanguagePolicy } from './word-policy';
export { huntLanguages, huntSupported } from './languages';
export { neighbours, solve } from './solver';

/** Ordjakt: one daily 4×4 board per language; words use adjacent tiles, and words through the gold tile score double. Boards are still generated from gold-tile words so schedules never reroll. */
export const HUNT_SECONDS = 120;
export const HUNT_SIZE = 4;
export const MIN_LEN = 3;
/** Each daily board aims for at least this many words and one bonus word of BONUS_MIN_LEN+ letters. */
export const MIN_WORDS = 30;
export const BONUS_MIN_LEN = 7;
export const BONUS_POINTS = 10;

const loaders = import.meta.glob('./words/*.txt', { query: '?raw', import: 'default' }) as Record<string, () => Promise<string>>;
const cache = new Map<string, Set<string>>();
export async function loadHuntWords(l: Language): Promise<Set<string> | null> {
  if (!huntSupported(l)) return null;
  await loadHuntLanguagePolicy(l);
  return loadHuntScheduleWords(l);
}

/** Historical schedule inputs are independent of today's playable-word policy. */
export async function loadHuntScheduleWords(l: Language): Promise<Set<string> | null> {
  if (!huntSupported(l)) return null;
  if (!cache.has(l)) {
    const loader = loaders[`./words/${l}.txt`];
    if (!loader) return null;
    const raw = await loader(); cache.set(l, new Set(raw.split('\n').filter(Boolean)));
  }
  return cache.get(l) ?? null;
}

function rng(seed: number) { return () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function hash(s: string) { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.codePointAt(0)!, 16777619); return h >>> 0; }

export const adjacent = (a: number, b: number) => neighbours(a).includes(b);

/** Deterministic daily board: letters sampled from the dictionary's frequencies; the richest of several candidates wins. */
export function dailyBoard(date: string, l: Language, words: Set<string>) {
  if (!legacyHuntLanguage(l)) return expandedHuntBoard(date, l, words, solve);
  const counts = new Map<string, number>(); for (const w of words) for (const c of w) counts.set(c, (counts.get(c) ?? 0) + 1);
  const bag = [...counts].sort((a, b) => b[1] - a[1]).slice(0, 26); const total = bag.reduce((s, [, n]) => s + n, 0);
  const rand = rng(hash(`${date}:${l}:hunt-v1`));
  const pick = () => { let x = rand() * total; for (const [c, n] of bag) { x -= n; if (x <= 0) return c; } return bag[0]![0]; };
  let best: { board: string[]; gold: number; solutions: string[]; bonus: string | null } | null = null;
  for (let t = 0; t < 80; t++) {
    const board = Array.from({ length: 16 }, pick), gold = Math.floor(rand() * 16);
    const solutions = solve(board, gold, words);
    const hasBonus = solutions.some(w => Array.from(w).length >= BONUS_MIN_LEN);
    const rank = (b: typeof best) => b ? (b.solutions.length >= MIN_WORDS ? 1000 : 0) + (b.solutions.some(w => Array.from(w).length >= BONUS_MIN_LEN) ? 500 : 0) + b.solutions.length : -1;
    const cand = { board, gold, solutions, bonus: hasBonus ? solutions[0]! : null };
    if (rank(cand) > rank(best)) best = cand;
    if (t >= 11 && best && best.solutions.length >= MIN_WORDS && best.bonus) break;
  }
  return best!;
}

export const wordPoints = (w: string) => { const n = huntLetters(w).length; return n <= 3 ? 1 : n === 4 ? 2 : n === 5 ? 4 : n === 6 ? 6 : n === 7 ? 10 : 15; };
export const pathWord = (board: string[], path: number[]) => path.map(i => board[i]).join('');
export const GOLD_MULTIPLIER = 2;
export function validPath(path: number[]) { return path.length >= MIN_LEN && new Set(path).size === path.length && path.every((p, i) => i === 0 || adjacent(path[i - 1]!, p)); }
/** Rotate the grid 90° clockwise: returns new index for each old index. */
export const rotateIndex = (i: number) => { const r = Math.floor(i / HUNT_SIZE), c = i % HUNT_SIZE; return c * HUNT_SIZE + (HUNT_SIZE - 1 - r); };

export type HuntSave = { date: string; language: Language; startedAt: number; found: string[]; finished: boolean; bonus?: string | null; gaveUp?: boolean; total?: number; golden?: string[] };
/** Given-up rounds use up the day but never count in statistics or rankings. */
export const countsInStats = (s: HuntSave | undefined | null) => !!s?.finished && !s.gaveUp;
const KEY = 'mrb-word-puzzle:hunt-v1';
export function loadHunt(): Record<string, HuntSave> { try { return JSON.parse(localStorage.getItem(KEY) ?? '{}'); } catch { return {}; } }
export function saveHunt(s: HuntSave) { const all = loadHunt(); all[s.date] = s; try { localStorage.setItem(KEY, JSON.stringify(all)); } catch { /* storage full: play continues */ } }
/** Points for one found word: gold-tile words double their base points; the bonus stays a flat extra. */
export const foundWordPoints = (w: string, bonus: string | null, gold: boolean) => wordPoints(w) * (gold ? GOLD_MULTIPLIER : 1) + (w === bonus ? BONUS_POINTS : 0);
/** `golden` undefined = legacy round (every word used gold, single points), so saved scores never change. */
export const huntScore = (found: string[], bonus: string | null = null, golden?: string[]) => found.reduce((s, w) => s + foundWordPoints(w, bonus, !!golden?.includes(w)), 0);
export const remaining = (s: HuntSave, now = Date.now()) => s.finished ? 0 : Math.max(0, HUNT_SECONDS - Math.floor((now - s.startedAt) / 1000));
