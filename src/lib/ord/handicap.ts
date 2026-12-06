import { hasWon, isFinished, type Round } from './engine';

export const HCP_WINDOW = 30;

export function wordScore(round: Round): number | null {
  if (!isFinished(round)) return null;
  return hasWon(round) ? round.guesses.indexOf(round.answer) + 1 - 4 : 3;
}

/** Derive from the saved ledger; no extra counter or save migration is needed. */
export function handicap(rounds: Record<string, Round>, today: string) {
  const recent = Object.values(rounds)
    .filter(round => round.date <= today && isFinished(round))
    .sort((a, b) => a.date.localeCompare(b.date) || (a.slot ?? 0) - (b.slot ?? 0))
    .slice(-HCP_WINDOW);
  return {
    count: recent.length,
    value: recent.length ? recent.reduce((sum, round) => sum + (wordScore(round) ?? 0), 0) / recent.length : null,
  };
}

export function golfName(score: number): string {
  return ['Albatross', 'Eagle', 'Birdie', 'Par', 'Bogey', 'Double bogey', 'Triple bogey'][score + 3] ?? '';
}

/** Statistics overview: lifetime and game-calendar month means, not rolling HCP. */
export function statisticsHandicaps(rounds: Record<string, Round>, today: string) {
  const completed = Object.values(rounds).filter(round => round.date <= today && isFinished(round));
  const mean = (entries: Round[]) => entries.length
    ? entries.reduce((sum, round) => sum + (wordScore(round) ?? 0), 0) / entries.length
    : null;
  return {
    allTime: mean(completed),
    month: mean(completed.filter(round => round.date.slice(0, 7) === today.slice(0, 7))),
  };
}

/** Compare the same lifetime mean shown above, before and after today's results. */
export function dailyHandicapChange(rounds: Record<string, Round>, today: string) {
  const previous = Object.fromEntries(Object.entries(rounds).filter(([, round]) => round.date < today));
  const before = statisticsHandicaps(previous, today).allTime;
  const after = statisticsHandicaps(rounds, today).allTime;
  return { before, after, delta: before === null || after === null ? null : after - before };
}

/** Rolling HCP after each completed word, displaying the latest 30 values. */
export function handicapHistory(rounds: Record<string, Round>, today: string): number[] {
  const completed = Object.values(rounds)
    .filter(round => round.date <= today && isFinished(round))
    .sort((a, b) => a.date.localeCompare(b.date) || (a.slot ?? 0) - (b.slot ?? 0));
  return completed.slice(-HCP_WINDOW).map((_, index) => {
    const end = Math.max(0, completed.length - HCP_WINDOW) + index + 1;
    const window = completed.slice(Math.max(0, end - HCP_WINDOW), end);
    return window.reduce((sum, round) => sum + (wordScore(round) ?? 0), 0) / window.length;
  });
}