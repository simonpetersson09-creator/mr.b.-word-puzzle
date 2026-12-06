import { describe, expect, it } from 'vitest';
import { dailyHandicapChange, handicap, handicapHistory, statisticsHandicaps, wordScore } from './handicap';
import type { Round } from './engine';

const win = (attempts: number): Round => ({ date: '2026-11-16', answer: 'KANEL', guesses: [...Array<string>(attempts - 1).fill('TIGER'), 'KANEL'] });

describe('golf handicap', () => {
  it('compares lifetime HCP before today with the mean after today’s three words', () => {
    const rounds = { previous: win(5), a: {...win(2), date: '2026-12-06'}, b: {...win(3), date: '2026-12-06', slot: 1}, c: {...win(4), date: '2026-12-06', slot: 2} };
    expect(dailyHandicapChange(rounds, '2026-12-06')).toEqual({before: 1, after: -0.5, delta: -1.5});
  });
  it('does not invent an HCP change for a first day without earlier results', () => {
    expect(dailyHandicapChange({a: win(2)}, '2026-11-16')).toEqual({before: null, after: -2, delta: null});
  });
  it('excludes unfinished and future words from the daily HCP change', () => {
    const rounds = {previous: win(5), unfinished: {...win(2), date:'2026-12-06', guesses:['TIGER']}, future: {...win(1), date:'2026-12-07'}};
    expect(dailyHandicapChange(rounds, '2026-12-06')).toEqual({before: 1, after: 1, delta: 0});
  });
  it('lifetime overview includes every finished word, even beyond the rolling 30', () => {
    const rounds: Record<string, Round> = {};
    for (let i = 0; i < 33; i++) rounds[String(i)] = {...win(i < 3 ? 1 : 5), date: `2026-11-${String(1 + Math.floor(i / 3)).padStart(2, '0')}`, slot: i % 3};
    expect(statisticsHandicaps(rounds, '2026-11-16').allTime).toBe(21 / 33);
    expect(handicap(rounds, '2026-11-16').value).toBe(1);
  });
  it('monthly overview averages only finished words in the current game month like the leaderboard', () => {
    const rounds = {
      previous: win(1),
      a: {...win(5), date: '2026-12-01'},
      b: {...win(3), date: '2026-12-02'},
      c: {...win(3), date: '2026-12-03'},
      failed: {...win(6), date: '2026-12-03', slot: 1, guesses: Array<string>(6).fill('TIGER')},
      unfinished: {...win(4), date: '2026-12-03', slot: 2, guesses: ['TIGER']},
      future: {...win(1), date: '2026-12-04'},
    };
    expect(statisticsHandicaps(rounds, '2026-12-03')).toEqual({allTime: -1 / 5, month: 2 / 4});
  });
  it('shows no monthly value before the first completed word of a new month', () => {
    expect(statisticsHandicaps({previous: win(3)}, '2026-12-01')).toEqual({allTime: -1, month: null});
    expect(statisticsHandicaps({}, '2026-12-01')).toEqual({allTime: null, month: null});
  });
  it('plots rolling handicap rather than individual word scores', () => {
    expect(handicapHistory({a:win(3), b:win(4), c:win(5)}, '2026-11-16')).toEqual([-1, -0.5, 0]);
  });
  it('keeps 30 chart points and includes preceding words in each rolling average', () => {
    const rounds: Record<string, Round> = {};
    for (let i = 0; i < 33; i++) rounds[String(i)] = {...win(i < 3 ? 1 : 5), date: `2026-11-${String(1 + Math.floor(i / 3)).padStart(2,'0')}`, slot:i % 3};
    const history = handicapHistory(rounds, '2026-11-16');
    expect(history).toHaveLength(30);
    expect(history[0]).toBe(-2);
    expect(history[29]).toBe(1);
    expect(handicapHistory({unfinished:{...win(4),guesses:[]},future:{...win(4),date:'2026-11-17'}}, '2026-11-16')).toEqual([]);
  });
  it.each([[1,-3],[2,-2],[3,-1],[4,0],[5,1],[6,2]])('%i winning attempts score %i', (attempts, score) => {
    expect(wordScore(win(attempts))).toBe(score);
  });
  it('a failed word scores +3', () => {
    expect(wordScore({...win(6), guesses: Array<string>(6).fill('TIGER')})).toBe(3);
  });
  it('unfinished words never count', () => {
    expect(wordScore({...win(4), guesses: ['TIGER']})).toBeNull();
    expect(handicap({empty: {...win(4), guesses: []}}, '2026-11-16')).toEqual({count: 0, value: null});
  });
  it('uses the mean of available completed words before 30', () => {
    expect(handicap({a:win(3), b:win(4), c:win(5)}, '2026-11-16')).toEqual({count: 3, value: 0});
  });
  it('uses only the latest 30 words ordered by day and slot, not insertion order', () => {
    const rounds: Record<string, Round> = {};
    for (let i = 32; i >= 0; i--) {
      const date = `2026-11-${String(1 + Math.floor(i / 3)).padStart(2,'0')}`;
      rounds[String(i)] = {...win(i < 3 ? 1 : 5), date, slot: i % 3};
    }
    expect(handicap(rounds, '2026-11-16')).toEqual({count: 30, value: 1});
  });
  it('ignores future dated results and stays unchanged across reload', () => {
    const rounds = {a:win(3), future:{...win(6),date:'2026-11-17'}};
    expect(handicap(JSON.parse(JSON.stringify(rounds)), '2026-11-16')).toEqual({count:1,value:-1});
  });
});