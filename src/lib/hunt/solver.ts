import { huntLetters } from './graphemes';

export const neighbours = (i: number) => {
  const row = Math.floor(i / 4), column = i % 4, out: number[] = [];
  for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
    if (!dr && !dc) continue;
    const r = row + dr, c = column + dc;
    if (r >= 0 && c >= 0 && r < 4 && c < 4) out.push(r * 4 + c);
  }
  return out;
};
const prefixCache = new WeakMap<Set<string>, Set<string>>();
export function solve(board: string[], gold: number, words: Set<string>, requireGold = true): string[] {
  let prefixes = prefixCache.get(words);
  if (!prefixes) {
    prefixes = new Set<string>();
    for (const word of words) {
      const letters = huntLetters(word);
      for (let i = 1; i < letters.length; i++) prefixes.add(letters.slice(0, i).join(''));
    }
    prefixCache.set(words, prefixes);
  }
  const knownPrefixes = prefixes;
  const found = new Set<string>();
  const walk = (i: number, path: number[], text: string) => {
    const next = text + board[i];
    if (!knownPrefixes.has(next) && !words.has(next)) return;
    const extended = [...path, i];
    if (extended.length >= 3 && words.has(next) && (!requireGold || extended.includes(gold))) found.add(next);
    for (const n of neighbours(i)) if (!extended.includes(n)) walk(n, extended, next);
  };
  for (let i = 0; i < board.length; i++) walk(i, [], '');
  return [...found].sort((a, b) => b.length - a.length || a.localeCompare(b));
}