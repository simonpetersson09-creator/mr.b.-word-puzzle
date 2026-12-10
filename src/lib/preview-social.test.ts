import { describe, expect, it } from 'vitest';
import { previewFriends, previewFriendMonthlyBoard, previewMonthlyBoard, previewWinDistribution, previewCompletedRounds } from './preview-social';
import { completedDailyWords, statistics } from './ord/engine';
import { dailyHandicapChange, statisticsHandicaps } from './ord/handicap';

describe('preview social fixtures', () => {
  it('derives a consistent completed three-word day without saved player data', () => {
    const rounds = previewCompletedRounds('2026-12-06');
    expect(completedDailyWords(rounds, '2026-12-06')).toBe(3);
    expect(statistics(rounds, '2026-12-06')).toMatchObject({ played: 6, percentage: 100, longest: 2, distribution: [0, 1, 1, 2, 1, 1] });
    expect(statisticsHandicaps(rounds, '2026-12-06')).toMatchObject({ allTime: 0, month: 0 });
    expect(dailyHandicapChange(rounds, '2026-12-06')).toEqual({before: 1, after: 0, delta: -1});
  });
  it('shows distinct win counts for all six attempts', () => {
    expect(previewWinDistribution).toEqual([4, 7, 10, 12, 6, 2]);
  });
  it('fills the monthly top 20 with eligible, ranked test players', () => {
    const board = previewMonthlyBoard('2026-12');
    expect(board.month).toBe('2026-12');
    expect(board.leaders).toHaveLength(20);
    expect(new Set(board.leaders.map(entry => entry.name)).size).toBe(20);
    expect(board.leaders.every((entry, index) => entry.place === index + 1 && entry.played >= 1)).toBe(true);
    expect(board.leaders.some(entry => entry.played === 1 && entry.place !== null)).toBe(true);
    expect(board.leaders.every((entry, index) => index === 0 || entry.average >= (board.leaders[index - 1]?.average ?? Infinity))).toBe(true);
  });

  it('shows an own-month summary and a separate ranked friend board', () => {
    const world = previewMonthlyBoard('2026-12');
    const friends = previewFriendMonthlyBoard('2026-12');
    expect(world.self?.place).toBe(8);
    expect(world.leaders.filter(entry => entry.self)).toHaveLength(1);
    expect(friends.leaders).toHaveLength(4);
    expect(friends.self?.name).toBe('Spelare 1234 · Test');
    expect(friends.leaders.map(entry => entry.place)).toEqual([1, 2, 3, 4]);
  });

  it('shows several test friends with complete, partial and unplayed states', () => {
    const friends = previewFriends('2026-12-02');
    expect(friends).toHaveLength(6);
    expect(friends.map(friend => friend.completed)).toEqual([3, 3, 2, 3, 1, null]);
    expect(friends.every(friend => friend.id.startsWith('preview-') && friend.status === 'accepted')).toBe(true);
  });
});
