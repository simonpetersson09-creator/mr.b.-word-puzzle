import { Capacitor } from '@capacitor/core';
import { rankingIdentity } from './identity';
import { countryFromLocale } from './country';

// A phone is counted as a new device the moment the app opens, not only when the board is read.
export const OPEN_REGISTER_INTERVAL = 10 * 60 * 1000;
const APP_PLATFORMS = ['ios', 'android'];

export function isAppPlatform(platform: string) { return APP_PLATFORMS.includes(platform); }

export function shouldRegisterOpen(now: number, last: number, platform: string) {
  if (!isAppPlatform(platform)) return false;
  // 0 means this app session has never reached the service, so the first open always registers.
  if (last <= 0) return true;
  return now - last >= OPEN_REGISTER_INTERVAL;
}

async function deviceCountry() {
  if (Capacitor.isNativePlatform()) {
    try {
      const { Device } = await import('@capacitor/device');
      const code = countryFromLocale((await Device.getLanguageTag()).value);
      if (code) return code;
    } catch { /* A missing device locale must not stop registration. */ }
  }
  for (const tag of navigator.languages ?? [navigator.language]) {
    const code = countryFromLocale(tag);
    if (code) return code;
  }
  return 'ZZ';
}

let lastAttempt = 0;
let inFlight = false;

// Fire and forget: a failed or offline registration must never block play.
export async function registerAppOpen(): Promise<void> {
  const platform = Capacitor.getPlatform();
  if (!isAppPlatform(platform) || inFlight) return;
  const now = Date.now();
  if (!shouldRegisterOpen(now, lastAttempt, platform)) return;
  inFlight = true;
  lastAttempt = now;
  try {
    const identity = await rankingIdentity();
    const country = await deviceCountry();
    const { supabase } = await import('@/integrations/supabase/client');
    const { error } = await supabase.rpc('word_register_open', {
      p_device: identity.id,
      p_token: identity.token,
      p_platform: platform,
      p_country: country,
    });
    if (error) lastAttempt = 0;
  } catch {
    lastAttempt = 0;
  } finally {
    inFlight = false;
  }
}
