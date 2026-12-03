import type { Friend, FriendsState } from './friends';

export interface FriendNotice { key: string; kind: 'incoming' | 'accepted'; person: Friend }
export function friendNotices(previous: FriendsState | null, current: FriendsState, seen: ReadonlySet<string>): FriendNotice[] {
  return current.people.flatMap(person => {
    const before = previous?.people.find(friend => friend.id === person.id);
    const kind = person.status === 'pending' && person.incoming ? 'incoming'
      : person.status === 'accepted' && before?.status === 'pending' && !before.incoming ? 'accepted' : null;
    if (!kind || seen.has(`${kind}:${person.id}`)) return [];
    return [{key: `${kind}:${person.id}`, kind, person}];
  });
}
const listeners = new Set<(state: FriendsState) => void>();
export function publishFriends(state: FriendsState) { for (const listener of listeners) listener(state); }
export function onFriendsUpdate(listener: (state: FriendsState) => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}