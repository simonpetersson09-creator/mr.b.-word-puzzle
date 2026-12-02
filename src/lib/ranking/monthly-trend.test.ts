import { beforeEach, expect, it, vi } from 'vitest';

beforeEach(() => { vi.resetModules(); localStorage.clear(); });

it('shows an improvement only against the preceding calendar day', async () => {
  const trend = await import('./monthly-trend');
  expect(await trend.recordMonthlyPlace('world', '2026-12', '2026-12-01', 10)).toBeNull();
  expect(await trend.recordMonthlyPlace('world', '2026-12', '2026-12-02', 7)).toBe(3);
  expect(trend.readMonthlyPlaceChange('world', '2026-12', '2026-12-02', 7)).toBe(3);
});

it('uses a negative value for a lower position and none for an unchanged position', async () => {
  const trend = await import('./monthly-trend');
  await trend.recordMonthlyPlace('friends', '2026-12', '2026-12-01', 7);
  expect(await trend.recordMonthlyPlace('friends', '2026-12', '2026-12-02', 9)).toBe(-2);
  expect(await trend.recordMonthlyPlace('friends', '2026-12', '2026-12-03', 9)).toBe(0);
});

it('does not invent a comparison after a missing day or across scopes', async () => {
  const trend = await import('./monthly-trend');
  await trend.recordMonthlyPlace('world', '2026-12', '2026-11-30', 4);
  expect(await trend.recordMonthlyPlace('world', '2026-12', '2026-12-02', 2)).toBeNull();
  expect(await trend.recordMonthlyPlace('friends', '2026-12', '2026-12-02', 2)).toBeNull();
});
