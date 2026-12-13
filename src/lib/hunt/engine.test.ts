import { describe, it, expect } from 'vitest';
import { solve, validPath, dailyBoard, wordPoints, rotateIndex, huntScore } from './engine';
const board = 'KATTOSXXXXXXXXXX'.split('');
describe('ordjakt', () => {
  it('only accepts adjacent paths through the gold tile', () => {
    expect(validPath([0, 1, 2])).toBe(true);
    expect(validPath([0, 2, 3])).toBe(false); // 0 and 2 not adjacent
    expect(validPath([0, 1, 2])).toBe(true); // gold tile no longer required
    expect(validPath([0, 1])).toBe(false); // too short
  });
  it('finds words through gold only', () => {
    const w = new Set(['KATT', 'KAT', 'TOS']);
    expect(solve(board, 0, w)).toEqual(['KATT', 'KAT']);
  });
  it('gives the same board every time for a date and language', () => {
    const w = new Set(['KATT', 'HUND', 'ROS', 'SOL', 'TAL']);
    expect(dailyBoard('2026-12-11', 'sv', w).board).toEqual(dailyBoard('2026-12-11', 'sv', w).board);
  });
  it('adds bonus points for the daily bonus word', () => { expect(huntScore(['VERBALT','SOL'], 'VERBALT')).toBe(10 + 10 + 1); });
  it('doubles words through the gold tile, bonus stays flat', () => { expect(huntScore(['VERBALT', 'SOL', 'KATTER'], 'VERBALT', ['VERBALT', 'SOL'])).toBe(20 + 10 + 2 + 6); });
  it('keeps legacy rounds without gold markers at single points', () => { expect(huntScore(['SOL', 'KATTER'])).toBe(7); });
  it('solves words without the gold tile when not required', () => { const b = 'SOLXXXXXXXXXXXXX'.split(''); expect(solve(b, 15, new Set(['SOL']), false)).toEqual(['SOL']); expect(solve(b, 15, new Set(['SOL']))).toEqual([]); });
  it('scores longer words higher', () => { expect(wordPoints('SOL')).toBe(1); expect(wordPoints('KATTER')).toBe(6); });
  it('rotates corners clockwise', () => { expect(rotateIndex(0)).toBe(3); expect(rotateIndex(3)).toBe(15); });
});
