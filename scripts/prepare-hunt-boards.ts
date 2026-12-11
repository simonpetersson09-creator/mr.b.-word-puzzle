/** Offline preparation; run with Bun and an output path outside the project before copying the verified snapshot. */
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { expandedHuntBoard } from '../src/lib/hunt/expanded-board';
import { solve } from '../src/lib/hunt/solver';
import { huntLetters } from '../src/lib/hunt/graphemes';
import type { Language } from '../src/lib/i18n/languages';

const output = process.argv[2];
if (!output?.startsWith('/tmp/')) throw new Error('Provide an output path under /tmp');
const languages: Language[] = ['ja', 'ko', 'hi', 'bn', 'ta'];
const result: Record<string, unknown> = {};
for (const language of languages) {
  const raw = readFileSync(`src/lib/hunt/words/${language}.txt`, 'utf8');
  const words = new Set(raw.trim().split('\n'));
  const initial = expandedHuntBoard('2026-12-11', language, words, solve, false);
  if (initial.solutions.length < 30) throw new Error(`Insufficient ${language} seed`);
  let seed = 1234567;
  const random = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
  const letters = [...new Set([...words].flatMap(huntLetters))];
  const boards = [];
  let current = initial;
  for (let slot = 0; slot < 16; slot++) {
    for (let attempt = 0; attempt < 128; attempt++) {
      const board = [...current.board];
      board[Math.floor(random() * 16)] = letters[Math.floor(random() * letters.length)] ?? board[0] ?? '';
      const gold = attempt % 16 === 0 ? Math.floor(random() * 16) : current.gold;
      const solutions = solve(board, gold, words);
      if (solutions.length >= 30) current = { board, gold, solutions, bonus: solutions.find(word => huntLetters(word).length >= 7) ?? null };
    }
    boards.push({ board: current.board, gold: current.gold });
  }
  result[language] = { dictionarySha256: createHash('sha256').update(raw).digest('hex'), boards };
  console.log(language, 'prepared', boards.length, 'boards, final words', current.solutions.length);
}
writeFileSync(output, JSON.stringify({ epoch: 'hunt-expansion-v1', languages: result }, null, 2) + '\n');
