import type { Language } from '@/lib/i18n/languages';
import { BONUS_MIN_LEN, dailyBoard } from './engine';
import { allowedHuntWord } from './word-policy';
import { huntLetters } from './graphemes';

/** Preserve the original schedule; only the playable solutions and new bonus are filtered. */
export function playableDailyBoard(date: string, language: Language, scheduleWords: Set<string>) {
  const original = dailyBoard(date, language, scheduleWords);
  const solutions = original.solutions.filter(word => allowedHuntWord(word, language));
  return { ...original, solutions, bonus: solutions.find(word => huntLetters(word).length >= BONUS_MIN_LEN) ?? null };
}