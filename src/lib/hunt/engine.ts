import type { Language } from '@/lib/i18n/languages';

/** Ordjakt: one daily 4×4 board per language; words use adjacent tiles and must contain the gold tile. */
export const HUNT_SECONDS = 120;
export const HUNT_SIZE = 4;
export const MIN_LEN = 3;
/** Each daily board aims for at least this many words and one bonus word of BONUS_MIN_LEN+ letters. */
export const MIN_WORDS = 30;
export const BONUS_MIN_LEN = 7;
export const BONUS_POINTS = 10;
export const huntLanguages = ['sv','en','no','da','fi','de','fr','es','nl','it','pt'] as const satisfies readonly Language[];
export const huntSupported = (l: Language) => (huntLanguages as readonly string[]).includes(l);

const loaders = import.meta.glob('./words/*.txt', { query: '?raw', import: 'default' }) as Record<string, () => Promise<string>>;
const cache = new Map<string, Set<string>>();
export async function loadHuntWords(l: Language): Promise<Set<string> | null> {
  if (!huntSupported(l)) return null;
  if (!cache.has(l)) { const raw = await loaders[`./words/${l}.txt`]!(); cache.set(l, new Set(raw.split('\n'))); }
  return cache.get(l)!;
}

function rng(seed: number) { return () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function hash(s: string) { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.codePointAt(0)!, 16777619); return h >>> 0; }

export const neighbours = (i: number) => { const r = Math.floor(i / HUNT_SIZE), c = i % HUNT_SIZE, out: number[] = [];
  for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) { if (!dr && !dc) continue; const rr = r + dr, cc = c + dc; if (rr >= 0 && cc >= 0 && rr < HUNT_SIZE && cc < HUNT_SIZE) out.push(rr * HUNT_SIZE + cc); }
  return out; };
export const adjacent = (a: number, b: number) => neighbours(a).includes(b);

/** Every dictionary word on the board that passes through the gold tile. */
export function solve(board: string[], gold: number, words: Set<string>): string[] {
  const prefixes = new Set<string>(); for (const w of words) { const ch = Array.from(w); for (let i = 1; i < ch.length; i++) prefixes.add(ch.slice(0, i).join('')); }
  const found = new Set<string>();
  const walk = (i: number, path: number[], s: string) => {
    const next = s + board[i]; if (!prefixes.has(next) && !words.has(next)) return;
    const p = [...path, i];
    if (p.length >= MIN_LEN && words.has(next) && p.includes(gold)) found.add(next);
    for (const n of neighbours(i)) if (!p.includes(n)) walk(n, p, next);
  };
  for (let i = 0; i < board.length; i++) walk(i, [], '');
  return [...found].sort((a, b) => b.length - a.length || a.localeCompare(b));
}

/** Deterministic daily board: letters sampled from the dictionary's frequencies; the richest of several candidates wins. */
export function dailyBoard(date: string, l: Language, words: Set<string>) {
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

export const wordPoints = (w: string) => { const n = Array.from(w).length; return n <= 3 ? 1 : n === 4 ? 2 : n === 5 ? 4 : n === 6 ? 6 : n === 7 ? 10 : 15; };
export const pathWord = (board: string[], path: number[]) => path.map(i => board[i]).join('');
export function validPath(path: number[], gold: number) { return path.length >= MIN_LEN && path.includes(gold) && new Set(path).size === path.length && path.every((p, i) => i === 0 || adjacent(path[i - 1]!, p)); }
/** Rotate the grid 90° clockwise: returns new index for each old index. */
export const rotateIndex = (i: number) => { const r = Math.floor(i / HUNT_SIZE), c = i % HUNT_SIZE; return c * HUNT_SIZE + (HUNT_SIZE - 1 - r); };

export type HuntSave = { date: string; language: Language; startedAt: number; found: string[]; finished: boolean; bonus?: string | null; gaveUp?: boolean };
/** Given-up rounds use up the day but never count in statistics or rankings. */
export const countsInStats = (s: HuntSave | undefined | null) => !!s?.finished && !s.gaveUp;
const KEY = 'mrb-word-puzzle:hunt-v1';
export function loadHunt(): Record<string, HuntSave> { try { return JSON.parse(localStorage.getItem(KEY) ?? '{}'); } catch { return {}; } }
export function saveHunt(s: HuntSave) { const all = loadHunt(); all[s.date] = s; try { localStorage.setItem(KEY, JSON.stringify(all)); } catch { /* storage full: play continues */ } }
export const huntScore = (found: string[], bonus: string | null = null) => found.reduce((s, w) => s + wordPoints(w) + (w === bonus ? BONUS_POINTS : 0), 0);
export const remaining = (s: HuntSave, now = Date.now()) => s.finished ? 0 : Math.max(0, HUNT_SECONDS - Math.floor((now - s.startedAt) / 1000));
