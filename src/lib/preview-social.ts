import type { Friend } from './friends';
import type { MonthlyBoard, MonthlyEntry } from './ranking/monthly';
import { dayNumber, type Round } from './ord/engine';
import type { CountryRank } from './ranking/ranking';

const names = [
  'Alice', 'Emma', 'Noah', 'Olivia', 'William', 'Ella', 'Liam', 'Maja', 'Oscar', 'Nora',
  'Lucas', 'Alma', 'Hugo', 'Freja', 'Oliver', 'Ebba', 'Elias', 'Astrid', 'Leo', 'Wilma',
];

const scores = [-0.82, -0.64, -0.48, -0.35, -0.21, -0.08, 0.04, 0.16, 0.29, 0.38, 0.47, 0.55, 0.63, 0.72, 0.81, 0.94, 1.08, 1.21, 1.36, 2];
const played = [64, 58, 72, 46, 61, 39, 54, 67, 43, 50, 36, 59, 48, 69, 41, 56, 33, 62, 45, 1];
const todays = [3, 3, 2, 3, 1, 2, 0, 3, 2, 1, 3, 0, 2, 3, 1, 2, 0, 1, 3, 2];
const countries = ['SE', 'NO', 'DK', 'FI', 'GB', 'US', 'DE', 'FR', 'ES', 'IT', 'NL', 'PL', 'JP', 'KR', 'BR', 'PT', 'CA', 'AU', 'IN', 'UA'];

/** Visual fixture only; callers gate this behind DEV and non-native platform. */
export const previewWinDistribution = [4, 7, 10, 12, 6, 2];

/** Presentation-only completed day; never persist or upload these rounds. */
export function previewCompletedRounds(date: string): Record<string, Round> {
  const previous = new Date((dayNumber(date) - 1) * 86400000).toISOString().slice(0, 10);
  return {
    [previous]: { date: previous, slot: 0, language: 'sv', answer: 'KANEL', guesses: ['KALAS', 'HUSET', 'SOLEN', 'KANEL'] },
    [`${previous}:2`]: { date: previous, slot: 1, language: 'sv', answer: 'HUSET', guesses: ['KALAS', 'SOLEN', 'KANEL', 'TIGER', 'HUSET'] },
    [`${previous}:3`]: { date: previous, slot: 2, language: 'sv', answer: 'SOLEN', guesses: ['KALAS', 'HUSET', 'KANEL', 'TIGER', 'FÅGEL', 'SOLEN'] },
    [date]: { date, slot: 0, language: 'sv', answer: 'KANEL', guesses: ['KALAS', 'KANEL'] },
    [`${date}:2`]: { date, slot: 1, language: 'sv', answer: 'HUSET', guesses: ['KALAS', 'SOLEN', 'HUSET'] },
    [`${date}:3`]: { date, slot: 2, language: 'sv', answer: 'SOLEN', guesses: ['KALAS', 'HUSET', 'KANEL', 'SOLEN'] },
  };
}

export function previewCountryRank(month: string): CountryRank {
  return { month, country: 'SE', players: 12, betterThan: 67 };
}

export function previewMonthlyBoard(month: string): MonthlyBoard {
  const leaders: MonthlyEntry[] = names.map((name, index) => ({
    name: index === 7 ? 'Spelare 1234 · Test' : `${name} · Test`,
    country: index === 7 ? 'SE' : countries[index] ?? 'SE',
    played: played[index] ?? 30,
    today: todays[index] ?? 0,
    average: scores[index] ?? 0,
    place: index + 1,
    ...(index === 7 ? {self: true} : {}),
  }));
  return { month, country: 'SE', joined: true, name: 'Spelare 1234 · Test', leaders, self: leaders[7] ?? null };
}

export function previewFriendMonthlyBoard(month: string): MonthlyBoard {
  const entries = [
    {name: 'Alex · Test', country: 'SE', played: 42, today: 3, average: -0.4},
    {name: 'Emma · Test', country: 'NO', played: 36, today: 1, average: 0.1},
    {name: 'Spelare 1234 · Test', country: 'SE', played: 39, today: 2, average: 0.16, self: true},
    {name: 'Noah · Test', country: 'DK', played: 28, today: 0, average: 0.8},
  ];
  const leaders = entries.map((entry, index) => ({...entry, place: index + 1}));
  return {month, country: 'SE', joined: true, name: 'Spelare 1234 · Test', leaders, self: leaders[2] ?? null};
}

export function previewFriends(day: string): Friend[] {
  return [
    {
      id: 'preview-alex', name: 'Alex', status: 'accepted', incoming: false,
      hcp: -0.8, day, completed: 3, hunt: { day, score: 64, words: 21, total: 88 }, mini: {day,time_ms:154000,helped:false},
      results: [{ won: true, attempts: 3, score: -1, word: 'TIGER' }, { won: true, attempts: 4, score: 0, word: 'KANEL' }, { won: false, attempts: 6, score: 3, word: 'STRÅK' }],
    },
    {
      id: 'preview-emma', name: 'Emma', status: 'accepted', incoming: false,
      hcp: 0.35, day, completed: 3, hunt: { day, score: 41, words: 15, total: 88 }, mini: {day,time_ms:196000,helped:true},
      results: [{ won: true, attempts: 4, score: 0, word: 'TIGER' }, { won: true, attempts: 5, score: 1, word: 'KANEL' }, { won: true, attempts: 2, score: -2, word: 'STRÅK' }],
    },
    {
      id: 'preview-noah', name: 'Noah', status: 'accepted', incoming: false,
      hcp: 1.1, day, completed: 2,
      results: [{ won: true, attempts: 5, score: 1, word: 'TIGER' }, { won: false, attempts: 6, score: 3, word: 'KANEL' }, null],
    },
    {
      id: 'preview-liam', name: 'Liam', status: 'accepted', incoming: false,
      hcp: -1.4, day, completed: 3,
      results: [{ won: true, attempts: 1, score: -3, word: 'STRÅK' }, { won: true, attempts: 3, score: -1, word: 'TIGER' }, { won: true, attempts: 6, score: 2, word: 'KANEL' }],
    },
    {
      id: 'preview-maja', name: 'Maja', status: 'accepted', incoming: false,
      hcp: 0.6, day, completed: 1,
      results: [{ won: true, attempts: 2, score: -2, word: 'STRÅK' }, null, null],
    },
    {
      id: 'preview-sara', name: 'Sara', status: 'accepted', incoming: false,
      hcp: null, day: null, completed: null, results: null,
    },
  ];
}
