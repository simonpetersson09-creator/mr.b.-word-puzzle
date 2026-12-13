import { readFileSync } from 'node:fs';
import { beforeAll, describe, expect, it } from 'vitest';
import { allowedHuntWord, playableHuntWords, loadHuntLanguagePolicy } from './word-policy';
import { huntLanguages } from './languages';
import { dailyBoard, huntScore, solve } from './engine';
import { playableDailyBoard } from './playable-board';
import type { Language } from '@/lib/i18n/languages';
import reviewedExclusions from './reviewed-exclusions.json';

describe('Ordjakt word cleaning', () => {
  beforeAll(async () => { await Promise.all(huntLanguages.map(loadHuntLanguagePolicy)); });
  it('never substitutes another language when a locale has no approval snapshot', async () => {
    await expect(loadHuntLanguagePolicy('th')).rejects.toThrow('Missing Ordjakt language approval: th');
    expect(allowedHuntWord('ABOUT', 'th')).toBe(false);
  });
  it('rejects foreign English entries in Swedish without rejecting Swedish homographs', () => {
    expect([...playableHuntWords(new Set(['ABOUT', 'THIS', 'WITH', 'YOUR', 'THE', 'KATT', 'HUND', 'SOL', 'AND', 'DOG']), 'sv')]).toEqual(['KATT', 'HUND', 'SOL', 'AND', 'DOG']);
    expect(allowedHuntWord('ABOUT', 'en')).toBe(true);
    expect(allowedHuntWord('KATT', 'en')).toBe(false);
  });
  it.each(huntLanguages)('accepts only the locale approval list for %s', language => {
    const raw = new Set(readFileSync(`src/lib/hunt/words/${language}.txt`, 'utf8').trim().split('\n'));
    const approved = new Set(readFileSync(`src/lib/hunt/language-approvals/${language}.txt`, 'utf8').trim().split('\n'));
    expect(approved.size).toBeGreaterThan(100);
    expect([...approved].every(word => raw.has(word))).toBe(true);
    expect([...playableHuntWords(raw, language)].every(word => approved.has(word))).toBe(true);
    expect(allowedHuntWord('NOTAREALWORDXYZ', language)).toBe(false);
  });
  for (const [language, entries] of Object.entries(reviewedExclusions)) {
    const dictionary = new Set(readFileSync(`src/lib/hunt/words/${language}.txt`, 'utf8').trim().split('\n'));
    it.each(entries)('excludes reviewed ' + language + ' entry %s without changing the snapshot', word => {
      expect(dictionary.has(word)).toBe(true);
      expect(allowedHuntWord(word, language as Language)).toBe(false);
      expect(allowedHuntWord(word.toLowerCase().normalize('NFD'), language as Language)).toBe(false);
    });
  }
  it('excludes Swedish profanity and explicit entries from playable words', () => {
    const words = new Set(['KUK', 'FAN', 'FITTA', 'JÄVEL', 'KNULLA', 'KATT', 'HUND', 'SOL', 'SEX', 'SKIFT', 'KLOCKA']);
    expect([...playableHuntWords(words, 'sv')]).toEqual(['KATT', 'HUND', 'SOL', 'SEX', 'SKIFT', 'KLOCKA']);
    expect(allowedHuntWord('ja\u0308vel', 'sv')).toBe(false);
  });
  it.each<[Language, string]>([
    ['en', 'FUCK'], ['no', 'FAEN'], ['da', 'KUSSE'], ['fi', 'VITTU'], ['de', 'SCHEIßE'],
    ['fr', 'PUTAIN'], ['es', 'JODER'], ['it', 'CAZZO'], ['nl', 'KLOOTZAK'], ['pt', 'CARALHO'],
    ['pt-BR', 'CARALHO'], ['ca', 'FOLLAR'], ['ro', 'PIZDĂ'], ['tr', 'SİKTİR'], ['pl', 'KURWA'],
    ['cs', 'ČURÁK'], ['sk', 'KOKOT'], ['sl', 'PIČKA'], ['hr', 'KURAC'], ['hu', 'BAZDMEG'],
    ['id', 'NGENTOT'], ['ms', 'PUKIMAK'], ['vi', 'ĐỊT'], ['el', 'ΜΑΛΆΚΑΣ'], ['ru', 'ЕБАТЬ'],
    ['uk', 'ЇБАТИ'], ['ja', 'オナニー'], ['ko', '개새끼'], ['hi', 'मादरचोद'], ['bn', 'খানকি'], ['ta', 'புண்டை'],
  ])('rejects an explicit entry for %s', (language, word) => {
    expect(playableHuntWords(new Set([word]), language).size).toBe(0);
  });
  it('excludes blocked words from the solution count even when their path is valid', () => {
    const board = 'KUKXXXXXXXXXXXXX'.split('');
    expect(solve(board, 1, new Set(['KUK']))).toEqual(['KUK']);
    expect(solve(board, 1, playableHuntWords(new Set(['KUK']), 'sv'))).toEqual([]);
  });
  const words = new Set(readFileSync('src/lib/hunt/words/sv.txt', 'utf8').split('\n'));
  it.each(['2026-12-10', '2026-12-11', '2027-01-01'])('preserves the assigned board on %s', date => {
    const original = dailyBoard(date, 'sv', words);
    const cleaned = playableDailyBoard(date, 'sv', words);
    expect(cleaned.board).toEqual(original.board);
    expect(cleaned.gold).toBe(original.gold);
    expect(cleaned.solutions).toEqual(solve(original.board, original.gold, words, false).filter(word => allowedHuntWord(word, 'sv')));
    if (cleaned.bonus) expect(allowedHuntWord(cleaned.bonus, 'sv')).toBe(true);
  });
  it('does not remove words or points from previously saved results', () => {
    expect(huntScore(['KNULLA'], 'KNULLA')).toBe(16);
  });
});