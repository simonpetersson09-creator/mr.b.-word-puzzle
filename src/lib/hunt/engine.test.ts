import { describe, it, expect } from 'vitest';
import { solve, validPath, dailyBoard, wordPoints, rotateIndex, huntScore } from './engine';
const board = 'KATTOSXXXXXXXXXX'.split('');
describe('ordjakt', () => {
  it('only accepts adjacent paths through the gold tile', () => {
    expect(validPath([0, 1, 2], 1)).toBe(true);
    expect(validPath([0, 2, 3], 2)).toBe(false); // 0 and 2 not adjacent
    expect(validPath([0, 1, 2], 5)).toBe(false); // gold missing
    expect(validPath([0, 1], 1)).toBe(false); // too short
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
  it('scores longer words higher', () => { expect(wordPoints('SOL')).toBe(1); expect(wordPoints('KATTER')).toBe(6); });
  it('rotates corners clockwise', () => { expect(rotateIndex(0)).toBe(3); expect(rotateIndex(3)).toBe(15); });
});
