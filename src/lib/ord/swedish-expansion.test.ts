import { describe, expect, it } from 'vitest';
import snapshot from './words/schedule-swedish-v3.json';
import { SWEDISH_V3_EPOCH, isUnsafeAnswer, scheduledPool } from './words/answer-policy';
import { dictionarySet, newRound, submitGuess, dayNumber, hasWon } from './engine';

const dateAt = (offset: number) => new Date((dayNumber(SWEDISH_V3_EPOCH) + offset) * 864e5).toISOString().slice(0, 10);

describe('20 harder Swedish answers', () => {
  it('appends exactly 20 new accepted five-letter words from the new epoch', () => {
    const old = scheduledPool(dateAt(-1), 'sv');
    expect(snapshot.additions).toHaveLength(20);
    expect(new Set(snapshot.additions).size).toBe(20);
    expect(scheduledPool(SWEDISH_V3_EPOCH, 'sv')).toEqual([...old, ...snapshot.additions]);
    for (const word of snapshot.additions) {
      expect(word).toMatch(/^[A-ZÅÄÖ]{5}$/);
      expect(old).not.toContain(word);
      expect(isUnsafeAnswer(word, 'sv')).toBe(false);
      expect(dictionarySet.has(word)).toBe(true);
    }
  });
  it('keeps already assigned Swedish words and other languages unchanged', () => {
    expect([0, 1, 2].map(slot => newRound('2026-12-17', 'sv', slot).answer)).toEqual(['ANING', 'DEKOR', 'DISIG']);
    for (const language of ['en', 'de', 'ko'] as const) expect(scheduledPool(SWEDISH_V3_EPOCH, language)).toEqual(scheduledPool(dateAt(-1), language));
  });
  it('plays every word once per cycle, new ones included, without repeating recent words', () => {
    const pool = scheduledPool(SWEDISH_V3_EPOCH, 'sv');
    const recent = new Set<string>();
    for (let day = -14; day < 0; day++) for (let slot = 0; slot < 3; slot++) recent.add(newRound(dateAt(day), 'sv', slot).answer);
    const words: string[] = [];
    for (let index = 0; index < pool.length; index++) {
      const round = newRound(dateAt(Math.floor(index / 3)), 'sv', index % 3);
      words.push(round.answer);
      expect(hasWon(submitGuess(round, round.answer).round)).toBe(true);
    }
    expect(new Set(words).size).toBe(pool.length);
    for (const word of snapshot.additions) expect(words).toContain(word);
    for (const word of words.slice(0, 200)) expect(recent.has(word), word).toBe(false);
  });
});
