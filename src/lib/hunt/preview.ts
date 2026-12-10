/** Preview replays must never remove the app's one-per-day record. */
export function resetPreviewHunt(date: string, development: boolean, native: boolean): boolean {
  if (!development || native) return false;
  try {
    const key = 'mrb-word-puzzle:hunt-v1';
    const all = JSON.parse(localStorage.getItem(key) ?? '{}') as Record<string, unknown>;
    delete all[date];
    localStorage.setItem(key, JSON.stringify(all));
    return true;
  } catch {
    return false;
  }
}