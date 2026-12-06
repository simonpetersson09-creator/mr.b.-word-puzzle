import { beforeEach, describe, expect, it, vi } from 'vitest';
const mocks = vi.hoisted(() => ({rpc: vi.fn(), identity: vi.fn()}));
vi.mock('./ranking/identity', () => ({rankingIdentity: mocks.identity}));
vi.mock('@/integrations/supabase/client', () => ({supabase: {rpc: mocks.rpc}}));
import { normalizeFriendSearch, searchFriends, validFriendSearch } from './friend-search';
beforeEach(() => {mocks.rpc.mockReset(); mocks.identity.mockResolvedValue({id:'device', token:'test-capability'});});
describe('friend username search', () => {
  it('requires at least three characters', async () => {
    expect(validFriendSearch('Si')).toBe(false);
    expect(validFriendSearch('Sim')).toBe(true);
    expect(await searchFriends(' Si ')).toEqual([]);
    expect(mocks.rpc).not.toHaveBeenCalled();
  });
  it('bounds names to 24 characters and rejects control characters', () => {
    expect(validFriendSearch('a'.repeat(24))).toBe(true);
    expect(validFriendSearch('a'.repeat(25))).toBe(false);
    expect(validFriendSearch('Si\u0000mon')).toBe(false);
  });
  it('normalizes whitespace and composed Unicode without changing case', () => {
    expect(normalizeFriendSearch('  A\u030Ake   Berg  ')).toBe('Åke Berg');
  });
  it('sends the device capability and returns only names and invitation codes', async () => {
    mocks.rpc.mockResolvedValue({data:[{name:'Simon',code:'ABC123',device_id:'private',token_hash:'private'}],error:null});
    expect(await searchFriends(' Simon ')).toEqual([{name:'Simon',code:'ABC123'}]);
    expect(mocks.rpc).toHaveBeenCalledWith('friends_search',{p_device:'device',p_token:'test-capability',p_query:'Simon'});
  });
  it('does not report failed searches as no matches', async () => {
    mocks.rpc.mockResolvedValue({data:null,error:new Error('offline')});
    await expect(searchFriends('Simon')).rejects.toThrow('offline');
  });
});