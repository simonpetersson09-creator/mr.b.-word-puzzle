import { letters } from './words/localized';
/** Empty cell placeholder inside the in-progress guess; it always fails guess validation. */
export const HOLE = ' ';
const WIDTH = 5;
const pad = (input: string) => { const c = letters(input); while (c.length < WIDTH) c.push(HOLE); return c.slice(0, WIDTH); };
const pack = (cells: string[]) => cells.join('').replace(/ +$/u, '');
export const cellLetters = (input: string) => pad(input).map(c => c === HOLE ? undefined : c);
/** Place a letter in the selected cell (or the first empty one) and return the next cursor. */
export function typeAt(input: string, letter: string, cursor: number | null): { input: string; cursor: number | null } {
  const cells = pad(input);
  const at = cursor ?? cells.indexOf(HOLE);
  if (at < 0) return { input, cursor };
  cells[at] = letter;
  const after = cells.findIndex((c, i) => i > at && c === HOLE);
  const next = after >= 0 ? after : cells.indexOf(HOLE);
  return { input: pack(cells), cursor: cursor === null || next < 0 ? null : next };
}
/** Clear the selected cell, or the cell before it when already empty; without a selection remove the last letter. */
export function eraseAt(input: string, cursor: number | null): { input: string; cursor: number | null } {
  const cells = pad(input);
  if (cursor === null) { const last = cells.map(c => c !== HOLE).lastIndexOf(true); if (last >= 0) cells[last] = HOLE; return { input: pack(cells), cursor: null }; }
  if (cells[cursor] !== HOLE) { cells[cursor] = HOLE; return { input: pack(cells), cursor }; }
  const prev = Math.max(0, cursor - 1); cells[prev] = HOLE;
  return { input: pack(cells), cursor: prev };
}
