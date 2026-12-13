import { beforeEach, describe, expect, it, vi } from 'vitest';
import { huntBoard, syncHuntResults } from './social';
import { saveHunt } from './engine';

const { rpc } = vi.hoisted(() => ({ rpc: vi.fn() }));
vi.mock('@/lib/ranking/identity', () => ({ rankingIdentity: async () => ({ id: 'test-device', token: 'test-capability' }) }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: { rpc } }));
vi.mock('@capacitor/core', () => ({ Capacitor: { isNativePlatform: () => true, getPlatform: () => 'ios' } }));
vi.mock('./engine', async importOriginal => {
  const original = await importOriginal<typeof import('./engine')>();
  return { ...original, loadHuntScheduleWords: vi.fn().mockResolvedValue(new Set(['SOL'])), dailyBoard: vi.fn().mockReturnValue({ solutions: Array.from({ length: 80 }, () => 'SOL'), bonus: null }) };
});
beforeEach(() => { localStorage.clear(); rpc.mockReset(); rpc.mockResolvedValue({ data: { month: '2026-12', leaders: [], self: null }, error: null }); });
describe('language-scoped Ordjakt ranking', () => {
  it('requests the Swedish world pool for Swedish games', async () => {
    await huntBoard('2026-12', '2026-12-10', 'world', 'sv');
    expect(rpc).toHaveBeenCalledWith('hunt_language_monthly_board', { p_device: 'test-device', p_token: 'test-capability', p_month: '2026-12', p_today: '2026-12-10', p_scope: 'world', p_language: 'sv' });
  });
  it('keeps the same language filter for accepted friends', async () => {
    await huntBoard('2026-12', '2026-12-10', 'friends', 'en');
    expect(rpc).toHaveBeenCalledWith('hunt_language_monthly_board', expect.objectContaining({ p_scope: 'friends', p_language: 'en' }));
  });
  it('uploads the filtered total of new rounds without changing settled legacy results', async () => {
    saveHunt({ date: '2026-12-13', language: 'sv', startedAt: 0, found: ['SOL'], finished: true, bonus: null, total: 29 });
    saveHunt({ date: '2026-12-12', language: 'sv', startedAt: 0, found: ['ABOUT'], finished: true, bonus: null });
    await syncHuntResults();
    expect(rpc).toHaveBeenCalledWith('hunt_submit', expect.objectContaining({ p_results: [
      { day: '2026-12-13', language: 'sv', score: 1, words: 1, total: 29 },
      { day: '2026-12-12', language: 'sv', score: 4, words: 1, total: 80 },
    ] }));
  });
});