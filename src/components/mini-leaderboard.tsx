import { useEffect, useRef, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { ChevronLeft, ChevronRight, Crown, Globe2, RefreshCw, Users } from 'lucide-react';
import { Button } from './ui/button';
import type { Language } from '@/lib/i18n/languages';
import { miniTime } from '@/lib/mini/engine';
import { miniRankingCopy } from '@/lib/mini/ranking-copy';
import { huntCopy } from '@/lib/i18n/hunt-copy';
import { monthlyCopy } from '@/lib/i18n/monthly-copy';
import { monthlyFeatureCopy, monthlyYouCopy } from '@/lib/i18n/monthly-feature-copy';
import { friendCopy } from '@/lib/i18n/friends-copy';
import { flagFor } from '@/lib/ranking/country';
import { previousMonth } from '@/lib/ranking/monthly';
import { miniBoard, syncMiniResults, type MiniBoardData, type MiniEntry } from '@/lib/mini/social';
import { previewMonthlyBoard, previewFriendMonthlyBoard } from '@/lib/preview-social';

// Visual fixtures reuse the existing preview players, never upload or persist results.
function previewBoard(month: string, scope: 'world' | 'friends'): MiniBoardData {
  const source = scope === 'world' ? previewMonthlyBoard(month) : previewFriendMonthlyBoard(month);
  const leaders: MiniEntry[] = source.leaders.map((row, index) => ({
    name: row.name, ...(row.country ? { country: row.country } : {}),
    played: 10 - Math.floor(index / 3), average: 75 + index * 12,
    place: index + 1, self: row.self === true,
  }));
  return { month, leaders, self: leaders.find(row => row.self) ?? null };
}

export function MiniLeaderboard({ appLanguage, gameLanguage, date, open }: { appLanguage: Language; gameLanguage: Language; date: string; open: boolean }) {
  const [, title, refresh, failed, loading, , position] = monthlyCopy[appLanguage];
  const c = huntCopy(appLanguage);
  const text = miniRankingCopy(appLanguage);
  const [previous, next, noFriends] = monthlyFeatureCopy[appLanguage];
  const current = date.slice(0, 7);
  const [month, setMonth] = useState(current);
  const [scope, setScope] = useState<'world' | 'friends'>('world');
  const language = gameLanguage;
  const [state, setState] = useState<{ key: string; board: MiniBoardData } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const [revision, setRevision] = useState(0);
  const cache = useRef(new Map<string, MiniBoardData>());
  const native = Capacitor.isNativePlatform();
  const preview = import.meta.env.DEV && !native;
  const key = `${scope}:${month}:${language}`;

  useEffect(() => { setMonth(current); }, [current]);
  useEffect(() => {
    if (!open || !native) return;
    let live = true;
    setBusy(true); setError(false);
    void syncMiniResults().then(() => miniBoard(month, date, scope, language)).then(board => {
      if (!live) return;
      cache.current.set(key, board); setState({ key, board });
    }).catch(() => { if (live) setError(true); }).finally(() => { if (live) setBusy(false); });
    return () => { live = false; };
  }, [open, native, month, date, scope, key, revision, language]);

  const visible = preview ? previewBoard(month, scope) : state?.key === key ? state.board : cache.current.get(key);
  const rows = visible ? [...visible.leaders, ...(visible.self && !visible.leaders.some(row => row.self) ? [visible.self] : [])] : [];
  const self = visible?.self;
  const label = new Intl.DateTimeFormat(appLanguage === 'no' ? 'nb' : appLanguage, { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${month}-01T12:00:00Z`));
  const countryFlag = (country?: string | null) => country && /^[A-Z]{2}$/.test(country) && country !== 'ZZ' ? flagFor(country) : '🌐';

  return <section className="monthly-leaderboard mini-monthly">
    <section className="monthly-summary" aria-label={position}>
      <div className="monthly-summary-name"><span className="monthly-player-flag" aria-hidden="true">{countryFlag(self?.country)}</span><div><span>{position}</span><strong>{self?.name ?? '—'}</strong></div></div>
      <div className="monthly-summary-metrics"><div><strong>{self ? `#${self.place}` : '—'}</strong><span>{position}</span></div><div><strong>{self ? miniTime(self.average) : '—'}</strong><span>{text.average}</span></div><div><strong>{self?.played ?? 0}</strong><span>{text.solved}</span></div></div>
    </section>
    <div className="monthly-heading">
      <div className="monthly-scope" aria-label={title}>
        <Button variant="ghost" aria-pressed={scope === 'world'} className={scope === 'world' ? 'active' : ''} onClick={() => setScope('world')}><Globe2 />{c.world}</Button>
        <Button variant="ghost" aria-pressed={scope === 'friends'} className={scope === 'friends' ? 'active' : ''} onClick={() => setScope('friends')}><Users />{friendCopy(appLanguage).friends}</Button>
      </div>
      <Button variant="ghost" disabled={busy} aria-label={refresh} title={refresh} onClick={() => setRevision(value => value + 1)}><RefreshCw className={busy ? 'friends-loading' : ''} /></Button>
    </div>
    <div className="monthly-navigation">
      <Button variant="ghost" disabled={month !== current} aria-label={previous} title={previous} onClick={() => setMonth(previousMonth(current))}><ChevronLeft /></Button><strong>{label}</strong>
      <Button variant="ghost" disabled={month === current} aria-label={next} title={next} onClick={() => setMonth(current)}><ChevronRight /></Button>
    </div>
    {error && <p className="privacy-error" role="alert">{failed}</p>}
    {!native && !preview && <p className="monthly-note">{c.appOnly}</p>}
    {!visible && busy && <p className="monthly-note" role="status">{loading}</p>}
    {visible && !rows.length && <p className="monthly-note monthly-empty">{scope === 'friends' ? noFriends : text.empty}</p>}
    <p className="monthly-note">{text.withoutHelp}</p>
    {!!rows.length && <><div className="monthly-list-heading"><span>#</span><span>{c.player}</span><span>{text.solved}</span><span>{text.average}</span></div>
      <ol className="monthly-list" aria-label={title}>{rows.map((row, index) => <li key={`${row.name}-${row.place}-${index}`} className={row.self ? 'monthly-self' : ''}>
        <span className="monthly-place">{row.place >= 1 && row.place <= 3 ? ['🥇', '🥈', '🥉'][row.place - 1] : row.place}</span><span className="monthly-player-flag" aria-hidden="true">{countryFlag(row.country)}</span>
        <div><span className="monthly-player-name"><strong>{row.name}{row.self ? ` (${monthlyYouCopy[appLanguage]})` : ''}</strong>{row.place === 1 && <Crown className="monthly-friend-leader" aria-hidden="true" />}</span></div>
        <span className="monthly-word-count">{row.played}</span><strong className="monthly-hcp">{miniTime(row.average)}</strong>
      </li>)}</ol>
    </>}
  </section>;
}