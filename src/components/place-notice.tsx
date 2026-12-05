import { useEffect, useRef, useState } from 'react';
import { Trophy } from 'lucide-react';
import { Button } from './ui/button';
import { GameDialog } from './ui/game-dialog';
import { MONTHLY_BOARD_EVENT } from '@/lib/ranking/monthly-cache';
import type { MonthlyBoard, MonthlyScope } from '@/lib/ranking/monthly';
import { placeDrop, readPlaceBaseline, writePlaceBaseline, type PlaceBaseline } from '@/lib/ranking/place-notice';
import { installOpeningListener } from '@/lib/native/opening';
import { isAdFlowBusy } from '@/lib/native/interstitial';
import { useTranslation } from '@/lib/i18n';
import { placeNoticeCopy } from '@/lib/i18n/place-notice-copy';

/** Centered notice, like Mr.B. Yatzy, when another player has passed you in this month's world leaderboard. */
export function PlaceNotice({ enabled, blocked, refresh, show }: { enabled: boolean; blocked: boolean; refresh: () => Promise<unknown>; show: () => void }) {
  const { language } = useTranslation();
  const text = placeNoticeCopy(language);
  const [dropped, setDropped] = useState<number | null>(null);
  const refreshRef = useRef(refresh);
  useEffect(() => { refreshRef.current = refresh; }, [refresh]);
  useEffect(() => {
    if (!enabled) return;
    let live = true, baseline: PlaceBaseline | null = null, ready = false, running = false;
    const waiting: MonthlyBoard[] = [];
    let writes = Promise.resolve();
    function receive(board: MonthlyBoard) {
      if (!ready) { waiting.push(board); return; }
      const result = placeDrop(baseline, board);
      if (result.next && result.next !== baseline) { baseline = result.next; const saved = result.next; writes = writes.then(() => writePlaceBaseline(saved)); }
      if (result.dropped !== null && live) setDropped(result.dropped);
    }
    const onBoard = (event: Event) => {
      const detail = (event as CustomEvent<{ board: MonthlyBoard; scope: MonthlyScope }>).detail;
      if (detail?.scope === 'world' && detail.board) receive(detail.board);
    };
    window.addEventListener(MONTHLY_BOARD_EVENT, onBoard);
    async function poll() {
      if (!live || !ready || running || document.hidden || navigator.onLine === false) return;
      running = true;
      try { await refreshRef.current(); } catch { /* Retry quietly later. */ } finally { running = false; }
    }
    void readPlaceBaseline().then(value => {
      if (!live) return;
      baseline = value; ready = true;
      for (const board of waiting.splice(0)) receive(board);
      void poll();
    });
    const interval = setInterval(() => void poll(), 60000);
    const opening = installOpeningListener(() => void poll(), () => {});
    return () => { live = false; window.removeEventListener(MONTHLY_BOARD_EVENT, onBoard); clearInterval(interval); opening(); };
  }, [enabled]);
  const open = enabled && !blocked && dropped !== null && !isAdFlowBusy();
  const message = text.dropped.replace('{place}', String(dropped ?? ''));
  const close = () => setDropped(null);
  return <GameDialog open={open} onClose={close} title={message} description={message} className="friend-notice place-notice" overlayClassName="friend-notice-overlay">
    {dropped !== null && <div className="place-notice-body">
      <span className="place-notice-icon"><Trophy aria-hidden="true" /></span>
      <h2>{message}</h2>
      <div className="place-notice-actions">
        <Button variant="outline" onClick={close}>{text.ok}</Button>
        <Button onClick={() => { close(); show(); }}>{text.show}</Button>
      </div>
    </div>}
  </GameDialog>;
}
