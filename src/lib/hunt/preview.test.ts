import { beforeEach, describe, expect, it } from 'vitest';
import { resetPreviewHunt } from './preview';

const key = 'mrb-word-puzzle:hunt-v1';
describe('Ordjakt preview replays', () => {
  beforeEach(() => localStorage.clear());
  it('allows repeated previews while preserving previous days', () => {
    localStorage.setItem(key, JSON.stringify({ '2026-12-09': { finished: true }, '2026-12-10': { finished: true } }));
    expect(resetPreviewHunt('2026-12-10', true, false)).toBe(true);
    expect(JSON.parse(localStorage.getItem(key) ?? '{}')).toEqual({ '2026-12-09': { finished: true } });
    localStorage.setItem(key, JSON.stringify({ '2026-12-09': { finished: true }, '2026-12-10': { finished: true } }));
    expect(resetPreviewHunt('2026-12-10', true, false)).toBe(true);
    expect(JSON.parse(localStorage.getItem(key) ?? '{}')).not.toHaveProperty('2026-12-10');
  });
  it('preserves the daily limit on native devices', () => {
    localStorage.setItem(key, '{"2026-12-10":{"finished":true}}');
    expect(resetPreviewHunt('2026-12-10', true, true)).toBe(false);
    expect(localStorage.getItem(key)).toBe('{"2026-12-10":{"finished":true}}');
  });
  it('preserves the daily limit outside development', () => {
    localStorage.setItem(key, '{"2026-12-10":{"finished":true}}');
    expect(resetPreviewHunt('2026-12-10', false, false)).toBe(false);
    expect(localStorage.getItem(key)).toBe('{"2026-12-10":{"finished":true}}');
  });
});