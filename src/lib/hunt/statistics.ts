import { countsInStats, dailyBoard, huntScore, loadHuntScheduleWords, type HuntSave } from './engine';

/** Use the saved bonus when available; legacy rounds resolve it from their original language/day. */
export async function savedHuntScore(game: HuntSave): Promise<number> {
  if (game.bonus !== undefined) return huntScore(game.found, game.bonus, game.golden);
  const words = await loadHuntScheduleWords(game.language);
  if (!words) throw new Error('Cannot resolve saved hunt language');
  return huntScore(game.found, dailyBoard(game.date, game.language, words).bonus, game.golden);
}

export function huntStatistics(games: HuntSave[], scores: Record<string, number>) {
  const finished = games.filter(countsInStats);
  const values = finished.map(game => scores[game.date]);
  if (values.some(value => value === undefined)) return { best: null, average: null };
  const resolved = values.filter((value): value is number => value !== undefined);
  return {
    best: resolved.length ? Math.max(...resolved) : null,
    average: resolved.length ? resolved.reduce((sum, value) => sum + value, 0) / resolved.length : null,
  };
}