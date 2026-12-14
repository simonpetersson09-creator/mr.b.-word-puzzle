import { Capacitor } from '@capacitor/core';
import { rankingIdentity } from './ranking/identity';
import { deliverResult } from './native/result-share';
import { handicap, wordScore } from './ord/handicap';
import { DAILY_WORDS, hasWon, isFinished, roundKey, type Save } from './ord/engine';
import {appLanguage} from './i18n';
import {playerDisplayName} from './i18n/player-copy';
import { publishFriends } from './friend-notifications';

export interface FriendResult { won: boolean; attempts: number; score: number; word?: string }
export interface Friend { id: string; name: string; status: 'pending' | 'accepted' | 'blocked'; incoming: boolean; hcp: number | null; day: string | null; completed: number | null; results?: (FriendResult | null)[] | null; hunt?: { day: string; score: number; words: number; total: number } | null; mini?: { day: string; time_ms: number; helped: boolean } | null }
export interface FriendsState { name: string; code: string; people: Friend[] }
export type FriendAction = 'list' | 'name' | 'invite' | 'accept' | 'remove' | 'block' | 'unblock' | 'sync';
const CACHE = 'mrb-word-puzzle:friends-v1';
export function validFriendName(name: string) { return name.trim().length >= 1 && name.trim().length <= 24 && !/[\x00-\x1f\x7f]/.test(name); }
export function normalizeFriendCode(code: string) { return code.replace(/\s/g, '').toUpperCase(); }
export function validFriendCode(code: string) { return /^(?:[A-F0-9]{6}|[A-F0-9]{12})$/.test(normalizeFriendCode(code)); }
export function canSendFriendInvitation(code: string, busy = false) { return !busy && validFriendCode(code); }
export function friendSummary(save: Save, day: string) {
  const results = Array.from({length: DAILY_WORDS}, (_, slot) => {
    const round = save.rounds[roundKey(day, slot)];
    if (!round || round.date !== day || !isFinished(round)) return null;
    const won = hasWon(round);
    return {won, attempts: won ? round.guesses.indexOf(round.answer) + 1 : 6, score: wordScore(round) ?? 3, word: round.answer.toLocaleUpperCase().slice(0, 24)};
  });
  return { hcp: handicap(save.rounds, day).value, day, completed: results.filter(Boolean).length, results };
}
export function friendToday(person: Friend, day: string) {
  const current = person.day === day;
  const completed = current ? Math.min(DAILY_WORDS, Math.max(0, person.completed ?? 0)) : 0;
  const results = Array.from({length: DAILY_WORDS}, (_, slot) => current ? person.results?.[slot] ?? null : null);
  return {current, completed, complete: completed === DAILY_WORDS, results};
}
function decode(raw: string | null): FriendsState | null {
  try {
    const value = JSON.parse(raw ?? 'null');
    return value && typeof value.name === 'string' && validFriendCode(value.code) && Array.isArray(value.people) ? value : null;
  } catch { return null; }
}
export async function cachedFriends() {
  try {
    if (Capacitor.isNativePlatform()) { const { Preferences } = await import('@capacitor/preferences'); return decode((await Preferences.get({key:CACHE})).value); }
    return decode(localStorage.getItem(CACHE));
  } catch { return null; }
}
export async function friendsAction(action: FriendAction, data: { name?: string; code?: string; target?: string | undefined; save?: Save; day?: string } = {}): Promise<FriendsState> {
  const identity = await rankingIdentity();
  const { supabase } = await import('@/integrations/supabase/client');
  const summary = data.save && data.day ? friendSummary(data.save, data.day) : null;
  // Register/update the same settings name before invitations or result sync.
  if (data.save && action !== 'name') {
    const {error:nameError}=await supabase.rpc('friends_set_search_name',{p_device:identity.id,p_token:identity.token,p_name:playerDisplayName(data.save.settings,appLanguage()),p_custom:!!data.save.settings.playerName?.trim()});
    if(nameError)throw nameError;
  }
  const {data:result,error} = action === 'name'
    ? await supabase.rpc('friends_set_search_name',{p_device:identity.id,p_token:identity.token,p_name:data.name ?? '',p_custom:true})
    : await supabase.rpc('friends_daily_action', {p_device:identity.id,p_token:identity.token,p_action:action,p_name:data.name ?? '',p_code:normalizeFriendCode(data.code ?? ''),...(data.target ? {p_target:data.target} : {}),...(summary ? {p_day:summary.day,p_completed:summary.completed,p_results:summary.results,...(summary.hcp !== null ? {p_hcp:summary.hcp} : {})} : {})});
  if (error) throw error;
  const state = decode(JSON.stringify(result));
  if (!state) throw new Error('Invalid friends response');
  try {
    if (Capacitor.isNativePlatform()) { const {Preferences} = await import('@capacitor/preferences'); await Preferences.set({key:CACHE,value:JSON.stringify(state)}); }
    else localStorage.setItem(CACHE,JSON.stringify(state));
  } catch { /* A cache failure must not hide a successful invitation. */ }
  publishFriends(state);
  return state;
}
export async function shareFriendCode(text: string) {
  if (Capacitor.isNativePlatform()) {
    const {Share} = await import('@capacitor/share'); const {Clipboard} = await import('@capacitor/clipboard');
    return deliverResult(text,{share:async text => {await Share.share({title:'Mr.B. Word Puzzle',text});},copy:async text => {await Clipboard.write({string:text});}});
  }
  return deliverResult(text,{share:typeof navigator.share==='function' ? async text => {await navigator.share({title:'Mr.B. Word Puzzle',text});} : undefined,copy:text=>navigator.clipboard.writeText(text)});
}
export async function copyFriendCode(code: string) {
  try {
    const text = normalizeFriendCode(code);
    if (Capacitor.isNativePlatform()) {
      const { Clipboard } = await import('@capacitor/clipboard');
      return deliverResult(text, {copy: async value => {await Clipboard.write({string:value});}});
    }
    return deliverResult(text, {copy: value => navigator.clipboard.writeText(value)});
  } catch { return 'failed' as const; }
}
/** A friend's finished word is shown only after the viewer has finished the same daily slot, so it never spoils an unplayed word. */
export function visibleFriendWord(result: FriendResult | null, save: Save, day: string, slot: number) {
  const own = save.rounds[roundKey(day, slot)];
  return result?.word && own && own.date === day && isFinished(own) ? result.word : null;
}
