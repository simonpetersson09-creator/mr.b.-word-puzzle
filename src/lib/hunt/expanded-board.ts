import type { Language } from '@/lib/i18n/languages';
import { huntLetters } from './graphemes';
import { syllabicHuntBoard } from './syllabic-board';

/** Separate expansion epoch: this must never participate in the original eleven schedules. */
export function expandedHuntBoard(date: string, language: Language, words: Set<string>, solve: (board: string[], gold: number, words: Set<string>) => string[], usePrepared = true) {
  let seed = 2166136261;
  for (const c of `${date}:${language}:hunt-expansion-v1`) seed = Math.imul(seed ^ (c.codePointAt(0) ?? 0), 16777619);
  const random = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
  const syllabic = usePrepared ? syllabicHuntBoard(language, words, random, solve) : null;
  if (syllabic) return syllabic;
  const counts = new Map<string, number>();
  const anchors: string[][] = [];
  const shortAnchors: string[][] = [];
  for (const word of words) {
    const letters = huntLetters(word);
    for (const letter of letters) counts.set(letter, (counts.get(letter) ?? 0) + 1);
    if (letters.length >= 7 && letters.length <= 9) anchors.push(letters);
    if (letters.length >= 3 && letters.length <= 6) shortAnchors.push(letters);
  }
  const bag = [...counts].sort((a, b) => b[1] - a[1]).slice(0, 48);
  const total = bag.reduce((sum, entry) => sum + entry[1], 0);
  const pick = () => { let value = random() * total; for (const [letter, count] of bag) { value -= count; if (value <= 0) return letter; } return bag[0]?.[0] ?? ''; };
  const snake = [0, 1, 2, 3, 7, 6, 5, 4, 8, 9, 10, 11, 15, 14, 13, 12];
  let best: { board: string[]; gold: number; solutions: string[]; bonus: string | null } | null = null;
  for (let candidate = 0; candidate < 80; candidate++) {
    const board = Array.from({ length: 16 }, pick);
    let gold = Math.floor(random() * 16);
    const anchor = anchors[Math.floor(random() * anchors.length)];
    if (anchor && candidate % 2 === 0) {
      const offset = Math.floor(random() * (17 - anchor.length));
      anchor.forEach((letter, index) => { const tile = snake[offset + index]; if (tile !== undefined) board[tile] = letter; });
      gold = snake[offset + Math.floor(random() * anchor.length)] ?? gold;
    }
    const solutions = solve(board, gold, words);
    const bonus = solutions.find(word => huntLetters(word).length >= 7) ?? null;
    const rank = (entry: { solutions: string[]; bonus: string | null }) => entry.solutions.length + (entry.bonus ? 5 : 0) + (entry.solutions.length >= 30 ? 1000 : 0);
    const entry = { board, gold, solutions, bonus };
    if (!best || rank(entry) > rank(best)) best = entry;
    if (candidate >= 11 && best.solutions.length >= 30 && best.bonus) break;
  }
  if (!best) throw new Error('Missing Ordjakt dictionary');
  // Syllabic scripts need correlated letters, not independent alphabet samples.
  // Bounded deterministic hill-climbing preserves the expansion epoch and all original schedules.
  let current = best;
  const attempts = language === 'ko' ? 40000 : 4000;
  for (let attempt = 0; attempt < attempts && (best.solutions.length < 30 || !best.bonus); attempt++) {
    const board = [...current.board];
    let gold = current.gold;
    if (attempt % 8 === 0) {
      const anchor = shortAnchors[Math.floor(random() * shortAnchors.length)];
      if (anchor) {
        const offset = Math.floor(random() * (17 - anchor.length));
        anchor.forEach((letter, index) => { const tile = snake[offset + index]; if (tile !== undefined) board[tile] = letter; });
        gold = snake[offset + Math.floor(random() * anchor.length)] ?? gold;
      }
    } else {
      board[Math.floor(random() * 16)] = pick();
      if (attempt % 17 === 0) gold = Math.floor(random() * 16);
    }
    const solutions = solve(board, gold, words);
    const entry = { board, gold, solutions, bonus: solutions.find(word => huntLetters(word).length >= 7) ?? null };
    const value = (item: typeof entry) => item.solutions.length + (item.bonus ? 5 : 0) + (item.solutions.length >= 30 ? 1000 : 0);
    if (value(entry) > value(best)) best = entry;
    if (value(entry) >= value(current) || (attempt % 100 < 20 && random() < 0.15)) current = entry;
    if (attempt % 100 === 99) current = best;
  }
  return best;
}