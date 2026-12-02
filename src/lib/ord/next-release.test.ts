import { describe, expect, it } from 'vitest';
import { gameDate } from './engine';
import { nextWordRelease, releaseCountdown } from './next-release';

describe('Next local 03:00 word release', () => {
  it.each([
    ['Europe/Stockholm', '2026-12-02T21:10:00Z', '2026-12-03T02:00:00Z'],
    ['America/New_York', '2026-12-02T21:10:00Z', '2026-12-03T08:00:00Z'],
    ['Asia/Tokyo', '2026-12-02T21:10:00Z', '2026-12-03T18:00:00Z'],
    ['Asia/Kolkata', '2026-12-02T21:10:00Z', '2026-12-02T21:30:00Z'],
    ['Asia/Kathmandu', '2026-12-02T21:10:00Z', '2026-12-02T21:15:00Z'],
    ['Pacific/Chatham', '2026-12-02T21:10:00Z', '2026-12-03T13:15:00Z'],
    ['Pacific/Kiritimati', '2026-12-02T21:10:00Z', '2026-12-03T13:00:00Z'],
    ['Pacific/Pago_Pago', '2026-12-02T21:10:00Z', '2026-12-03T14:00:00Z'],
    ['Europe/Stockholm', '2026-03-28T02:00:00Z', '2026-03-29T01:00:00Z'],
    ['Europe/Stockholm', '2026-10-24T01:00:00Z', '2026-10-25T02:00:00Z'],
    // Helsinki skips 03:00 entirely: release occurs at the jump to 04:00.
    ['Europe/Helsinki', '2026-03-28T01:00:00Z', '2026-03-29T01:00:00Z'],
    ['Australia/Lord_Howe', '2026-04-04T16:00:00Z', '2026-04-04T16:30:00Z'],
    ['Europe/Stockholm', '2026-12-03T01:59:59.999Z', '2026-12-03T02:00:00Z'],
    ['Europe/Stockholm', '2026-12-03T02:00:00Z', '2026-12-04T02:00:00Z'],
  ])('%s from %s releases at %s', (zone, start, expected) => {
    const deadline = nextWordRelease(new Date(start), zone);
    expect(new Date(deadline).toISOString()).toBe(new Date(expected).toISOString());
    expect(gameDate(new Date(deadline - 1), zone)).toBe(gameDate(new Date(start), zone));
    expect(gameDate(new Date(deadline), zone)).not.toBe(gameDate(new Date(start), zone));
  });
  it('counts real elapsed time through 23-hour and 25-hour days', () => {
    const spring = new Date('2026-03-28T02:00:00Z');
    const autumn = new Date('2026-10-24T01:00:00Z');
    expect(releaseCountdown(nextWordRelease(spring, 'Europe/Stockholm'), spring.getTime())).toBe('23:00:00');
    expect(releaseCountdown(nextWordRelease(autumn, 'Europe/Stockholm'), autumn.getTime())).toBe('25:00:00');
  });
  it('uses current wall-clock time after suspension, never negative or early zero', () => {
    const release = Date.parse('2026-12-03T02:00:00Z');
    expect(releaseCountdown(release, Date.parse('2026-12-02T21:10:00Z'))).toBe('04:50:00');
    expect(releaseCountdown(release, Date.parse('2026-12-03T01:30:00Z'))).toBe('00:30:00');
    expect(releaseCountdown(release, release - 1)).toBe('00:00:01');
    expect(releaseCountdown(release, release + 1000)).toBe('00:00:00');
  });
});