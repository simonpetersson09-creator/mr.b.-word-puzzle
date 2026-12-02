import { Capacitor } from '@capacitor/core';
import type { MonthlyBoard, MonthlyScope } from './monthly';

const KEY = 'mrb-word-puzzle:monthly-boards-v2';
const LEGACY_KEY = 'mrb-word-puzzle:monthly-board-v1';
export const MONTHLY_BOARD_EVENT = 'mrb-word-puzzle:monthly-board';
type Boards = Record<string, MonthlyBoard>;
let memory: Boards | null = null;

function validBoard(value: unknown): value is MonthlyBoard {
  const board = value as MonthlyBoard | null;
  return !!board && /^\d{4}-\d{2}$/.test(board.month) && Array.isArray(board.leaders) && typeof board.joined === 'boolean';
}
function decode(raw: string | null): Boards {
  try {
    const value = JSON.parse(raw ?? 'null') as unknown;
    if (validBoard(value)) return {[`world:${value.month}`]: value};
    if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
    return Object.fromEntries(Object.entries(value).filter((entry): entry is [string, MonthlyBoard] => validBoard(entry[1])));
  } catch { return {}; }
}
function readLocal() {
  if (!memory) {
    try { memory = decode(localStorage.getItem(KEY)); }
    catch { memory = {}; }
  }
  return memory;
}
function cacheKey(month: string, scope: MonthlyScope) { return `${scope}:${month}`; }
export function readMonthlyCache(month: string, scope: MonthlyScope = 'world'): MonthlyBoard | null {
  return readLocal()[cacheKey(month, scope)] ?? null;
}
export async function restoreMonthlyCache(month: string, scope: MonthlyScope = 'world'): Promise<MonthlyBoard | null> {
  const cached = readMonthlyCache(month, scope);
  if (cached || !Capacitor.isNativePlatform()) return cached;
  try {
    const { Preferences } = await import('@capacitor/preferences');
    const restored = decode((await Preferences.get({key: KEY})).value);
    memory = {...readLocal(), ...restored};
    if (!readMonthlyCache(month, scope) && scope === 'world') {
      const legacy = decode((await Preferences.get({key: LEGACY_KEY})).value);
      memory = {...readLocal(), ...legacy};
    }
    return readMonthlyCache(month, scope);
  } catch { return null; }
}
let writes = Promise.resolve();
export async function cacheMonthlyBoard(board: MonthlyBoard, scope: MonthlyScope = 'world') {
  const boards = readLocal();
  boards[cacheKey(board.month, scope)] = board;
  const entries = Object.entries(boards);
  if (entries.length > 8) for (const [key] of entries.slice(0, entries.length - 8)) delete boards[key];
  const value = JSON.stringify(boards);
  try { localStorage.setItem(KEY, value); } catch { /* native mirror may succeed */ }
  if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent(MONTHLY_BOARD_EVENT, {detail: {board, scope}}));
  if (Capacitor.isNativePlatform()) {
    writes = writes.catch(() => {}).then(async () => {
      const { Preferences } = await import('@capacitor/preferences');
      await Preferences.set({key: KEY, value});
    });
    await writes.catch(() => {});
  }
}
