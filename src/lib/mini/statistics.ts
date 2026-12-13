import { miniStatistics, type MiniSave } from './engine';

/** Calendar arithmetic uses UTC only to shift an already-local game-day key. */
export function miniDay(date: string, offset: number) {
 const day = new Date(`${date}T12:00:00Z`);
 day.setUTCDate(day.getUTCDate() + offset);
 return day.toISOString().slice(0, 10);
}
export function miniStatisticsSummary(saves: Record<string, MiniSave>, today: string) {
 const history = Object.values(saves).filter(s => s.finished && s.date <= today).sort((a,b) => b.date.localeCompare(a.date));
 const base = miniStatistics(Object.fromEntries(history.map(s => [s.date,s])));
 const unassisted = history.filter(s => !s.hints && !s.checks);
 const recent = unassisted.slice(0,30);
 const dates = new Set(history.map(s => s.date));
 let streak = 0, at = dates.has(today) ? today : miniDay(today,-1);
 while (dates.has(at)) { streak++; at = miniDay(at,-1); }
 let longest = 0, run = 0, previous = '';
 for (const day of [...dates].sort()) { run = previous && miniDay(previous,1) === day ? run + 1 : 1; longest = Math.max(longest,run); previous = day; }
 const week = Array.from({length:7},(_,i) => { const date = miniDay(today,i-6); return {date,save:history.find(s => s.date === date) ?? null}; });
 return {...base,unassisted:unassisted.length,average:recent.length ? recent.reduce((sum,s) => sum+s.elapsed,0)/recent.length : null,streak,longest,week,history};
}