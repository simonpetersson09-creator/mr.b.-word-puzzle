import { Capacitor } from '@capacitor/core';
import type { CountryRank } from './ranking';

const KEY = 'mrb-word-puzzle:country-monthly-rank-v2';
function decode(raw: string | null): CountryRank | null {
  if (!raw) return null;
  try {
    const value = JSON.parse(raw);
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(value.month) || !/^[A-Z]{2}$/.test(value.country) || !Number.isInteger(value.players) || value.players < 0 || (value.betterThan !== null && (!Number.isInteger(value.betterThan) || value.betterThan < 0 || value.betterThan > 100 || value.players === 0))) return null;
    return { month: value.month, country: value.country, betterThan: value.betterThan, players: value.players };
  } catch { return null; }
}
export function readCachedRank(): CountryRank | null {
  try { return decode(localStorage.getItem(KEY)); } catch { return null; }
}
export async function restoreCachedRank(): Promise<CountryRank | null> {
  const local = readCachedRank();
  if (local || !Capacitor.isNativePlatform()) return local;
  try {
    const { Preferences } = await import('@capacitor/preferences');
    const rank = decode((await Preferences.get({ key: KEY })).value);
    if (rank) { try { localStorage.setItem(KEY, JSON.stringify(rank)); } catch { /* native copy remains */ } }
    return rank;
  } catch { return null; }
}
export async function cacheRank(rank: CountryRank): Promise<void> {
  const value = JSON.stringify(rank);
  if (!decode(value)) return;
  try { localStorage.setItem(KEY, value); } catch { /* native mirror may succeed */ }
  if (Capacitor.isNativePlatform()) {
    try {
      const { Preferences } = await import('@capacitor/preferences');
      await Preferences.set({ key: KEY, value });
    } catch { /* retain last readable copy; ranking never blocks play */ }
  }
}