import { Capacitor } from '@capacitor/core';
import { rankingIdentity } from '@/lib/ranking/identity';
import type { Language } from '@/lib/i18n/languages';
import { miniSaveSchema, type MiniSave } from './engine';
import { initializeMini,loadMini } from './storage';
import { gameDate } from '@/lib/ord/engine';
import { previousMonth } from '@/lib/ranking/monthly';

export interface MiniEntry { name: string; country?: string | null; played: number; average: number; place: number; self: boolean }
export interface MiniBoardData { month: string; leaders: MiniEntry[]; self: MiniEntry | null }
/** Send only witnessed, completed, unassisted rounds; the server preserves the first result per date. */
export function miniRankingResults(saves: Record<string, MiniSave>, today=gameDate()) {
 return Object.values(saves).filter(s => s.date <= today && s.date.slice(0,7) >= previousMonth(today.slice(0,7)) && s.finished && s.hints === 0 && s.checks === 0 && miniSaveSchema.safeParse(s).success)
  .sort((a,b)=>a.date.localeCompare(b.date)).slice(-62)
  .map(s=>({day:s.date,language:s.puzzle.language,time_ms:Math.round(s.elapsed*1000),hints:0,checks:0,finished:true}));
}
export async function syncMiniResults() {
 if (!Capacitor.isNativePlatform()) return;
 await initializeMini();
 const results=miniRankingResults(loadMini()); if(!results.length)return;
 const identity=await rankingIdentity();
 const {supabase}=await import('@/integrations/supabase/client');
 const {error}=await supabase.rpc('mini_submit',{p_device:identity.id,p_token:identity.token,p_platform:Capacitor.getPlatform(),p_results:results});
 if(error)throw error;
}
export async function miniBoard(month:string,today:string,scope:'world'|'friends',language:Language):Promise<MiniBoardData> {
 const identity=await rankingIdentity();
 const {supabase}=await import('@/integrations/supabase/client');
 const {data,error}=await supabase.rpc('mini_monthly_board',{p_device:identity.id,p_token:identity.token,p_platform:Capacitor.getPlatform(),p_month:month,p_today:today,p_scope:scope,p_language:language});
 if(error)throw error;
 const board=data as unknown as MiniBoardData;
 if(!board||!Array.isArray(board.leaders))throw new Error('Invalid mini board');
 return board;
}
