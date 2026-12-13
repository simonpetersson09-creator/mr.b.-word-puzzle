import { Capacitor } from '@capacitor/core';
import { mergeMini, miniSaveSchema, type MiniSave } from './engine';
export const MINI_KEY = 'mrb-word-puzzle:mini-v1';
let saves: Record<string, MiniSave> = {};
let initialized: Promise<void> | null = null;
let writes = Promise.resolve();
let nativeReadable = false;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach(fn => fn());
export const loadMini = () => saves;
export const subscribeMini = (fn: () => void) => { listeners.add(fn); return () => { listeners.delete(fn); }; };
function readLocal() { try { return JSON.parse(localStorage.getItem(MINI_KEY) ?? '{}') as unknown; } catch { return {}; } }
export async function initializeMini() {
  if (initialized) return initialized;
  initialized = (async () => {
    saves = mergeMini(saves, readLocal());
    if (Capacitor.isNativePlatform()) {
      const { Preferences } = await import('@capacitor/preferences');
      const raw = (await Preferences.get({ key: MINI_KEY })).value;
      const decoded: unknown = raw ? JSON.parse(raw) : {};
      if (!decoded || typeof decoded !== 'object' || Array.isArray(decoded) || Object.entries(decoded).some(([day,value])=>{const item=miniSaveSchema.safeParse(value);return !item.success || item.data.date!==day;})) throw new Error('Unsupported native mini snapshot');
      saves = mergeMini(saves, decoded);
      nativeReadable = true;
    }
    notify();
  })().catch(error => { initialized = null; notify(); throw error; });
  return initialized;
}
export function mergeMiniSaves(raw: unknown) { saves = mergeMini(mergeMini(saves, readLocal()), raw); notify(); void persistMini().catch(() => {}); }
export function persistMini(): Promise<void> {
  const value = JSON.stringify(saves);
  const work = writes.catch(() => {}).then(async () => {
    let localError: unknown;
    try { localStorage.setItem(MINI_KEY,value); } catch (error) { localError = error; }
    if (Capacitor.isNativePlatform()) {
      if (!nativeReadable) throw new Error('Native mini recovery unavailable');
      const { Preferences } = await import('@capacitor/preferences');
      await Preferences.set({ key: MINI_KEY,value });
    } else if (localError) throw localError;
  });
  writes = work;
  return work;
}
export function saveMini(save: MiniSave) { saves = { ...saves,[save.date]: save }; notify(); return persistMini(); }
export const flushMini = () => writes;
