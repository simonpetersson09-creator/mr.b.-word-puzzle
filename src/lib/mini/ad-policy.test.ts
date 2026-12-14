import { describe, expect, it, vi } from 'vitest';
import { startMini, type MiniPuzzle } from './engine';
import { miniPreloadRound } from './ad-policy';
import { createDailyAds } from '../native/interstitial';

const puzzle: MiniPuzzle = {
  id: 'ads', language: 'sv', cells: ['S','O','L','I','S','B','Y',...Array<null>(18).fill(null)],
  entries: [
    { number: 1, direction: 'across', cells: [0,1,2], answer: 'SOL', clue: 'Sol' },
    { number: 2, direction: 'across', cells: [3,4], answer: 'IS', clue: 'Is' },
    { number: 3, direction: 'down', cells: [5,6], answer: 'BY', clue: 'By' },
  ],
};
const save = startMini('2026-12-14', puzzle);
describe('Mini completion ad preload', () => {
  it('prepares completion inventory when two words remain, including restored progress', () => {
    expect(miniPreloadRound(save)).toBe('mini:2026-12-14:h1');
    expect(miniPreloadRound({ ...save, letters: ['S','O','L'] })).toBe('mini:2026-12-14');
  });
  it('keeps completion inventory at one remaining word and never preloads restored completions', () => {
    expect(miniPreloadRound({ ...save, letters: ['S','O','L','I','S'] })).toBe('mini:2026-12-14');
    expect(miniPreloadRound({ ...save, finished: true })).toBeNull();
  });
  it('reuses ready hint inventory at two words without requesting another ad', async () => {
    const adapter = { consent: async () => true, prepare: vi.fn(async () => {}), show: vi.fn(async (_round?: string) => {}) };
    const ads = createDailyAds(adapter);
    await ads.initialize();
    ads.preload(miniPreloadRound(save)!, 1);
    await ads.settled();
    const target = miniPreloadRound({ ...save, letters: ['S','O','L'] })!;
    ads.retarget('mini:2026-12-14:h1', target);
    ads.preload(target, 1);
    await ads.settled();
    await ads.afterResult(target, true);
    expect(adapter.prepare).toHaveBeenCalledTimes(1);
    expect(adapter.show).toHaveBeenCalledWith('mini:2026-12-14');
  });
  it('allows a hint near completion and prepares a fresh result ad afterwards', async () => {
    const adapter = { consent: async () => true, prepare: vi.fn(async () => {}), show: vi.fn(async (_round?: string) => {}) };
    const ads = createDailyAds(adapter);
    await ads.initialize();
    const nearEnd = { ...save, letters: ['S','O','L'] };
    const target = miniPreloadRound(nearEnd)!;
    ads.preload(target, 1); await ads.settled();
    ads.retarget(target, 'mini:2026-12-14:h1');
    await ads.afterResult('mini:2026-12-14:h1', true);
    ads.preload(miniPreloadRound({ ...nearEnd, hints: 1 })!, 1); await ads.settled();
    await ads.afterResult(target, true);
    expect(adapter.prepare).toHaveBeenCalledTimes(2);
    expect(adapter.show.mock.calls.map(call => call[0])).toEqual(['mini:2026-12-14:h1', target]);
  });
});