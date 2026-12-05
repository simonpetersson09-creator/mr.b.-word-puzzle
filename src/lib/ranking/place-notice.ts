import { Capacitor } from '@capacitor/core';
import type { MonthlyBoard } from './monthly';

export interface PlaceBaseline { month: string; place: number }
/** Compares a fresh world board with the last seen place; only a worse place in the same month notifies. */
export function placeDrop(baseline: PlaceBaseline | null, board: MonthlyBoard): { next: PlaceBaseline | null; dropped: number | null } {
  const place = board.joined ? board.self?.place ?? null : null;
  if (place === null || !Number.isInteger(place) || place < 1) return { next: baseline, dropped: null };
  const next = { month: board.month, place };
  if (!baseline || baseline.month !== board.month) return { next, dropped: null };
  return { next, dropped: place > baseline.place ? place : null };
}

const KEY = 'mrb-word-puzzle:place-notice-v1';
function decode(raw: string | null | undefined): PlaceBaseline | null {
  try {
    const value = JSON.parse(raw ?? 'null') as PlaceBaseline | null;
    return value && /^\d{4}-\d{2}$/.test(value.month) && Number.isInteger(value.place) && value.place > 0 ? value : null;
  } catch { return null; }
}
export async function readPlaceBaseline(): Promise<PlaceBaseline | null> {
  try {
    if (Capacitor.isNativePlatform()) return decode((await (await import('@capacitor/preferences')).Preferences.get({ key: KEY })).value);
    return decode(localStorage.getItem(KEY));
  } catch { return null; }
}
export async function writePlaceBaseline(value: PlaceBaseline) {
  try {
    const raw = JSON.stringify(value);
    if (Capacitor.isNativePlatform()) await (await import('@capacitor/preferences')).Preferences.set({ key: KEY, value: raw });
    else localStorage.setItem(KEY, raw);
  } catch { /* Place notices must never block the game. */ }
}
