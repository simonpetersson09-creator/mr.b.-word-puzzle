import type { Language } from '@/lib/i18n/languages';
import { BONUS_MIN_LEN, dailyBoard, solve } from './engine';
import { allowedHuntWord } from './word-policy';
import { huntLetters } from './graphemes';

/** Preserve the original schedule; playable solutions include words without the gold tile, which score single points. */
export function playableDailyBoard(date: string, language: Language, scheduleWords: Set<string>) {
  const original = dailyBoard(date, language, scheduleWords);
  const goldSolutions = original.solutions.filter(word => allowedHuntWord(word, language));
  const solutions = solve(original.board, original.gold, scheduleWords, false).filter(word => allowedHuntWord(word, language));
  return { ...original, solutions, bonus: goldSolutions.find(word => huntLetters(word).length >= BONUS_MIN_LEN) ?? null };
}