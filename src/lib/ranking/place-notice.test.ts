import { describe, expect, it } from 'vitest';
import { placeDrop } from './place-notice';
import type { MonthlyBoard } from './monthly';

const board = (place: number | null, month = '2026-12', joined = true): MonthlyBoard => ({
  month, country: 'SE', joined, name: 'A', leaders: [], self: place === null ? null : { name: 'A', played: 3, average: 0, place },
});
describe('place drop notices', () => {
  it('notifies when the place gets worse in the same month', () => {
    expect(placeDrop({ month: '2026-12', place: 2 }, board(4)).dropped).toBe(4);
  });
  it('does not notify on improvement, first sight or a new month', () => {
    expect(placeDrop({ month: '2026-12', place: 4 }, board(2)).dropped).toBeNull();
    expect(placeDrop(null, board(4)).dropped).toBeNull();
    expect(placeDrop({ month: '2026-11', place: 1 }, board(5)).dropped).toBeNull();
  });
  it('keeps the baseline when the player is not ranked', () => {
    const base = { month: '2026-12', place: 3 };
    expect(placeDrop(base, board(null))).toEqual({ next: base, dropped: null });
    expect(placeDrop(base, board(9, '2026-12', false)).dropped).toBeNull();
  });
});
