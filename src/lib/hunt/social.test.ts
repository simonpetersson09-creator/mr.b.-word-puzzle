import { beforeEach, describe, expect, it, vi } from 'vitest';
import { huntBoard } from './social';

const { rpc } = vi.hoisted(() => ({ rpc: vi.fn() }));
vi.mock('@/lib/ranking/identity', () => ({ rankingIdentity: async () => ({ id: 'test-device', token: 'test-capability' }) }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: { rpc } }));
beforeEach(() => { rpc.mockReset(); rpc.mockResolvedValue({ data: { month: '2026-12', leaders: [], self: null }, error: null }); });
describe('language-scoped Ordjakt ranking', () => {
  it('requests the Swedish world pool for Swedish games', async () => {
    await huntBoard('2026-12', '2026-12-10', 'world', 'sv');
    expect(rpc).toHaveBeenCalledWith('hunt_language_monthly_board', { p_device: 'test-device', p_token: 'test-capability', p_month: '2026-12', p_today: '2026-12-10', p_scope: 'world', p_language: 'sv' });
  });
  it('keeps the same language filter for accepted friends', async () => {
    await huntBoard('2026-12', '2026-12-10', 'friends', 'en');
    expect(rpc).toHaveBeenCalledWith('hunt_language_monthly_board', expect.objectContaining({ p_scope: 'friends', p_language: 'en' }));
  });
});