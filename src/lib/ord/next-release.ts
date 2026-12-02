import { gameDate } from './engine';

// Find the actual next game-day transition, including skipped/repeated local
// hours. Do not add 24 elapsed hours or assume a fixed UTC offset.
export function nextWordRelease(now = new Date(), timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone): number {
  const start = now.getTime();
  const day = gameDate(now, timeZone);
  let low = start;
  let high = start;
  const step = 15 * 60 * 1000;
  while (high - start < 72 * 60 * 60 * 1000) {
    high += step;
    if (gameDate(new Date(high), timeZone) !== day) {
      while (high - low > 1) {
        const mid = Math.floor((low + high) / 2);
        if (gameDate(new Date(mid), timeZone) === day) low = mid;
        else high = mid;
      }
      return high;
    }
    low = high;
  }
  throw new Error('No next local game day found');
}

export function releaseCountdown(release: number, now: number): string {
  const seconds = Math.max(0, Math.ceil((release - now) / 1000));
  return [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60]
    .map(value => String(value).padStart(2, '0')).join(':');
}