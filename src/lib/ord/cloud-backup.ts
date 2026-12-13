import { Capacitor } from '@capacitor/core';
import { rankingIdentity } from '@/lib/ranking/identity';
import { decodeSave } from './storage';
import { isFinished, type Save } from './engine';
import type { Json } from '@/integrations/supabase/types';
import { initializeMini,loadMini,mergeMiniSaves } from '@/lib/mini/storage';
import { loadHunt } from '@/lib/hunt/engine';
import { mergeHuntSaves } from '@/lib/hunt/social';

const RECOVERY_CODE_KEY = 'mrb-word-puzzle:recovery-code-v1';
let cachedCode: Promise<string> | undefined;
let backupWrites: Promise<void> = Promise.resolve();

export function normalizeRecoveryCode(value: string) {
  return value.replace(/[^0-9a-f]/gi, '').toUpperCase();
}
export function validRecoveryCode(value: string) {
  return /^[0-9A-F]{24}$/.test(normalizeRecoveryCode(value));
}
export function formatRecoveryCode(value: string) {
  return normalizeRecoveryCode(value).match(/.{1,4}/g)?.join('-') ?? '';
}
function newRecoveryCode() {
  return Array.from(crypto.getRandomValues(new Uint8Array(12)), byte => byte.toString(16).padStart(2, '0')).join('').toUpperCase();
}
async function writeRecoveryCode(code: string) {
  if (Capacitor.isNativePlatform()) {
    const { Preferences } = await import('@capacitor/preferences');
    await Preferences.set({ key: RECOVERY_CODE_KEY, value: code });
  } else localStorage.setItem(RECOVERY_CODE_KEY, code);
}
export async function setRecoveryCode(value: string) {
  const code = normalizeRecoveryCode(value);
  if (!validRecoveryCode(code)) throw new Error('Invalid recovery code');
  await writeRecoveryCode(code);
  cachedCode = Promise.resolve(code);
  return code;
}
export function getRecoveryCode(): Promise<string> {
  if (cachedCode) return cachedCode;
  cachedCode = (async () => {
    const raw = Capacitor.isNativePlatform()
      ? (await (await import('@capacitor/preferences')).Preferences.get({ key: RECOVERY_CODE_KEY })).value
      : localStorage.getItem(RECOVERY_CODE_KEY);
    if (raw && validRecoveryCode(raw)) return normalizeRecoveryCode(raw);
    const code = newRecoveryCode();
    await writeRecoveryCode(code);
    return code;
  })().catch(error => { cachedCode = undefined; throw error; });
  return cachedCode;
}
async function uploadCloudBackup(save: Save) {
  await initializeMini();
  const identity = await rankingIdentity();
  const code = await getRecoveryCode();
  const { supabase } = await import('@/integrations/supabase/client');
  const { error } = await supabase.rpc('game_backup', {
    p_device: identity.id,
    p_token: identity.token,
    p_recovery: code,
    p_save: { ...save, hunt: loadHunt(), mini: loadMini() } as unknown as Json,
    p_platform: Capacitor.getPlatform(),
  });
  if (error) throw error;
}
export function syncCloudBackup(save: Save): Promise<void> {
  if (!Capacitor.isNativePlatform()) return Promise.resolve();
  const snapshot = JSON.parse(JSON.stringify(save)) as Save;
  const result = backupWrites.then(() => uploadCloudBackup(snapshot));
  backupWrites = result.catch(() => {});
  return result;
}
export async function readCloudBackup(): Promise<Save | null> {
  if (!Capacitor.isNativePlatform()) return null;
  const identity = await rankingIdentity();
  const { supabase } = await import('@/integrations/supabase/client');
  const { data, error } = await supabase.rpc('game_backup_read', {
    p_device: identity.id,
    p_token: identity.token,
    p_platform: Capacitor.getPlatform(),
  });
  if (error) throw error;
  const payload = data && typeof data === 'object' && 'save' in data ? data['save'] : null;
  if (payload && typeof payload === 'object' && 'hunt' in payload) mergeHuntSaves(payload['hunt']);
  if (payload && typeof payload === 'object' && 'mini' in payload) { await initializeMini(); mergeMiniSaves(payload['mini']); }
  if (payload === null) return null;
  const restored = decodeSave(JSON.stringify(payload));
  if (!restored) throw new Error('Invalid cloud save');
  return restored;
}
export function mergeCloudSave(local: Save, remote: Save): Save {
  const rounds = { ...remote.rounds };
  for (const [key, localRound] of Object.entries(local.rounds)) {
    const remoteRound = rounds[key];
    if (!remoteRound || isFinished(localRound) || (!isFinished(remoteRound) && localRound.guesses.length >= remoteRound.guesses.length)) rounds[key] = localRound;
  }
  return { ...remote, ...local, settings: { ...remote.settings, ...local.settings }, rounds };
}
export async function restoreCloudSave(value: string): Promise<Save> {
  if (!Capacitor.isNativePlatform()) throw new Error('Cloud restore requires the app');
  const code = normalizeRecoveryCode(value);
  if (!validRecoveryCode(code)) throw new Error('Invalid recovery code');
  const identity = await rankingIdentity();
  const { supabase } = await import('@/integrations/supabase/client');
  const { data, error } = await supabase.rpc('game_restore', {
    p_device: identity.id,
    p_token: identity.token,
    p_recovery: code,
    p_platform: Capacitor.getPlatform(),
  });
  if (error) throw error;
  const payload = data && typeof data === 'object' && 'save' in data ? data['save'] : null;
  if (payload && typeof payload === 'object' && 'hunt' in payload) mergeHuntSaves(payload['hunt']);
  if (payload && typeof payload === 'object' && 'mini' in payload) { await initializeMini(); mergeMiniSaves(payload['mini']); }
  const restored = decodeSave(JSON.stringify(payload));
  if (!restored) throw new Error('Invalid cloud save');
  await setRecoveryCode(code);
  return restored;
}
