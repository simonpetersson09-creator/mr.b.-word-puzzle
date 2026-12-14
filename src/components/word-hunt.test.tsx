import { act, cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { WordHunt, type HuntBoard } from './word-hunt';
import { loadHunt, type HuntSave } from '@/lib/hunt/engine';
import { dailyAds, initializeAds } from '@/lib/native/interstitial';

vi.mock('@/lib/native/interstitial', () => ({
  initializeAds: vi.fn().mockResolvedValue(undefined),
  dailyAds: { preload: vi.fn().mockResolvedValue(undefined), afterResult: vi.fn().mockResolvedValue(undefined) },
}));
vi.mock('@/lib/hunt/social', () => ({ huntBoard: vi.fn() }));

afterEach(() => { cleanup(); vi.useRealTimers(); localStorage.clear(); vi.clearAllMocks(); });

describe('Ordjakt automatic finish', () => {
  it('shows next-release countdown on a restored finished game without replaying ads', () => {
    const save: HuntSave = { date:'2026-12-14', language:'sv', startedAt:1, found:['SOL'], finished:true };
    const hunt: HuntBoard = { save, setSave:vi.fn(), words:new Set(['SOL']), lang:'sv', canReplay:false, replay:()=>false, daily:{board:'SOLXXXXXXXXXXXXX'.split(''),gold:0,solutions:['SOL'],bonus:null} };
    const view=render(<WordHunt appLanguage="sv" hunt={hunt} date={save.date} onFinished={vi.fn()}/>);
    expect(view.getByRole('timer').textContent).toMatch(/^\d{2}:\d{2}:\d{2}$/);
    expect(dailyAds.afterResult).not.toHaveBeenCalled();
    expect(dailyAds.preload).not.toHaveBeenCalled();
  });
  it('cancels the unstarted round without saving or requesting an ad', () => {
    const hunt: HuntBoard = { save: null, setSave: vi.fn(), words: new Set(['SOL']), lang: 'sv', canReplay: false, replay: () => false, daily: { board: 'SOLXXXXXXXXXXXXX'.split(''), gold: 0, solutions: ['SOL'], bonus: null } };
    const cancel = vi.fn();
    const view = render(<WordHunt appLanguage="sv" hunt={hunt} date="2026-12-14" onFinished={vi.fn()} onCancelStart={cancel} />);
    fireEvent.click(view.getByRole('button', { name: 'Stäng' }));
    expect(cancel).toHaveBeenCalledTimes(1);
    expect(loadHunt()['2026-12-14']).toBeUndefined();
    expect(hunt.setSave).not.toHaveBeenCalled();
    expect(initializeAds).not.toHaveBeenCalled();
    expect(dailyAds.preload).not.toHaveBeenCalled();
  });
  it('routes Escape back without consuming the round', () => {
    const hunt: HuntBoard = { save: null, setSave: vi.fn(), words: new Set(['SOL']), lang: 'sv', canReplay: false, replay: () => false, daily: { board: 'SOLXXXXXXXXXXXXX'.split(''), gold: 0, solutions: ['SOL'], bonus: null } };
    const cancel = vi.fn();
    const view = render(<WordHunt appLanguage="sv" hunt={hunt} date="2026-12-14" onFinished={vi.fn()} onCancelStart={cancel} />);
    fireEvent.keyDown(view.getByRole('dialog'), { key: 'Escape' });
    expect(cancel).toHaveBeenCalledTimes(1);
    expect(loadHunt()['2026-12-14']).toBeUndefined();
  });
  it('opens the saved result even if the ad is unavailable', async () => {
    vi.useFakeTimers(); vi.setSystemTime(new Date('2026-12-11T08:00:00Z'));
    vi.mocked(dailyAds.afterResult).mockRejectedValueOnce(new Error('no fill'));
    const initial: HuntSave = { date: '2026-12-11', language: 'sv', startedAt: Date.now(), found: ['SOL'], finished: false };
    const hunt: HuntBoard = { save: initial, setSave: vi.fn(), words: new Set(['SOL']), lang: 'sv', canReplay: false, replay: () => false, daily: { board: 'SOLXXXXXXXXXXXXX'.split(''), gold: 0, solutions: ['SOL'], bonus: null } };
    const onFinished = vi.fn();
    render(<WordHunt appLanguage="sv" hunt={hunt} date={initial.date} onFinished={onFinished} />);
    await act(async () => { vi.advanceTimersByTime(120000); });
    expect(loadHunt()[initial.date]?.found).toEqual(['SOL']); expect(onFinished).toHaveBeenCalledTimes(1);
  });
  it('preloads the dated hunt ad immediately on start before any found word', async () => {
    const hunt: HuntBoard = { save: null, setSave: vi.fn(), words: new Set(['SOL']), lang: 'sv', canReplay: false, replay: () => false, daily: { board: 'SOLXXXXXXXXXXXXX'.split(''), gold: 0, solutions: ['SOL'], bonus: null } };
    const view = render(<WordHunt appLanguage="sv" hunt={hunt} date="2026-12-11" onFinished={vi.fn()} />);
    await act(async () => { fireEvent.click(view.getByRole('button', { name: 'Starta' })); });
    expect(initializeAds).toHaveBeenCalled();
    expect(dailyAds.preload).toHaveBeenCalledWith('hunt:2026-12-11',1);
    expect(loadHunt()['2026-12-11']?.found).toEqual([]);
  });
  it('saves first and withholds the result until the ad is dismissed', async () => {
    vi.useFakeTimers(); vi.setSystemTime(new Date('2026-12-11T08:00:00Z'));
    let dismiss = () => {};
    vi.mocked(dailyAds.afterResult).mockImplementationOnce(() => new Promise<void>(resolve => { dismiss = resolve; }));
    const initial: HuntSave = { date: '2026-12-11', language: 'sv', startedAt: Date.now(), found: ['SOL'], finished: false };
    const hunt: HuntBoard = { save: initial, setSave: vi.fn(), words: new Set(['SOL']), lang: 'sv', canReplay: false, replay: () => false, daily: { board: 'SOLXXXXXXXXXXXXX'.split(''), gold: 0, solutions: ['SOL'], bonus: null } };
    const onFinished = vi.fn(), busy = vi.fn();
    const view = render(<WordHunt appLanguage="sv" hunt={hunt} date={initial.date} onFinished={onFinished} onExitChange={busy} />);
    await act(async () => { vi.advanceTimersByTime(120000); });
    expect(loadHunt()[initial.date]?.finished).toBe(true);
    expect(dailyAds.afterResult).toHaveBeenCalledWith('hunt:2026-12-11',true);
    expect(onFinished).not.toHaveBeenCalled(); expect(busy).toHaveBeenCalledWith(true);
    view.rerender(<WordHunt appLanguage="sv" hunt={{ ...hunt, save: { ...initial, finished: true } }} date={initial.date} onFinished={onFinished} onExitChange={busy} />);
    expect(view.queryByRole('dialog')).toBeNull(); expect(view.queryByRole('timer')).toBeNull();
    await act(async () => { vi.advanceTimersByTime(120000); }); expect(onFinished).not.toHaveBeenCalled();
    await act(async () => { dismiss(); }); expect(onFinished).toHaveBeenCalledTimes(1); expect(busy).toHaveBeenLastCalledWith(false);
  });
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