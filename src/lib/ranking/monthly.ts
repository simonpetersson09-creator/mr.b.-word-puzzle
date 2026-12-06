import { Capacitor } from '@capacitor/core';
import { rankingIdentity } from './identity';
import { countryFromLocale } from './country';
import { wordScore } from '../ord/handicap';
import { roundKey, type Save } from '../ord/engine';
import { cacheMonthlyBoard, restoreMonthlyCache } from './monthly-cache';

// One completed word qualifies; there is no longer a 30-word threshold.
export const MONTHLY_MINIMUM = 1;
export type MonthlyScope = 'world' | 'friends';
export interface MonthlyEntry { name:string;country?:string;played:number;today?:number;average:number;place:number|null;self?:boolean }
export interface MonthlyBoard { month:string;country:string;joined:boolean;name:string;leaders:MonthlyEntry[];self:MonthlyEntry|null }
// The caller-specific flag is authoritative; names and shared positions are not identities.
export function isOwnMonthlyEntry(entry: MonthlyEntry) { return entry.self === true; }
export class PlayerNameTakenError extends Error {
  constructor() { super('player name already taken'); this.name='PlayerNameTakenError'; }
}
export function isPlayerNameTakenError(error:unknown) {
  if(error instanceof PlayerNameTakenError)return true;
  if(!error||typeof error!=='object')return false;
  const code='code' in error?error.code:undefined;
  const message='message' in error?error.message:undefined;
  return code==='23505'||(typeof message==='string'&&/player name already taken|monthly_players_unique_enabled_name/i.test(message));
}
export function previousMonth(month:string) { const date=new Date(`${month}-01T12:00:00Z`);date.setUTCMonth(date.getUTCMonth()-1);return date.toISOString().slice(0,7); }
export function currentMonth(day:string) { return day.slice(0,7); }
export function canViewPreviousMonth(month:string,current:string) { return month===current; }
export function monthlyRounds(save:Save,day:string) {
  const earliest=previousMonth(day.slice(0,7));
  return Object.entries(save.rounds).flatMap(([key,round])=>{
    const slot=round.slot??0;const score=wordScore(round);
    return score===null||slot<0||slot>2||key!==roundKey(round.date,slot)||round.date>day||round.date.slice(0,7)<earliest?[]:[{day:round.date,slot,score}];
  });
}
export async function monthlyBoard(month:string,save:Save,day:string,action:'list'|'sync'|'join'|'leave'='sync',name='',scope:MonthlyScope='world'):Promise<MonthlyBoard> {
  await restoreMonthlyCache(month,scope);
  if(scope==='friends') {
    // Sync the caller through the existing world path before reading the private friend aggregate.
    if(action!=='list') await monthlyBoard(month,save,day,action,name,'world');
    const identity=await rankingIdentity();const {supabase}=await import('@/integrations/supabase/client');
    const {data,error}=await supabase.rpc('friends_monthly_board',{p_device:identity.id,p_token:identity.token,p_month:month,p_today:day});
    if(error)throw error;
    const board=data as unknown as MonthlyBoard;
    if(!board||!Array.isArray(board.leaders)||board.month!==month)throw new Error('Invalid friend board');
    await cacheMonthlyBoard(board,scope);
    return board;
  }
  let country:string|null=null;
  if(Capacitor.isNativePlatform()) {
    try {const {Device}=await import('@capacitor/device');country=countryFromLocale((await Device.getLanguageTag()).value);}
    catch { /* A missing device locale must not block the global board or result sync. */ }
  }
  if(!country) for(const tag of navigator.languages??[navigator.language]) {country=countryFromLocale(tag);if(country)break;}
  if(!country) country='ZZ';
  const identity=await rankingIdentity();const {supabase}=await import('@/integrations/supabase/client');
  const {data,error}=await supabase.rpc('global_monthly_board',{p_device:identity.id,p_token:identity.token,p_month:month,p_country:country,p_action:action,p_name:name,p_platform:Capacitor.getPlatform(),p_rounds:monthlyRounds(save,day),p_today:day});
  if(error){if(isPlayerNameTakenError(error))throw new PlayerNameTakenError();throw error;}
  const board=data as unknown as MonthlyBoard;
  if(!board||!Array.isArray(board.leaders)||board.month!==month)throw new Error('Invalid board');
  await cacheMonthlyBoard(board,scope);
  return board;
}
