import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
const lifecycle = vi.hoisted(() => ({ open: () => {}, background: () => {} }));
vi.mock('@/lib/native/opening', () => ({ installOpeningListener: (open: () => void, background: () => void) => { lifecycle.open = open; lifecycle.background = background; return () => {}; } }));
import { createActiveTime, startMiniActiveTime } from './active-time';

describe('Mini Crossword active time', () => {
  beforeEach(() => { vi.useFakeTimers(); });
  afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks(); document.body.innerHTML = ''; });
  it('counts active play, pauses without adding absence, then resumes from the saved time', () => {
    const sample = createActiveTime(0, true);
    expect(sample(2500, false)).toBe(2.5);
    expect(sample(3602500, false)).toBe(0);
    expect(sample(3603000, true)).toBe(0);
    expect(sample(3604000, true)).toBe(1);
  });
  it.each(['menu', 'statistics', 'popup', 'advertisement', 'another game'])('excludes time spent in %s', () => {
    let now = 0, enabled = true, elapsed = 12;
    vi.spyOn(performance, 'now').mockImplementation(() => now);
    const save = vi.fn();
    const clock = startMiniActiveTime(() => enabled, seconds => { elapsed += seconds; }, save);
    now = 1500; enabled = false; clock.refresh();
    expect(elapsed).toBe(13.5); expect(save).toHaveBeenCalled();
    now = 601500; clock.refresh(); expect(elapsed).toBe(13.5);
    enabled = true; clock.refresh(); now += 1000; clock.refresh();
    expect(elapsed).toBe(14.5); clock.stop();
  });
  it('pauses for actual dialogs and restarts without charging the dialog interval', () => {
    let now = 0, elapsed = 0;
    vi.spyOn(performance, 'now').mockImplementation(() => now);
    const clock = startMiniActiveTime(() => true, seconds => { elapsed += seconds; }, () => {});
    now = 1000; document.body.innerHTML = '<div role="dialog" data-state="open"></div>'; clock.refresh();
    now = 61000; clock.refresh(); expect(elapsed).toBe(1);
    document.body.innerHTML = ''; clock.refresh(); now += 1000; clock.refresh();
    expect(elapsed).toBe(2); clock.stop();
  });
  it('saves on native background and excludes locked-phone time until native foreground', () => {
    let now = 0, elapsed = 0;
    vi.spyOn(performance, 'now').mockImplementation(() => now);
    const save = vi.fn(); const clock = startMiniActiveTime(() => true, seconds => { elapsed += seconds; }, save);
    now = 750; lifecycle.background(); expect(elapsed).toBe(0.75); expect(save).toHaveBeenCalled();
    now = 3600750; clock.refresh(); lifecycle.open(); expect(elapsed).toBe(0.75);
    now += 250; clock.stop(); expect(elapsed).toBe(1);
  });
  it('excludes browser background time and preserves a partial second on exit', () => {
    let now = 0, hidden = false, elapsed = 0;
    vi.spyOn(performance, 'now').mockImplementation(() => now);
    vi.spyOn(document, 'hidden', 'get').mockImplementation(() => hidden);
    const clock = startMiniActiveTime(() => true, seconds => { elapsed += seconds; }, () => {});
    now = 400; hidden = true; document.dispatchEvent(new Event('visibilitychange'));
    now = 600400; clock.refresh(); hidden = false; document.dispatchEvent(new Event('visibilitychange'));
    now += 600; clock.stop(); expect(elapsed).toBe(1);
  });
});