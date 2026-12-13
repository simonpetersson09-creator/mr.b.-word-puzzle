import { describe, expect, it, vi } from 'vitest';
import { savedHuntScore, huntStatistics } from './statistics';
import type { HuntSave } from './engine';

vi.mock('./engine', async importOriginal => {
  const original = await importOriginal<typeof import('./engine')>();
  return { ...original, loadHuntScheduleWords: vi.fn().mockResolvedValue(new Set(['VERBALT'])), dailyBoard: vi.fn().mockReturnValue({ bonus: 'VERBALT' }) };
});
const game: HuntSave = { date: '2026-12-10', language: 'sv', startedAt: 0, found: ['VERBALT', 'SOL'], finished: true };
describe('saved Ordjakt statistics', () => {
  it('includes the ten-point bonus in historical scores', async () => {
    expect(await savedHuntScore(game)).toBe(21);
  });
  it('keeps a saved bonus instead of assigning another bonus after updates', async () => {
    expect(await savedHuntScore({ ...game, found: ['VERBALT'], bonus: 'SOL' })).toBe(10);
    expect(await savedHuntScore({ ...game, bonus: null })).toBe(11);
  });
  it('includes the same bonus in best and average, ignoring unfinished games', () => {
    const second = { ...game, date: '2026-12-09', found: ['SOL'] };
    expect(huntStatistics([game, second, { ...game, date: '2026-12-08', finished: false }], { '2026-12-10': 21, '2026-12-09': 1 })).toEqual({ best: 21, average: 11 });
  });
});
describe('given-up hunts', () => {
  it('are excluded from best and average', () => {
    expect(huntStatistics([game, { ...game, date: '2026-12-09', gaveUp: true }], { '2026-12-10': 21, '2026-12-09': 50 })).toEqual({ best: 21, average: 21 });
  });
});
