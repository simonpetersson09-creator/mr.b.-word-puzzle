import { describe, it, expect } from 'vitest';
import { typeAt, eraseAt, cellLetters } from './cells';
describe('free cell input', () => {
  it('types left to right without a selection', () => {
    expect(typeAt('AB', 'C', null)).toEqual({ input: 'ABC', cursor: null });
  });
  it('places a letter in any chosen cell and moves to the next empty one', () => {
    const r = typeAt('', 'E', 3);
    expect(cellLetters(r.input)).toEqual([undefined, undefined, undefined, 'E', undefined]);
    expect(r.cursor).toBe(4);
    expect(typeAt(r.input, 'R', 4)).toEqual({ input: '   ER', cursor: 0 });
  });
  it('fills earlier holes before appending when no cell is selected', () => {
    expect(typeAt('A C', 'B', null).input).toBe('ABC');
  });
  it('erases the selected cell, then the one before it', () => {
    expect(eraseAt('ABC', 1)).toEqual({ input: 'A C', cursor: 1 });
    expect(eraseAt('A C', 1)).toEqual({ input: '  C', cursor: 0 });
    expect(eraseAt('A C', null)).toEqual({ input: 'A', cursor: null });
  });
});
