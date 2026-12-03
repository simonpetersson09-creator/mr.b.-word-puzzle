import { useEffect, useRef, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { UserCheck, UserPlus, Users } from 'lucide-react';
import { Button } from './ui/button';
import { GameDialog } from './ui/game-dialog';
import { cachedFriends, friendsAction, type FriendsState } from '@/lib/friends';
import { friendNotices, onFriendsUpdate, type FriendNotice } from '@/lib/friend-notifications';
import { useTranslation } from '@/lib/i18n';
import { friendCopy } from '@/lib/i18n/friends-copy';
import { friendAcceptedCopy } from '@/lib/i18n/friend-notice-copy';
import { installOpeningListener } from '@/lib/native/opening';
import { isAdFlowBusy } from '@/lib/native/interstitial';

const KEY = 'mrb-word-puzzle:friend-notices-v1';
async function readSeen(): Promise<string[]> {
  try {
    const raw = Capacitor.isNativePlatform()
      ? (await (await import('@capacitor/preferences')).Preferences.get({key:KEY})).value
      : localStorage.getItem(KEY);
    const parsed: unknown = JSON.parse(raw ?? '[]');
    return Array.isArray(parsed) ? parsed.filter((key): key is string => typeof key === 'string') : [];
  } catch { return []; }
}
async function writeSeen(keys: string[]) {
  try {
    const value = JSON.stringify(keys);
    if (Capacitor.isNativePlatform()) await (await import('@capacitor/preferences')).Preferences.set({key:KEY,value});
    else localStorage.setItem(KEY,value);
  } catch { /* Notification receipts must never block the game. */ }
}

export function FriendNotifications({ enabled, blocked, openFriends, onActiveChange }: {
  enabled: boolean; blocked: boolean; openFriends: () => void; onActiveChange: (active: boolean) => void;
}) {
  const {language,t} = useTranslation();
  const text = friendCopy(language);
  const [queue,setQueue] = useState<FriendNotice[]>([]);
  const [foreground,setForeground] = useState(true);
  const seen = useRef(new Set<string>());
  const writes = useRef(Promise.resolve());
  useEffect(() => {
    if (!enabled) return;
    let live = true, initialized = false, running = false, nativeActive = true;
    let previous: FriendsState | null = null;
    const waiting: FriendsState[] = [];
    function receive(state: FriendsState) {
      if (!live) return;
      if (!initialized) { waiting.push(state); return; }
      const notices = friendNotices(previous,state,seen.current);
      previous = state;
      setQueue(current => {
        const retained = current.filter(notice => state.people.some(person => person.id === notice.person.id &&
          (notice.kind === 'incoming' ? person.status === 'pending' && person.incoming : person.status === 'accepted')));
        return [...retained,...notices.filter(notice => !retained.some(item => item.key === notice.key))];
      });
    }
    const unsubscribe = onFriendsUpdate(receive);
    async function refresh() {
      if (!initialized || !live || running || !nativeActive || document.hidden || navigator.onLine === false) return;
      running = true;
      try { await friendsAction('list'); } catch { /* Retry quietly on the next foreground refresh. */ }
      finally { running = false; }
    }
    void Promise.all([cachedFriends(),readSeen()]).then(([cached,keys]) => {
      if (!live) return;
      previous = cached; seen.current = new Set(keys); initialized = true;
      if (cached) receive(cached);
      for (const state of waiting) receive(state);
      void refresh();
    });
    const tick = () => {setForeground(nativeActive && !document.hidden && !isAdFlowBusy());};
    const interval = setInterval(() => void refresh(),15000);
    const display = setInterval(tick,1000);
    const opening = installOpeningListener(() => {nativeActive=true;tick();void refresh();},() => {nativeActive=false;tick();});
    const visibility = () => {tick();void refresh();};
    window.addEventListener('online',refresh);
    document.addEventListener('visibilitychange',visibility);
    return () => {live=false;unsubscribe();opening();clearInterval(interval);clearInterval(display);window.removeEventListener('online',refresh);document.removeEventListener('visibilitychange',visibility);};
  },[enabled]);
  const notice = queue[0];
  const active = enabled && !blocked && foreground && !!notice && !isAdFlowBusy();
  useEffect(() => {onActiveChange(active);return () => onActiveChange(false);},[active,onActiveChange]);
  function dismiss() {
    if (!notice) return;
    seen.current.add(notice.key);
    const keys = [...seen.current];
    writes.current = writes.current.then(() => writeSeen(keys));
    setQueue(current => current.filter(item => item.key !== notice.key));
  }
  const message = notice?.kind === 'accepted' ? friendAcceptedCopy(language) : text.incoming;
  return <GameDialog open={active} onClose={dismiss} title={text.friends} description={message} className="friend-notice" overlayClassName="friend-notice-overlay">
    {notice && <div className="friend-notice-body">
      {notice.kind === 'incoming' ? <UserPlus aria-hidden="true" /> : <UserCheck aria-hidden="true" />}
      <h2>{notice.person.name}</h2><p>{message}</p>
      <Button onClick={() => {dismiss();openFriends();}}><Users />{text.friends}</Button>
      <Button variant="ghost" onClick={dismiss}>{t('close')}</Button>
    </div>}
  </GameDialog>;
}