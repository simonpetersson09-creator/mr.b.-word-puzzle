import { beforeEach, describe, expect, it, vi } from 'vitest';
const native = vi.hoisted(() => ({ enabled: true, values: new Map<string, string>(), rpc: vi.fn() }));
vi.mock('@capacitor/core', () => ({ Capacitor: { isNativePlatform: () => native.enabled, getPlatform: () => native.enabled ? 'ios' : 'web' } }));
vi.mock('@capacitor/preferences', () => ({ Preferences: {
  get: async ({ key }: { key: string }) => ({ value: native.values.get(key) ?? null }),
  set: async ({ key, value }: { key: string; value: string }) => { native.values.set(key, value); },
} }));
vi.mock('@/lib/ranking/identity', () => ({ rankingIdentity: async () => ({ id: '11111111-1111-4111-8111-111111111111', token: 'a'.repeat(64) }) }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: { rpc: native.rpc } }));
import { emptySave } from './engine';
import { mergeRound } from './storage';
import { formatRecoveryCode, getRecoveryCode, mergeCloudSave, normalizeRecoveryCode, readCloudBackup, restoreCloudSave, setRecoveryCode, syncCloudBackup, validRecoveryCode } from './cloud-backup';
const CODE = '00112233445566778899AABB';
const save = () => mergeRound(emptySave(), { date: '2026-12-09', answer: 'KANEL', guesses: ['KANEL'] });

describe('private cloud save backup', () => {
  beforeEach(async () => {
    native.enabled = true; native.values.clear(); native.rpc.mockReset(); localStorage.clear();
    native.rpc.mockResolvedValue({ data: { ok: true }, error: null });
    await setRecoveryCode(CODE);
  });
  it('accepts grouped codes without changing their value', () => {
    const grouped = '0011-2233-4455-6677-8899-aabb';
    expect(normalizeRecoveryCode(grouped)).toBe(CODE);
    expect(validRecoveryCode(grouped)).toBe(true);
    expect(formatRecoveryCode(grouped)).toBe('0011-2233-4455-6677-8899-AABB');
    expect(validRecoveryCode('0011-2233')).toBe(false);
  });
  it('uploads the complete save with the device capability and compact code', async () => {
    const current = save();
    await syncCloudBackup(current);
    expect(native.rpc).toHaveBeenCalledWith('game_backup', expect.objectContaining({ p_recovery: CODE, p_save: expect.objectContaining({ rounds: current.rounds, hunt: {} }), p_platform: 'ios' }));
  });
  it('serializes uploads so an older snapshot cannot finish after a newer one', async () => {
    let finishFirst!: (value: { data: { ok: boolean }; error: null }) => void;
    native.rpc.mockImplementationOnce(() => new Promise(resolve => { finishFirst = resolve; })).mockResolvedValueOnce({ data: { ok: true }, error: null });
    const first = save(); const second = save(); second.settings.playerName = 'Simon P';
    const one = syncCloudBackup(first); const two = syncCloudBackup(second);
    await vi.waitFor(() => expect(native.rpc).toHaveBeenCalledTimes(1));
    finishFirst({ data: { ok: true }, error: null });
    await one; await two;
    expect(native.rpc.mock.calls.map(call => call[1].p_save.settings.playerName)).toEqual([undefined, 'Simon P']);
  });
  it('restores and remembers the entered recovery code', async () => {
    const restored = save(); restored.settings.playerName = 'Simon P';
    native.rpc.mockResolvedValue({ data: { save: restored }, error: null });
    const result = await restoreCloudSave('0011-2233-4455-6677-8899-aabb');
    expect(result).toEqual(restored);
    expect(await getRecoveryCode()).toBe(CODE);
  });
  it('rejects an invalid server payload instead of erasing local statistics', async () => {
    native.rpc.mockResolvedValue({ data: { save: { version: 2, rounds: {} } }, error: null });
    await expect(restoreCloudSave(CODE)).rejects.toThrow('Invalid cloud save');
  });
  it('reads only the same device backup without requiring the recovery code', async () => {
    const restored = save();
    native.rpc.mockResolvedValue({ data: { save: restored }, error: null });
    await expect(readCloudBackup()).resolves.toEqual(restored);
    expect(native.rpc).toHaveBeenCalledWith('game_backup_read', {
      p_device: '11111111-1111-4111-8111-111111111111', p_token: 'a'.repeat(64), p_platform: 'ios',
    });
  });
  it('keeps completed cloud rounds while retaining new local rounds', () => {
    const remote = save();
    const local = mergeRound(emptySave(), { date: '2026-12-10', answer: 'BILEN', guesses: ['BILEN'] });
    local.rounds['2026-12-09'] = { date: '2026-12-09', answer: 'KANEL', guesses: ['TIGER'] };
    const merged = mergeCloudSave(local, remote);
    expect(merged.rounds['2026-12-09']?.guesses).toEqual(['KANEL']);
    expect(merged.rounds['2026-12-10']?.guesses).toEqual(['BILEN']);
  });
  it('never sends browser sessions to the app-only backup', async () => {
    native.enabled = false;
    await syncCloudBackup(save());
    await expect(readCloudBackup()).resolves.toBeNull();
    expect(native.rpc).not.toHaveBeenCalled();
  });
});
