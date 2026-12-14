import { describe, expect, it } from 'vitest';
import { miniWordReveal, solvedMiniCells } from './word-reveal';
import type { MiniPuzzle } from './engine';
const puzzle: MiniPuzzle = { id: 'reveal', language: 'sv', cells: ['S','O','L',null,null,'A',null,null,'G',...Array<null>(16).fill(null)], entries: [
  { number: 1, direction: 'across', cells: [0,1,2], answer: 'SOL', clue: 'Test' },
  { number: 2, direction: 'down', cells: [2,5,8], answer: 'LAG', clue: 'Test' },
] };
describe('Mini whole-word reveal', () => {
  it('only marks a complete correct word green, not correct isolated letters', () => {
    expect([...solvedMiniCells(puzzle, ['S','O',''])]).toEqual([]);
    expect(miniWordReveal(puzzle, ['S','O',''], ['S','O','X'])).toEqual({});
    expect(miniWordReveal(puzzle, ['S','O',''], ['S','O','L'])).toEqual({0:0,1:65,2:130});
    expect([...solvedMiniCells(puzzle, ['S','O','L'])]).toEqual([0,1,2]);
  });
  it('keeps restored solved words green without replaying the reveal', () => {
    const saved = ['S','O','L'];
    expect(miniWordReveal(puzzle, saved, [...saved])).toEqual({});
    expect(solvedMiniCells(puzzle, saved).size).toBe(3);
  });
  it('reveals a crossing word top to bottom without re-flipping the solved intersection', () => {
    const before = ['S','O','L','','','A','','',''];
    const after = [...before]; after[8] = 'G';
    expect(miniWordReveal(puzzle, before, after)).toEqual({5:65,8:130});
    expect([...solvedMiniCells(puzzle, after)]).toEqual([0,1,2,5,8]);
  });
  it('removes green from an edited wrong word but preserves a still-solved crossing', () => {
    const letters = ['X','O','L','','','A','','','G'];
    expect([...solvedMiniCells(puzzle, letters)]).toEqual([2,5,8]);
  });
});