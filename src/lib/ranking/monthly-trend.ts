import { Capacitor } from '@capacitor/core';
import type { MonthlyScope } from './monthly';

const KEY = 'mrb-word-puzzle:monthly-place-history-v1';
type History = Record<string, Record<string, number>>;
let memory: History | null = null;
let writes = Promise.resolve();

function decode(raw: string | null): History {
  try {
    const value = JSON.parse(raw ?? '{}') as Record<string, Record<string, unknown>>;
    if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
    const history: History = {};
    for (const [key, days] of Object.entries(value)) {
      if (!days || typeof days !== 'object' || Array.isArray(days)) continue;
      history[key] = Object.fromEntries(Object.entries(days).filter((entry): entry is [string, number] => Number.isInteger(entry[1]) && (entry[1] as number) > 0));
    }
    return history;
  } catch { return {}; }
}
function readLocal() {
  if (!memory) {
    try { memory = decode(localStorage.getItem(KEY)); }
    catch { memory = {}; }
  }
  return memory;
}
export function previousCalendarDay(day: string) {
  const date = new Date(`${day}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() - 1);
  return date.toISOString().slice(0, 10);
}
export function placeDelta(history: History, scope: MonthlyScope, month: string, day: string, place: number): number | null {
  const previous = history[`${scope}:${month}`]?.[previousCalendarDay(day)];
  return previous ? previous - place : null;
}
export function readMonthlyPlaceChange(scope: MonthlyScope, month: string, day: string, place: number) {
  return placeDelta(readLocal(), scope, month, day, place);
}
async function restore() {
  if (Capacitor.isNativePlatform()) {
    try {
      const { Preferences } = await import('@capacitor/preferences');
      memory = {...decode((await Preferences.get({key: KEY})).value), ...readLocal()};
    } catch { /* A missing native history only hides the comparison arrow. */ }
  }
  return readLocal();
}
export async function recordMonthlyPlace(scope: MonthlyScope, month: string, day: string, place: number): Promise<number | null> {
  if (!Number.isInteger(place) || place < 1) return null;
  const history = await restore();
  const delta = placeDelta(history, scope, month, day, place);
  const key = `${scope}:${month}`;
  const days = {...history[key], [day]: place};
  const recent = Object.fromEntries(Object.entries(days).sort(([a], [b]) => a.localeCompare(b)).slice(-40));
  history[key] = recent;
  const keys = Object.keys(history);
  if (keys.length > 4) for (const old of keys.slice(0, keys.length - 4)) delete history[old];
  const value = JSON.stringify(history);
  try { localStorage.setItem(KEY, value); } catch { /* native mirror may succeed */ }
  if (Capacitor.isNativePlatform()) {
    writes = writes.catch(() => {}).then(async () => {
      const { Preferences } = await import('@capacitor/preferences');
      await Preferences.set({key: KEY, value});
    });
    await writes.catch(() => {});
  }
  return delta;
}
