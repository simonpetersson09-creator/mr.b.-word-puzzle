import { act, cleanup, fireEvent, render, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { GameMenu } from './game-menu';
import { setAppLanguage } from '@/lib/i18n';
const state = vi.hoisted(() => ({ saves: {} as Record<string, { finished: boolean }>, notify: () => {} }));
vi.mock('@/lib/mini/storage', () => ({ initializeMini: async () => {}, loadMini: () => state.saves, subscribeMini: (fn: () => void) => { state.notify = fn; return () => {}; } }));
afterEach(() => { cleanup(); state.saves = {}; });
const day = '2026-12-14';
function open(wordCompleted = 0, huntDone = false) {
  setAppLanguage('sv');
  const props = { language: 'sv' as const, date: day, wordCompleted, huntDone, game: 'word' as const, onGame: vi.fn(), onRules: vi.fn() };
  const view = render(<GameMenu {...props} />);
  fireEvent.click(view.getByRole('button', { name: 'Meny' }));
  return { view, props };
}
const done = (view: ReturnType<typeof render>, name: string) => view.getByRole('button', { name: new RegExp(name) }).classList.contains('game-menu-done');
describe('Daily game menu status', () => {
  it('marks Word Puzzle only after all three words, including losses', () => {
    const { view, props } = open(2);
    expect(done(view, 'Mr.B. Word Puzzle')).toBe(false);
    view.rerender(<GameMenu {...props} wordCompleted={3} />);
    expect(done(view, 'Mr.B. Word Puzzle')).toBe(true);
  });
  it('marks a consumed Word Grid day independently of the selected game', () => {
    const { view, props } = open(0, true);
    expect(done(view, 'Mr.B. Word Grid')).toBe(true);
    expect(done(view, 'Mr.B. Word Puzzle')).toBe(false);
    view.rerender(<GameMenu {...props} huntDone={false} />);
    expect(done(view, 'Mr.B. Word Grid')).toBe(false);
  });
  it('uses only today’s solved crossword and updates after solving and day rollover', async () => {
    state.saves = { '2026-12-13': { finished: true }, [day]: { finished: false } };
    const { view, props } = open();
    expect(done(view, 'Mr.B. Mini Crossword')).toBe(false);
    act(() => { state.saves[day] = { finished: true }; state.notify(); });
    await waitFor(() => expect(done(view, 'Mr.B. Mini Crossword')).toBe(true));
    view.rerender(<GameMenu {...props} date="2026-12-15" />);
    await waitFor(() => expect(done(view, 'Mr.B. Mini Crossword')).toBe(false));
  });
});
