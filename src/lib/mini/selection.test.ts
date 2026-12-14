import { describe, expect, it } from 'vitest';
import { unfinishedMiniEntry, type MiniPuzzle } from './engine';

const across = { number: 1, direction: 'across' as const, cells: [0,1,2], answer: 'SOL', clue: 'Sol' };
const down = { number: 2, direction: 'down' as const, cells: [2,5,8], answer: 'LAG', clue: 'Lag' };
const other = { number: 3, direction: 'across' as const, cells: [10,11], answer: 'IS', clue: 'Is' };
const puzzle: MiniPuzzle = { id: 'selection', language: 'sv', cells: Array<string|null>(25).fill(null), entries: [across,down,other] };

describe('Mini unfinished selection', () => {
  it('selects the unfinished crossing instead of the solved horizontal word', () => {
    expect(unfinishedMiniEntry(puzzle, ['S','O','L'], across, 2)).toBe(down);
  });
  it('selects an unfinished horizontal crossing instead of the solved vertical word', () => {
    const letters = Array<string>(25).fill(''); letters[2]='L'; letters[5]='A'; letters[8]='G';
    expect(unfinishedMiniEntry(puzzle, letters, down, 2)).toBe(across);
  });
  it('skips solved words when there is no unfinished crossing at the chosen cell', () => {
    const letters = Array<string>(25).fill(''); letters[0]='S'; letters[1]='O'; letters[2]='L'; letters[5]='A'; letters[8]='G';
    expect(unfinishedMiniEntry(puzzle, letters, across, 0)).toBe(other);
    expect(unfinishedMiniEntry(puzzle, letters, down, 5, -1)).toBe(other);
  });
  it('keeps an unfinished requested word and terminates when all words are solved', () => {
    expect(unfinishedMiniEntry(puzzle, [], across, 2)).toBe(across);
    const letters = Array<string>(25).fill(''); letters[0]='S'; letters[1]='O'; letters[2]='L'; letters[5]='A'; letters[8]='G'; letters[10]='I'; letters[11]='S';
    expect(unfinishedMiniEntry(puzzle, letters, down)).toBe(down);
  });
});