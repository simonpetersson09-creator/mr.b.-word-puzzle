import { Capacitor } from '@capacitor/core';
import { z } from 'zod';
import { rankingIdentity } from '../ranking/identity';
import { withDeadline } from './ad-presentation';
import type { AdDiagnosticEvent, AdDiagnosticReason } from './ad-diagnostic-policy';

const KEY = 'mrb-word-puzzle:ad-diagnostics-v1';
const schema = z.object({
  roundId: z.string().regex(/^((hunt|mini):)?\d{4}-\d{2}-\d{2}(:[23]|:h\d{1,2})?$/),
  event: z.enum(['load_started','loaded','load_failed','show_requested','shown','show_failed','skipped','dismissed']),
  reason: z.enum(['none','not_eligible','consent_error','no_fill','network','timeout','internal','unknown','loading','not_ready','expired','wrong_round','consent_changed','unavailable']),
  platform: z.enum(['ios','android']), isTest: z.boolean(), occurredAt: z.string().datetime(),
});
export type AdDiagnostic = z.infer<typeof schema>;
interface Storage { read(): Promise<AdDiagnostic[]>; write(events: AdDiagnostic[]): Promise<void> }
const key = (event: AdDiagnostic) => `${event.roundId}|${event.event}`;

export function createAdDiagnosticLog(storage: Storage, send: (event: AdDiagnostic) => Promise<void>, clock = Date.now) {
  const pending = new Map<string, AdDiagnostic>(), seen = new Set<string>();
  let restored = false, serial = Promise.resolve();
  const retain = () => {
    for (const [id, event] of pending) if (clock() - Date.parse(event.occurredAt) >= 30 * 86400000) pending.delete(id);
    const values = [...pending.values()].slice(-1000);
    const ids = new Set(values.map(key));
    for (const id of pending.keys()) if (!ids.has(id)) pending.delete(id);
    return values;
  };
  const run = (work: () => Promise<void>) => {
    serial = serial.then(work).catch(() => { /* Retain on failures; gameplay never awaits this queue. */ });
    return serial;
  };
  const restore = async () => {
    if (restored) return;
    for (const raw of await storage.read()) {
      const parsed = schema.safeParse(raw);
      if (parsed.success && !pending.has(key(parsed.data))) pending.set(key(parsed.data), parsed.data);
    }
    restored = true;
  };
  return {
    record(raw: AdDiagnostic) {
      const parsed = schema.safeParse(raw);
      if (!parsed.success || seen.has(key(parsed.data))) return Promise.resolve();
      seen.add(key(parsed.data)); pending.set(key(parsed.data), parsed.data);
      return run(async () => { await restore(); await storage.write(retain()); });
    },
    flush() {
      return run(async () => {
        await restore(); await storage.write(retain());
        for (const event of retain()) {
          await send(event); pending.delete(key(event)); await storage.write(retain());
        }
      });
    },
  };
}
const decode = (value: string | null) => value ? z.array(schema).max(1000).parse(JSON.parse(value)) : [];
const log = createAdDiagnosticLog({
  async read() {
    const { Preferences } = await import('@capacitor/preferences');
    const native = decode((await Preferences.get({ key: KEY })).value);
    let local: AdDiagnostic[] = [];
    try { local = decode(localStorage.getItem(KEY)); } catch { /* Native copy still recovers. */ }
    return [...new Map([...local, ...native].map(event => [key(event), event])).values()];
  },
  async write(events) {
    const value = JSON.stringify(events);
    try { localStorage.setItem(KEY, value); } catch { /* Native mirror remains. */ }
    const { Preferences } = await import('@capacitor/preferences');
    await Preferences.set({ key: KEY, value });
  },
}, async event => {
  const identity = await rankingIdentity();
  const { supabase } = await import('@/integrations/supabase/client');
  const { data, error } = await withDeadline(Promise.resolve(supabase.rpc('word_record_ad_diagnostic', {
    p_device: identity.id, p_token: identity.token, p_round: event.roundId,
    p_event: event.event, p_reason: event.reason, p_platform: event.platform,
    p_test: event.isTest, p_occurred_at: event.occurredAt,
  })), 10000);
  if (error || data !== true) throw new Error('diagnostic_not_acknowledged');
});
let listening = false;
export function startAdDiagnostics() {
  if (typeof window === 'undefined' || !['ios','android'].includes(Capacitor.getPlatform())) return;
  if (!listening) {
    listening = true;
    window.addEventListener('online', () => { void log.flush(); });
    document.addEventListener('visibilitychange', () => { if (!document.hidden) void log.flush(); });
  }
  void log.flush();
}
export function recordAdDiagnostic(roundId: string, event: AdDiagnosticEvent, reason: AdDiagnosticReason, isTest: boolean) {
  const platform = Capacitor.getPlatform();
  if (platform !== 'ios' && platform !== 'android') return;
  if (typeof window !== 'undefined') {
    try {
      window.__lovableEvents?.track?.('project.ad_diagnostic', {
        game: roundId.startsWith('mini:') ? 'mini_crossword' : roundId.startsWith('hunt:') ? 'hunt' : 'word_puzzle',
        slot: /^(hunt|mini):/.test(roundId) ? 1 : Number(roundId.split(':')[1] ?? 1),
        phase: event, reason, platform, is_test: isTest,
      });
    } catch { /* Analytics must not interrupt native telemetry or gameplay. */ }
  }
  void log.record({ roundId, event, reason, platform, isTest, occurredAt: new Date().toISOString() }).then(() => log.flush());
}