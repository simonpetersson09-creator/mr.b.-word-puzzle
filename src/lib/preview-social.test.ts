import { describe, expect, it } from 'vitest';
import { previewFriends, previewFriendMonthlyBoard, previewMonthlyBoard, previewWinDistribution } from './preview-social';

describe('preview social fixtures', () => {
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
    expect(friends).toHaveLength(4);
    expect(friends.map(friend => friend.completed)).toEqual([3, 3, 2, null]);
    expect(friends.every(friend => friend.id.startsWith('preview-') && friend.status === 'accepted')).toBe(true);
  });
});
