import type { Language } from '@/lib/i18n/languages';
import snapshot from './syllabic-boards-v1.json';
import { huntLetters } from './graphemes';

type Bank = { dictionarySha256: string; boards: { board: string[]; gold: number }[] };
const banks: Partial<Record<Language, Bank>> = snapshot.languages;

/** Frozen verified seeds avoid expensive on-phone syllable searches. Daily transforms preserve adjacency. */
export function syllabicHuntBoard(language: Language, words: Set<string>, random: () => number, solve: (board: string[], gold: number, words: Set<string>) => string[]) {
  const bank = banks[language];
  const seed = bank?.boards[Math.floor(random() * (bank?.boards.length ?? 0))];
  if (!seed) return null;
  const turns = Math.floor(random() * 4), reflect = random() < 0.5;
  const transform = (tile: number) => {
    let row = Math.floor(tile / 4), column = tile % 4;
    if (reflect) column = 3 - column;
    for (let turn = 0; turn < turns; turn++) { const nextRow = column; column = 3 - row; row = nextRow; }
    return row * 4 + column;
  };
  let board = Array<string>(16).fill('');
  seed.board.forEach((letter, tile) => { board[transform(tile)] = letter; });
  const gold = transform(seed.gold);
  let solutions = solve(board, gold, words);
  // Small deterministic mutations add daily variety without sacrificing the minimum word count.
  for (let attempt = 0; attempt < 64; attempt++) {
    const candidate = [...board];
    const tile = Math.floor(random() * 16);
    candidate[tile] = board[Math.floor(random() * 16)] ?? '';
    const possible = solve(candidate, gold, words);
    if (possible.length >= 30 && possible.length >= solutions.length - 2) { board = candidate; solutions = possible; }
  }
  return { board, gold, solutions, bonus: solutions.find(word => huntLetters(word).length >= 7) ?? null };
}