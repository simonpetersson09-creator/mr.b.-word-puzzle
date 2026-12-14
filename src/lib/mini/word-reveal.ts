import { entrySolved, type MiniPuzzle } from './engine';

export function solvedMiniCells(puzzle: MiniPuzzle, letters: string[]) {
  return new Set(puzzle.entries.filter(entry => entrySolved(entry, letters)).flatMap(entry => entry.cells));
}

/** Reveal whole newly solved words, once per cell; solved crossings do not flip twice. */
export function miniWordReveal(puzzle: MiniPuzzle, before: string[], after: string[]) {
  const alreadyGreen = solvedMiniCells(puzzle, before);
  const delays: Record<number, number> = {};
  for (const entry of puzzle.entries) {
    if (entrySolved(entry, before) || !entrySolved(entry, after)) continue;
    entry.cells.forEach((cell, index) => {
      if (!alreadyGreen.has(cell) && delays[cell] === undefined) delays[cell] = index * 65;
    });
  }
  return delays;
}