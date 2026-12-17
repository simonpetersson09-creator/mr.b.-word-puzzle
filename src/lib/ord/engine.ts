import dictionary from './words/guesses.json';
import { answers } from './words/answers';
import inflections from './words/inflections.json';
import { acceptsWord, letters, localizedAnswer, uppercase, wordPacks } from './words/localized';
import type { Language } from '@/lib/i18n/languages';
import { scheduledPool, unsavedAnswerPool, SCHEDULE_V2_EPOCH, KOREAN_V3_EPOCH, SWEDISH_V3_EPOCH } from './words/answer-policy';

export type Mark = 'correct' | 'present' | 'absent';
export interface Round { date: string; answer: string; guesses: string[]; language?: Language; slot?: number }
export interface Settings { sound: boolean; haptics: boolean; language?: Language | 'auto'; gameLanguage?: Language | 'auto'; playerName?: string; playerNumber?: number }
export interface Save { version: 1; rounds: Record<string, Round>; settings: Settings }
export const dictionarySet = new Set<string>([...dictionary,...inflections]);
export const emptySave = (): Save => ({ version: 1, rounds: {}, settings: { sound: true, haptics: true } });
export function stockholmDate(now = new Date()): string {
  return new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Stockholm', year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
}
// Use wall-clock parts, not elapsed-hour subtraction (DST changes are not 24-hour days).
export function gameDate(now = new Date(), timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone): string {
  const parts = new Intl.DateTimeFormat('sv-SE', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23' }).formatToParts(now);
  const part = (type: Intl.DateTimeFormatPartTypes) => parts.find(p => p.type === type)?.value ?? '';
  const date = `${part('year')}-${part('month')}-${part('day')}`;
  return Number(part('hour')) < 3 ? new Date((dayNumber(date) - 1) * 86400000).toISOString().slice(0, 10) : date;
}
export const dayNumber = (date: string) => Math.floor(Date.parse(date + 'T00:00:00Z') / 86400000);
export function dailyAnswer(date: string): string {
  const index = dayNumber(date) - dayNumber('2026-11-12');
  // The original dated schedule stays immutable. Subsequent cycles use a frozen
  // seeded shuffle: random order without changing the answer on restart/offline.
  if (date >= ROTATION_EPOCH) return rotationAnswer(date, 'sv', 0);
  const candidates = scheduledPool(date, 'sv');
  if (date <= '2026-11-12') return candidates[((index % candidates.length) + candidates.length) % candidates.length] ?? '';
  if (!candidates.length) return '';
  const randomIndex = dayNumber(date) - dayNumber('2026-11-13');
  const cycle = Math.floor(randomIndex / candidates.length) + 1;
  const pool: string[] = [...candidates];
  let seed = (cycle ^ 0x6d72624f) >>> 0;
  for (let i = pool.length - 1; i > 0; i--) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const j = seed % (i + 1), a = pool[i], b = pool[j];
    if (a && b) { pool[i] = b; pool[j] = a; }
  }
  return pool[randomIndex % candidates.length] ?? '';
}
export const roundKey = (date: string, slot = 0) => slot === 0 ? date : `${date}:${slot + 1}`;
export const DAILY_WORDS = 3;
/** Count completed slots for the local game day, including losses. */
export function completedDailyWords(rounds: Record<string, Round>, date: string): number {
  return Array.from({ length: DAILY_WORDS }, (_, slot) => rounds[roundKey(date, slot)])
    .filter(round => round !== undefined && round.date === date && isFinished(round)).length;
}
export const ROTATION_EPOCH = '2026-11-14';
function shuffledCycle(pool: readonly string[], language: string, cycle: number, attempt = 0): string[] {
  let seed = 2166136261 ^ attempt;
  for (const c of `${language}:${cycle}`) seed = Math.imul(seed ^ c.charCodeAt(0), 16777619) >>> 0;
  const out = [...pool];
  for (let i = out.length - 1; i > 0; i--) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const j = seed % (i + 1), a = out[i], b = out[j];
    if (a !== undefined && b !== undefined) { out[i] = b; out[j] = a; }
  }
  return out;
}
const cycleCache = new Map<string, string[]>();
// Each cycle uses every approved word exactly once; consecutive cycles never
// repeat a word within the minimum gap, so recent words cannot come back soon.
function cycleOrder(pool: readonly string[], language: string, cycle: number): string[] {
  const key = `${language}|${cycle}|${pool.length}`;
  const hit = cycleCache.get(key); if (hit) return hit;
  let order = shuffledCycle(pool, language, cycle);
  if (cycle > 0) {
    const gap = Math.floor(pool.length / 2);
    const tail = new Set(cycleOrder(pool, language, cycle - 1).slice(-gap));
    for (let attempt = 1; attempt < 500 && order.slice(0, gap).some(w => tail.has(w)); attempt++) order = shuffledCycle(pool, language, cycle, attempt);
    if (order.slice(0, gap).some(w => tail.has(w))) order = [...order.filter(w => !tail.has(w)), ...order.filter(w => tail.has(w))];
  }
  cycleCache.set(key, order);
  return order;
}
function v2Cycle(pool: readonly string[], language: Language, cycle: number): string[] {
  const key = `v2|${language}|${cycle}|${pool.length}`;
  const hit = cycleCache.get(key); if (hit) return hit;
  const tag = `v2:${language}`, gap = Math.floor(pool.length / 2);
  // The tail to avoid is the previous v2 cycle, or v1 words played before the v2 epoch.
  const recent = new Set<string>();
  if (cycle > 0) v2Cycle(pool, language, cycle - 1).slice(-gap).forEach(w => recent.add(w));
  else for (let d = dayNumber('2026-11-12'); d < dayNumber(SCHEDULE_V2_EPOCH); d++) {
    const day = new Date(d * 86400000).toISOString().slice(0, 10);
    for (let s = 0; s < DAILY_WORDS; s++) recent.add(newRound(day, language, s).answer);
  }
  let order = shuffledCycle(pool, tag, cycle);
  for (let attempt = 1; attempt < 500 && order.slice(0, gap).some(w => recent.has(w)); attempt++) order = shuffledCycle(pool, tag, cycle, attempt);
  if (order.slice(0, gap).some(w => recent.has(w))) order = [...order.filter(w => !recent.has(w)), ...order.filter(w => recent.has(w))];
  cycleCache.set(key, order);
  return order;
}
export function rotationAnswer(date: string, language: Language, slot: number): string {
  const pool = unsavedAnswerPool(date, language);
  if (!pool.length) return '';
  if (language === 'ko' && date >= KOREAN_V3_EPOCH) {
    const index = (dayNumber(date) - dayNumber(KOREAN_V3_EPOCH)) * DAILY_WORDS + slot;
    return expansionCycle(pool, 'ko', 'ko-v3', KOREAN_V3_EPOCH, Math.floor(index / pool.length))[index % pool.length] ?? '';
  }
  if (language === 'sv' && date >= SWEDISH_V3_EPOCH) {
    const index = (dayNumber(date) - dayNumber(SWEDISH_V3_EPOCH)) * DAILY_WORDS + slot;
    return expansionCycle(pool, 'sv', 'sv-v3', SWEDISH_V3_EPOCH, Math.floor(index / pool.length))[index % pool.length] ?? '';
  }
  if (date >= SCHEDULE_V2_EPOCH) {
    // Fresh v2 rotation; words played under v1 move to the end of its first cycle.
    const index = (dayNumber(date) - dayNumber(SCHEDULE_V2_EPOCH)) * DAILY_WORDS + slot;
    const cycle = Math.floor(index / pool.length);
    return v2Cycle(pool, language, cycle)[index % pool.length] ?? '';
  }
  const index = (dayNumber(date) - dayNumber(ROTATION_EPOCH)) * DAILY_WORDS + slot;
  return cycleOrder(pool, language, Math.floor(index / pool.length))[index % pool.length] ?? '';
}
// Language-scoped expansion rotation: words played before the epoch move to the end of the first cycle.
function expansionCycle(pool: readonly string[], language: Language, tag: string, epoch: string, cycle: number): string[] {
  const key = `${tag}|${cycle}|${pool.length}`;
  const hit = cycleCache.get(key); if (hit) return hit;
  const gap = Math.floor(pool.length / 2);
  const recent = new Set<string>();
  if (cycle > 0) expansionCycle(pool, language, tag, epoch, cycle - 1).slice(-gap).forEach(word => recent.add(word));
  else for (let day = dayNumber('2026-11-12'); day < dayNumber(epoch); day++) {
    const date = new Date(day * 86400000).toISOString().slice(0, 10);
    for (let slot = 0; slot < DAILY_WORDS; slot++) recent.add(newRound(date, language, slot).answer);
  }
  const shuffled = shuffledCycle(pool, tag, cycle);
  const order = [...shuffled.filter(word => !recent.has(word)), ...shuffled.filter(word => recent.has(word))];
  cycleCache.set(key, order);
  return order;
}
export function newRound(date: string, language: Language = 'sv', slot = 0, excluded: string[] = []): Round {
  if (date >= ROTATION_EPOCH) return {date,answer:rotationAnswer(date,language,slot),guesses:[],...(language !== 'sv' ? {language} : {}),...(slot ? {slot} : {})};
  const assigned = language === 'sv' ? dailyAnswer(date) : localizedAnswer(date,language) ?? '';
  const pool = unsavedAnswerPool(date,language);
  const first = pool.includes(assigned) ? assigned : pool[((dayNumber(date) % pool.length) + pool.length) % pool.length] ?? '';
  const start = Math.max(0,pool.indexOf(first));
  const selected = [first];
  for (let offset=1; selected.length<=slot && offset<=pool.length; offset++) {
    const candidate=pool[(start+offset)%pool.length];
    if (candidate && !selected.includes(candidate) && !excluded.includes(candidate)) selected.push(candidate);
  }
  return {date,answer:selected[slot] ?? '',guesses:[],...(language !== 'sv' ? {language} : {}),...(slot ? {slot} : {})};
}
export function activeSlot(save: Save, date: string): number {
  for(let slot=0;slot<DAILY_WORDS;slot++) {
    const round=save.rounds[roundKey(date,slot)];
    if (!round || !isFinished(round)) return slot;
  }
  return DAILY_WORDS-1;
}
export const hasWon = (round: Round) => round.guesses.includes(round.answer);
export const isFinished = (round: Round) => hasWon(round) || round.guesses.length === 6;
export function welcomeState(save: Save, round: Round): 'complete' | 'next' | 'resume' | 'new' {
  const rounds = Object.values(save.rounds).filter(r => r.date === round.date);
  if (rounds.filter(isFinished).length === DAILY_WORDS) return 'complete';
  if (isFinished(round)) return 'next';
  return round.guesses.length ? 'resume' : 'new';
}
export function evaluate(guess: string, answer: string): Mark[] {
  const marks: Mark[] = Array(5).fill('absent');
  const guessLetters = letters(guess), answerLetters = letters(answer);
  const remaining = [...answerLetters];
  for (let i = 0; i < 5; i++) if (guessLetters[i] === answerLetters[i]) { marks[i] = 'correct'; remaining[i] = ''; }
  for (let i = 0; i < 5; i++) {
    if (marks[i] === 'correct') continue;
    const letter = guessLetters[i];
    if (!letter) continue;
    const at = remaining.indexOf(letter);
    if (at >= 0) { marks[i] = 'present'; remaining[at] = ''; }
  }
  return marks;
}
export function keyboardMarks(round: Round): Record<string, Mark> {
  const result: Record<string, Mark> = {};
  const rank = { absent: 0, present: 1, correct: 2 };
  for (const guess of round.guesses) evaluate(guess, round.answer).forEach((mark, i) => {
    const letter = letters(guess)[i];
    if (!letter) return;
    const prior = result[letter];
    if (!prior || rank[mark] > rank[prior]) result[letter] = mark;
  });
  return result;
}
export function submitGuess(round: Round, raw: string): { round: Round; error?: 'short' | 'unknown' | 'finished' } {
  if (isFinished(round)) return { round, error: 'finished' };
  const language = round.language ?? 'sv';
  const typed = uppercase(raw,language);
  // Retain the exact saved spelling when a Unicode-equivalent answer is entered.
  const guess = typed.normalize('NFC') === round.answer.normalize('NFC') ? round.answer : typed;
  if (letters(guess).length !== 5 || !/^[\p{L}\p{M}]+$/u.test(guess)) return { round, error: 'short' };
  if (guess !== round.answer && !(language === 'sv' ? dictionarySet.has(guess) : acceptsWord(guess,language))) return { round, error: 'unknown' };
  return { round: { ...round, guesses: [...round.guesses, guess] } };
}
export function statistics(rounds: Record<string, Round>, today: string) {
  const completed = Object.values(rounds).filter(r => r.date <= today && isFinished(r)).sort((a,b) => a.date.localeCompare(b.date));
  const distribution = Array<number>(6).fill(0);
  let longest = 0, streak = 0, previous = '', wins = 0;
  for (const round of completed) {
    if (hasWon(round)) {
      wins++; const bucket = round.guesses.length - 1; distribution[bucket] = (distribution[bucket] ?? 0) + 1;
    }
  }
  // Preserve the daily streak: one or more wins counts as one winning day.
  const dates=[...new Set(completed.map(round=>round.date))];
  for (const date of dates) {
    if (completed.some(round=>round.date===date && hasWon(round))) {
      streak = previous && dayNumber(date)-dayNumber(previous)===1 ? streak+1 : 1;
      longest=Math.max(longest,streak);
    } else streak=0;
    previous=date;
  }
  const last = completed.at(-1);
  const current = last && dayNumber(today) - dayNumber(last.date) <= 1 ? streak : 0;
  return { played: completed.length, wins, percentage: completed.length ? Math.round(wins / completed.length * 100) : 0, current, longest, distribution };
}