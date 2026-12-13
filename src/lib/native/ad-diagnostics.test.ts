import { describe, expect, it, vi } from 'vitest';
import { createAdDiagnosticLog, type AdDiagnostic } from './ad-diagnostics';
import { createDailyAds, AD_TTL } from './interstitial';
import { adFailureReason } from './ad-diagnostic-policy';

const round = '2026-12-11';
const event: AdDiagnostic = { roundId: round, event: 'skipped', reason: 'no_fill', platform: 'ios', isTest: false, occurredAt: '2026-12-11T08:30:00.000Z' };
const clock = () => Date.parse('2026-12-11T09:00:00Z');
describe('ad diagnostic recovery', () => {
  it('recovers offline failures after restart and acknowledges each event once', async () => {
    let saved: AdDiagnostic[] = [];
    const storage = { read: async () => saved, write: async (items: AdDiagnostic[]) => { saved = items; } };
    const offline = createAdDiagnosticLog(storage, async () => { throw new Error('offline'); }, clock);
    await offline.record(event); await offline.flush(); expect(saved).toEqual([event]);
    const send = vi.fn(async () => {});
    const recovered = createAdDiagnosticLog(storage, send, clock);
    await recovered.flush(); await recovered.flush(); expect(send).toHaveBeenCalledExactlyOnceWith(event); expect(saved).toEqual([]);
  });
  it('keeps separate phases and games while deduplicating repeated callbacks', async () => {
    const send = vi.fn(async () => {}), log = createAdDiagnosticLog({ read: async () => [], write: async () => {} }, send, clock);
    await log.record(event); await log.record(event);
    await log.record({ ...event, event: 'load_failed' });
    await log.record({ ...event, roundId: `hunt:${round}` });
    await log.flush(); expect(send).toHaveBeenCalledTimes(3);
  });
  it('logs Mini Crossword separately from both existing games', async () => { const send=vi.fn(async()=>{});const log=createAdDiagnosticLog({read:async()=>[],write:async()=>{}},send,clock);await log.record({...event,roundId:`mini:${round}`});await log.flush();expect(send).toHaveBeenCalledExactlyOnceWith({...event,roundId:`mini:${round}`}); });
  it('rejects web events', async () => {
    const send = vi.fn(async () => {}), log = createAdDiagnosticLog({ read: async () => [], write: async () => {} }, send, clock);
    await log.record({ ...event, platform: 'web' } as unknown as AdDiagnostic);
    await log.flush(); expect(send).not.toHaveBeenCalled();
  });
  it('does not overwrite recovery copies after a failed native read', async () => {
    const write = vi.fn(async () => {}), send = vi.fn(async () => {});
    const log = createAdDiagnosticLog({ read: async () => { throw new Error('native'); }, write }, send, clock);
    await log.record(event); await log.flush(); expect(write).not.toHaveBeenCalled(); expect(send).not.toHaveBeenCalled();
  });
});
describe('classified native ad outcomes', () => {
  it.each([['ios',1,'no_fill'],['android',3,'no_fill'],['ios',2,'network'],['android',2,'network'],['ios',5,'timeout'],['android',0,'internal'],['ios',11,'internal']] as const)('classifies %s load code %i as %s', (platform, code, reason) => {
    expect(adFailureReason({ code: String(code) }, platform)).toBe(reason);
  });
  it('keeps an unclassified SDK failure unknown rather than claiming no fill', () => {
    expect(adFailureReason({ code: 99, message: 'undocumented' }, 'ios')).toBe('unknown');
    expect(adFailureReason({ message: 'No ad prepared' })).toBe('not_ready');
  });
  it('records no-fill at loading and result exit without blocking play', async () => {
    const report = vi.fn(), show = vi.fn();
    const ads = createDailyAds({ consent: async () => true, prepare: async () => { throw new Error('no fill'); }, show }, clock, report);
    await ads.initialize(); ads.preload(round,1); await ads.settled(); await ads.afterResult(round,true);
    expect(report).toHaveBeenCalledWith(round,'load_failed','no_fill');
    expect(report).toHaveBeenCalledWith(round,'skipped','no_fill'); expect(show).not.toHaveBeenCalled();
  });
  it('distinguishes unfinished loading from an unrequested ad', async () => {
    let resolve = () => {};
    const report = vi.fn(), ads = createDailyAds({ consent: async () => true, prepare: () => new Promise<void>(done => { resolve = done; }), show: async () => {} }, clock, report);
    await ads.initialize(); ads.preload(round,1); await Promise.resolve(); await ads.afterResult(round,true);
    expect(report).toHaveBeenCalledWith(round,'skipped','loading');
    resolve(); await ads.settled(); await ads.afterResult(`${round}:2`,true);
    expect(report).toHaveBeenCalledWith(`${round}:2`,'skipped','not_ready');
  });
  it('records ineligible consent without treating it as a denial', async () => {
    const report = vi.fn(), ads = createDailyAds({ consent: async () => false, prepare: async () => {}, show: async () => {} }, clock, report);
    await ads.initialize(); await ads.afterResult(round,true);
    expect(report).toHaveBeenCalledExactlyOnceWith(round,'skipped','not_eligible');
  });
  it('records expired inventory and ignores duplicate exits', async () => {
    let now = clock(); const report = vi.fn();
    const ads = createDailyAds({ consent: async () => true, prepare: async () => {}, show: async () => {} }, () => now, report);
    await ads.initialize(); ads.preload(round,1); await ads.settled(); now += AD_TTL;
    await ads.afterResult(round,true); await ads.afterResult(round,true);
    expect(report.mock.calls.filter(call => call[1] === 'skipped')).toEqual([[round,'skipped','expired']]);
  });
  it('does not let a broken telemetry callback stop presentation', async () => {
    const show = vi.fn(async () => {});
    const ads = createDailyAds({ consent: async () => true, prepare: async () => {}, show }, clock, () => { throw new Error('telemetry'); });
    await ads.initialize(); ads.preload(round,1); await ads.settled(); await ads.afterResult(round,true); expect(show).toHaveBeenCalledTimes(1);
  });
});