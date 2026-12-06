import { beforeEach, expect, it, vi } from 'vitest';
vi.mock('@capacitor/core', () => ({ Capacitor: { isNativePlatform: () => false } }));
import { cacheRank, readCachedRank, restoreCachedRank } from './rank-cache';
beforeEach(() => localStorage.clear());
it('restores the previous country percentile and replaces it only with a valid fresh result', async () => {
  await cacheRank({ month: '2026-12', country: 'SE', players: 10, betterThan: 70 });
  expect(await restoreCachedRank()).toEqual({ month: '2026-12', country: 'SE', players: 10, betterThan: 70 });
  await cacheRank({ month: '2026-12', country: 'SE', players: 12, betterThan: 75 });
  expect(readCachedRank()?.betterThan).toBe(75);
  await cacheRank({ month: '2026-12', country: 'SE', players: 12, betterThan: 101 });
  expect(readCachedRank()?.betterThan).toBe(75);
});
it('ignores damaged cached values without stopping the game', () => {
  localStorage.setItem('mrb-word-puzzle:country-monthly-rank-v2', '{bad');
  expect(readCachedRank()).toBeNull();
});
it('does not restore the old lifetime-win comparison', () => {
  localStorage.setItem('mrb-word-puzzle:country-rank-v1', JSON.stringify({country:'SE',players:1,betterThan:100}));
  expect(readCachedRank()).toBeNull();
});
it('persists no comparison instead of turning a solo player into 100 percent', async () => {
  await cacheRank({month:'2026-12',country:'SE',players:0,betterThan:null});
  expect((await restoreCachedRank())?.betterThan).toBeNull();
  await cacheRank({month:'2026-12',country:'SE',players:0,betterThan:100});
  expect(readCachedRank()?.betterThan).toBeNull();
});