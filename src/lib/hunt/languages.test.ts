import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { beforeAll, describe, expect, it } from 'vitest';
import { allowedHuntWord, loadHuntLanguagePolicy } from './word-policy';
import packs from '@/lib/ord/words/packs.json';
import { huntLanguages, huntSupported } from './languages';
import { dailyBoard, solve, wordPoints } from './engine';
import { huntLetters } from './graphemes';
import { playableDailyBoard } from './playable-board';
import expansion from './words-expansion-v1.json';
import nativeBoards from './syllabic-boards-v1.json';
import legacyBoards from './legacy-schedules.test.json';
import type { Language } from '@/lib/i18n/languages';

describe('Ordjakt language parity', () => {
  beforeAll(async () => { await Promise.all(huntLanguages.map(loadHuntLanguagePolicy)); });
  it('supports exactly the same 32 playable languages as Word Puzzle', () => {
    expect([...huntLanguages].sort()).toEqual(['sv', ...Object.keys(packs)].sort());
    expect(huntLanguages.length).toBe(32);
    expect(huntSupported('th')).toBe(false);
  });
  it.each(huntLanguages)('has an offline playable dictionary and board for %s', language => {
    const entries = readFileSync(`src/lib/hunt/words/${language}.txt`, 'utf8').trim().split('\n');
    const words = new Set(entries);
    expect(words.size).toBeGreaterThan(1000);
    expect(words.size).toBe(entries.length);
    expect(entries.every(word => word === word.normalize('NFC'))).toBe(true);
    expect(entries.every(word => huntLetters(word).length >= 3 && huntLetters(word).length <= 9)).toBe(true);
    expect([...words].every(word => /^\p{L}[\p{L}\p{M}]*$/u.test(word))).toBe(true);
    const board = playableDailyBoard('2026-12-11', language, words);
    console.log(language, words.size, board.solutions.length, board.bonus);
    expect(board.board.length).toBe(16);
    expect(board.board.every(letter => huntLetters(letter).length === 1)).toBe(true);
    // The historical count includes rejected foreign words; never use it to approve vocabulary.
    expect(dailyBoard('2026-12-11', language, words).solutions.length).toBeGreaterThanOrEqual(30);
    expect(board.solutions.length).toBeGreaterThan(0);
    expect(board.solutions).toEqual(solve(board.board, board.gold, words, false).filter(word => allowedHuntWord(word, language)));
    expect(dailyBoard('2026-12-11', language, words).solutions.filter(word => allowedHuntWord(word, language)).every(word => board.solutions.includes(word))).toBe(true);
    expect(board.solutions.every(word => words.has(word))).toBe(true);
    expect(solve(board.board, board.gold, words)).toEqual(dailyBoard('2026-12-11', language, words).solutions);
  }, 30000);
  it('counts composed Hindi and Tamil letters as tiles rather than code points', () => {
    expect(huntLetters('कि')).toEqual(['कि']);
    expect(huntLetters('தமிழ்')).toEqual(['த', 'மி', 'ழ்']);
    expect(wordPoints('தமிழ்')).toBe(1);
    expect(wordPoints('கடிதம்')).toBe(2);
  });
  it.each(Object.entries(expansion.languages))('keeps the documented immutable %s dictionary', (language, provenance) => {
    const raw = readFileSync(`src/lib/hunt/words/${language}.txt`, 'utf8');
    expect(createHash('sha256').update(raw).digest('hex')).toBe(provenance.sha256);
    expect(new Set(raw.trim().split('\n')).size).toBe(provenance.count);
  });
  it.each(Object.entries(nativeBoards.languages))('keeps all sixteen prepared %s boards playable', (language, bank) => {
    const raw = readFileSync(`src/lib/hunt/words/${language}.txt`, 'utf8');
    const words = new Set(raw.trim().split('\n'));
    expect(createHash('sha256').update(raw).digest('hex')).toBe(bank.dictionarySha256);
    expect(bank.boards.length).toBe(16);
    for (const board of bank.boards) expect(solve(board.board, board.gold, words).length).toBeGreaterThanOrEqual(30);
    for (const date of ['2026-12-12', '2027-01-01']) {
      const playable = playableDailyBoard(date, language as Language, words);
      expect(playable.solutions.length).toBeGreaterThan(0);
      expect(playable.solutions).toEqual(solve(playable.board, playable.gold, words, false).filter(word => allowedHuntWord(word, language as Language)));
    }
  });
  it.each(Object.entries(legacyBoards))('preserves the prior assigned puzzle %s exactly', (key, fixture) => {
    const [language, date] = key.split(':');
    if (!language || !date) throw new Error('Invalid historical fixture');
    const words = new Set(readFileSync(`src/lib/hunt/words/${language}.txt`, 'utf8').split('\n'));
    const board = dailyBoard(date, language as Language, words);
    expect({ board: board.board, gold: board.gold, bonus: board.bonus, count: board.solutions.length }).toEqual(fixture);
  });
});