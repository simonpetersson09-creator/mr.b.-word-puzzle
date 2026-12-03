import { DAILY_WORDS, isFinished, roundKey, type Save } from '../ord/engine';

// The existing immutable ledger survives restarts and day changes; no new save flag is needed.
export function consentMilestoneReached(save: Save): boolean {
  const dates = new Set(Object.values(save.rounds).map(round => round.date));
  return [...dates].some(date => Array.from({length:DAILY_WORDS},(_,slot) => {
    const round = save.rounds[roundKey(date,slot)];
    return !!round && round.date === date && (round.slot ?? 0) === slot && isFinished(round);
  }).every(Boolean));
}