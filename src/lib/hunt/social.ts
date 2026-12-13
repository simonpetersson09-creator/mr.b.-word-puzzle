import { Capacitor } from '@capacitor/core';
import { rankingIdentity } from '@/lib/ranking/identity';
import { countsInStats, loadHunt, loadHuntScheduleWords, dailyBoard, type HuntSave } from './engine';
import { savedHuntScore } from './statistics';
import type { Language } from '@/lib/i18n/languages';

export interface HuntFriendResult { day: string; score: number; words: number; total: number }
export interface HuntEntry { name: string; country?: string | null; played: number; words: number; average: number; best: number; today: number | null; place: number; self: boolean }
export interface HuntBoardData { month: string; leaders: HuntEntry[]; self: HuntEntry | null }

const KEY = 'mrb-word-puzzle:hunt-v1';
/** Merges server hunt saves into the local ledger; a finished or longer local game always wins. */
export function mergeHuntSaves(remote: unknown) {
  if (!remote || typeof remote !== 'object') return;
  const local = loadHunt(); let changed = false;
  for (const [day, value] of Object.entries(remote as Record<string, HuntSave>)) {
    if (!value || typeof value !== 'object' || value.date !== day || !Array.isArray(value.found)) continue;
    const mine = local[day];
    if (!mine || (!mine.finished && (value.finished || value.found.length > mine.found.length))) { local[day] = value; changed = true; }
  }
  if (changed) try { localStorage.setItem(KEY, JSON.stringify(local)); } catch { /* storage full */ }
}

/** Uploads every finished hunt of the last two months; the server keeps the first result per day. */
export async function syncHuntResults() {
  if (!Capacitor.isNativePlatform()) return;
  const games = Object.values(loadHunt()).filter(countsInStats).slice(-62);
  if (!games.length) return;
  const results = [];
  for (const g of games) {
    const words = await loadHuntScheduleWords(g.language); if (!words) continue;
    const daily = dailyBoard(g.date, g.language, words);
    results.push({ day: g.date, language: g.language, score: await savedHuntScore(g), words: g.found.length, total: g.total ?? daily.solutions.length });
  }
  const identity = await rankingIdentity();
  const { supabase } = await import('@/integrations/supabase/client');
  const { error } = await supabase.rpc('hunt_submit', { p_device: identity.id, p_token: identity.token, p_platform: Capacitor.getPlatform(), p_results: results });
  if (error) throw error;
}

export async function huntBoard(month: string, today: string, scope: 'world' | 'friends', language: Language): Promise<HuntBoardData> {
  const identity = await rankingIdentity();
  const { supabase } = await import('@/integrations/supabase/client');
  const { data, error } = await supabase.rpc('hunt_language_monthly_board', { p_device: identity.id, p_token: identity.token, p_month: month, p_today: today, p_scope: scope, p_language: language });
  if (error) throw error;
  const board = data as unknown as HuntBoardData;
  if (!board || !Array.isArray(board.leaders)) throw new Error('Invalid hunt board');
  return board;
}
