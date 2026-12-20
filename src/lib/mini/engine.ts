import { z } from 'zod';
export const MINI_SIZES = [5, 6] as const;
/** Side length of a square puzzle; older saved rounds stay 5×5 while new catalogs may be 6×6. */
export const miniSize = (puzzle: { cells: unknown[] }) => Math.round(Math.sqrt(puzzle.cells.length));
export const miniLetters = (text: string) => Array.from(new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(text.normalize('NFC')), s => s.segment);
export type Direction = 'across' | 'down';
export type MiniEntry = { number: number; direction: Direction; cells: number[]; answer: string; clue: string };
export type MiniPuzzle = { id: string; language: string; cells: (string | null)[]; entries: MiniEntry[] };
const entrySchema = z.object({ number: z.number().int().positive(), direction: z.enum(['across','down']), cells: z.array(z.number().int().min(0).max(35)).min(2).max(6), answer: z.string(), clue: z.string().min(1) });
export const puzzleSchema = z.object({ id: z.string(), language: z.string(), cells: z.array(z.string().nullable()).refine(c=>c.length===25||c.length===36), entries: z.array(entrySchema).min(2) }).refine(p=>p.entries.every(e=>e.cells.every(i=>i<p.cells.length)));
export const miniSaveSchema = z.object({ date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), puzzle: puzzleSchema, letters: z.array(z.string().refine(s=>s==='' || miniLetters(s).length===1)), hintedCells: z.array(z.number().int().min(0).max(35)).optional(), elapsed: z.number().nonnegative(), hints: z.number().int().nonnegative(), checks: z.number().int().nonnegative(), finished: z.boolean(), updatedAt: z.number().nonnegative() }).refine(s=>s.letters.length===s.puzzle.cells.length).refine(s=>(s.hintedCells ?? []).every(i=>!!s.puzzle.cells[i] && s.letters[i]===s.puzzle.cells[i])).refine(s=>!s.finished || s.puzzle.cells.every((c,i)=>c===null || c===s.letters[i]));
export type MiniSave = z.infer<typeof miniSaveSchema>;
export const entrySolved = (entry: MiniEntry, letters: string[]) => entry.cells.map(i => letters[i] ?? '').join('') === entry.answer;
/** Derive solved locks from the saved grid; hint locks persist independently of whole words. */
export const miniCellLocked = (save: MiniSave, cell: number) => (save.hintedCells ?? []).includes(cell) || save.puzzle.entries.some(entry => entry.cells.includes(cell) && entrySolved(entry, save.letters));
/** Prefer an unfinished crossing, then scan in navigation order; completed grids keep their selection. */
export function unfinishedMiniEntry(puzzle: MiniPuzzle, letters: string[], requested: MiniEntry, cell = requested.cells[0], delta = 1): MiniEntry {
  if (!entrySolved(requested, letters)) return requested;
  const crossing = puzzle.entries.find(e => e !== requested && cell !== undefined && e.cells.includes(cell) && !entrySolved(e, letters));
  if (crossing) return crossing;
  const index = puzzle.entries.indexOf(requested);
  for (let offset = 1; offset < puzzle.entries.length; offset++) {
    const candidate = puzzle.entries[(index + delta * offset + puzzle.entries.length) % puzzle.entries.length];
    if (candidate && !entrySolved(candidate, letters)) return candidate;
  }
  return requested;
}
export const miniSolved = (puzzle: MiniPuzzle, letters: string[]) => puzzle.cells.every((letter,i) => letter === null || letters[i] === letter);
export function startMini(date: string, puzzle: MiniPuzzle, now = Date.now()): MiniSave {
  return { date, puzzle, letters: Array<string>(puzzle.cells.length).fill(''), elapsed: 0, hints: 0, checks: 0, finished: false, updatedAt: now };
}
export function writeMiniLetter(save: MiniSave, cell: number, text: string, now = Date.now()): MiniSave {
  if (save.finished || !save.puzzle.cells[cell] || miniCellLocked(save, cell) || (text && miniLetters(text).length !== 1)) return save;
  const letters = [...save.letters]; letters[cell] = text;
  return { ...save, letters, finished: miniSolved(save.puzzle, letters), updatedAt: now };
}
export function hintMini(save: MiniSave, cell: number): MiniSave {
  const answer = save.puzzle.cells[cell];
  if (!answer || save.finished || save.letters[cell] === answer) return save;
  return { ...writeMiniLetter(save, cell, answer), hintedCells: [...new Set([...(save.hintedCells ?? []), cell])], hints: save.hints + 1 };
}
export const wrongMiniCells = (save: MiniSave) => save.puzzle.cells.flatMap((letter,i) => letter && save.letters[i] && save.letters[i] !== letter ? [i] : []);
export function miniStatistics(saves: Record<string, MiniSave>) {
  const games = Object.values(saves).filter(s => s.finished);
  const unassisted = games.filter(s => !s.hints && !s.checks);
  return { played: games.length, helped: games.length - unassisted.length, best: unassisted.length ? Math.min(...unassisted.map(s => s.elapsed)) : null };
}
export const miniTime = (seconds: number) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2,'0')}`;
/** Completed rounds win reconciliation; never combine letters from different puzzles. */
export function mergeMini(local: Record<string, MiniSave>, remote: unknown): Record<string, MiniSave> {
  const parsed = z.record(z.string(), z.unknown()).safeParse(remote);
  if (!parsed.success) return local;
  const next = { ...local };
  for (const [day,raw] of Object.entries(parsed.data)) {
    const decoded = miniSaveSchema.safeParse(raw);
    if (!decoded.success || decoded.data.date !== day) continue;
    const incoming = decoded.data, old = next[day];
    if (!old || (!old.finished && (incoming.finished || incoming.updatedAt > old.updatedAt))) next[day] = incoming;
  }
  return next;
}
