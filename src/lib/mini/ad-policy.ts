import { entrySolved, type MiniSave } from './engine';

/** Prefer completion inventory near the end; earlier inventory serves hints. */
export function miniPreloadRound(save: MiniSave): string | null {
  if (save.finished) return null;
  const remaining = save.puzzle.entries.filter(entry => !entrySolved(entry, save.letters)).length;
  return remaining > 0 && remaining <= 2
    ? `mini:${save.date}`
    : `mini:${save.date}:h${save.hints + 1}`;
}