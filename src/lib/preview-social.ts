import type { Friend } from './friends';
import type { MonthlyBoard, MonthlyEntry } from './ranking/monthly';

const names = [
  'Alice', 'Emma', 'Noah', 'Olivia', 'William', 'Ella', 'Liam', 'Maja', 'Oscar', 'Nora',
  'Lucas', 'Alma', 'Hugo', 'Freja', 'Oliver', 'Ebba', 'Elias', 'Astrid', 'Leo', 'Wilma',
];

const scores = [-0.82, -0.64, -0.48, -0.35, -0.21, -0.08, 0.04, 0.16, 0.29, 0.38, 0.47, 0.55, 0.63, 0.72, 0.81, 0.94, 1.08, 1.21, 1.36, 2];
const played = [64, 58, 72, 46, 61, 39, 54, 67, 43, 50, 36, 59, 48, 69, 41, 56, 33, 62, 45, 1];
const countries = ['SE', 'NO', 'DK', 'FI', 'GB', 'US', 'DE', 'FR', 'ES', 'IT', 'NL', 'PL', 'JP', 'KR', 'BR', 'PT', 'CA', 'AU', 'IN', 'UA'];

/** Visual fixture only; callers gate this behind DEV and non-native platform. */
export const previewWinDistribution = [4, 7, 10, 12, 6, 2];

export function previewMonthlyBoard(month: string): MonthlyBoard {
  const leaders: MonthlyEntry[] = names.map((name, index) => ({
    name: `${name} · Test`,
    country: countries[index] ?? 'SE',
    played: played[index] ?? 30,
    average: scores[index] ?? 0,
    place: index + 1,
  }));
  return { month, country: 'ZZ', joined: false, name: '', leaders, self: null };
}

export function previewFriends(day: string): Friend[] {
  return [
    {
      id: 'preview-alex', name: 'Alex', status: 'accepted', incoming: false,
      hcp: -0.8, day, completed: 3,
      results: [{ won: true, attempts: 3, score: -1 }, { won: true, attempts: 4, score: 0 }, { won: false, attempts: 6, score: 3 }],
    },
    {
      id: 'preview-emma', name: 'Emma', status: 'accepted', incoming: false,
      hcp: 0.35, day, completed: 3,
      results: [{ won: true, attempts: 4, score: 0 }, { won: true, attempts: 5, score: 1 }, { won: true, attempts: 2, score: -2 }],
    },
    {
      id: 'preview-noah', name: 'Noah', status: 'accepted', incoming: false,
      hcp: 1.1, day, completed: 2,
      results: [{ won: true, attempts: 5, score: 1 }, { won: false, attempts: 6, score: 3 }, null],
    },
    {
      id: 'preview-sara', name: 'Sara', status: 'accepted', incoming: false,
      hcp: null, day: null, completed: null, results: null,
    },
  ];
}
