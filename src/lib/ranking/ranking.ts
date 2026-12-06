import { Capacitor } from '@capacitor/core';
import { countryFromLocale } from './country';
import { rankingIdentity } from './identity';
import { currentMonth, monthlyRounds } from './monthly';
import type { Save } from '../ord/engine';

export interface CountryRank { month: string; country: string; players: number; betterThan: number | null }
async function country() {
  if (Capacitor.isNativePlatform()) {
    try { const { Device } = await import('@capacitor/device'); const r = countryFromLocale((await Device.getLanguageTag()).value); if (r) return r; } catch { /* fall back */ }
  }
  for (const tag of navigator.languages ?? [navigator.language]) { const r = countryFromLocale(tag); if (r) return r; }
  return null;
}
// Sync through the existing participation rules; never join or re-enable a hidden player here.
export async function fetchCountryRank(save: Save, day: string): Promise<CountryRank | null> {
  try {
    if (!Capacitor.isNativePlatform()) return null;
    if (typeof navigator !== 'undefined' && !navigator.onLine) return null;
    const code = await country();
    const month = currentMonth(day);
    const rounds = monthlyRounds(save, day);
    if (!code || !rounds.some(round => round.day.startsWith(month))) return null;
    const { supabase } = await import('@/integrations/supabase/client');
    const identity=await rankingIdentity();
    const { data, error } = await supabase.rpc('country_monthly_rank', { p_device: identity.id, p_token: identity.token, p_month: month, p_country: code, p_platform: Capacitor.getPlatform(), p_rounds: rounds });
    if (error || !data) return null;
    const d = data as unknown as CountryRank;
    if (d.month !== month || !/^[A-Z]{2}$/.test(d.country) || !Number.isInteger(d.players) || d.players < 0 || (d.betterThan !== null && (!Number.isInteger(d.betterThan) || d.betterThan < 0 || d.betterThan > 100 || d.players === 0))) return null;
    return d;
  } catch { return null; }
}
