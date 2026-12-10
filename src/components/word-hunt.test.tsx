import { act, cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { WordHunt, type HuntBoard } from './word-hunt';
import { loadHunt, type HuntSave } from '@/lib/hunt/engine';

vi.mock('@/lib/native/interstitial', () => ({
  initializeAds: vi.fn().mockResolvedValue(undefined),
  dailyAds: { preload: vi.fn().mockResolvedValue(undefined), afterResult: vi.fn().mockResolvedValue(undefined) },
}));
vi.mock('@/lib/hunt/social', () => ({ huntBoard: vi.fn() }));

afterEach(() => { cleanup(); vi.useRealTimers(); localStorage.clear(); });

describe('Ordjakt automatic finish', () => {
  it('keeps words found after the timer started when two minutes expire', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-10T21:00:00Z'));
    const initial: HuntSave = { date: '2026-12-10', language: 'sv', startedAt: Date.now(), found: [], finished: false };
    const setSave = vi.fn(); const onFinished = vi.fn();
    const hunt: HuntBoard = {
      save: initial, setSave, words: new Set(['SOL', 'ROS']), lang: 'sv', canReplay: false, replay: () => false,
      daily: { board: 'SOLROSXXXXXXXXXX'.split(''), gold: 0, solutions: ['SOL', 'ROS'], bonus: null },
    };
    const view = render(<WordHunt appLanguage="sv" hunt={hunt} date={initial.date} onFinished={onFinished} />);
    await act(async () => { vi.advanceTimersByTime(30_000); });
    const withWords = { ...initial, found: ['SOL', 'ROS'] };
    view.rerender(<WordHunt appLanguage="sv" hunt={{ ...hunt, save: withWords }} date={initial.date} onFinished={onFinished} />);
    await act(async () => { vi.advanceTimersByTime(90_000); });
    expect(setSave).toHaveBeenCalledWith({ ...withWords, finished: true });
    expect(loadHunt()[initial.date]?.found).toEqual(['SOL', 'ROS']);
    expect(onFinished).toHaveBeenCalledTimes(1);
  });
});