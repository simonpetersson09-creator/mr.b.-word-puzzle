import { rankingIdentity } from './ranking/identity';
import { validFriendCode } from './friends';

export interface FriendSearchMatch { name: string; code: string }
export const normalizeFriendSearch = (value: string) => value.normalize('NFC').trim().replace(/\s+/g, ' ');
export function validFriendSearch(value: string) {
  const query = normalizeFriendSearch(value);
  return Array.from(query).length >= 3 && Array.from(query).length <= 24 && !/[\x00-\x1f\x7f]/.test(query);
}
export async function searchFriends(value: string): Promise<FriendSearchMatch[]> {
  const query = normalizeFriendSearch(value);
  if (!validFriendSearch(query)) return [];
  const identity = await rankingIdentity();
  const { supabase } = await import('@/integrations/supabase/client');
  const { data, error } = await supabase.rpc('friends_search', {p_device: identity.id, p_token: identity.token, p_query: query});
  if (error) throw error;
  if (!Array.isArray(data)) throw new Error('Invalid friend search');
  return data.flatMap(item => {
    if (!item || typeof item !== 'object' || Array.isArray(item)) return [];
    const name = item['name'], code = item['code'];
    return typeof name === 'string' && typeof code === 'string' && validFriendCode(code) ? [{name, code}] : [];
  }).slice(0, 10);
}