import { useEffect, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight, Crown, Globe2, RefreshCw, Users } from 'lucide-react';
import { Button } from './ui/button';
import { playerDisplayName } from '@/lib/i18n/player-copy';
import { useTranslation } from '@/lib/i18n';
import { monthlyBoard, currentMonth, previousMonth, canViewPreviousMonth, isPlayerNameTakenError, isOwnMonthlyEntry, type MonthlyBoard, type MonthlyScope } from '@/lib/ranking/monthly';
import { playerNameTakenCopy } from '@/lib/i18n/player-name-error-copy';
import { completedDailyWords, DAILY_WORDS, type Save } from '@/lib/ord/engine';
import { monthlyCopy, monthlyLeaderCopy } from '@/lib/i18n/monthly-copy';
import { monthlyFeatureCopy, monthlyYouCopy } from '@/lib/i18n/monthly-feature-copy';
import { friendCopy } from '@/lib/i18n/friends-copy';
import { MONTHLY_BOARD_EVENT, readMonthlyCache } from '@/lib/ranking/monthly-cache';
import { readMonthlyPlaceChange, recordMonthlyPlace } from '@/lib/ranking/monthly-trend';
import { previewFriendMonthlyBoard, previewMonthlyBoard } from '@/lib/preview-social';
import { flagFor } from '@/lib/ranking/country';
import { statisticsCopy, monthlyPlayedCopy } from '@/lib/i18n/statistics-copy';

function countryFlag(country?: string) { return country && /^[A-Z]{2}$/.test(country) && country !== 'ZZ' ? flagFor(country) : '🌐'; }
type BoardState = {key: string; board: MonthlyBoard} | null;
type BoardEvent = CustomEvent<{board: MonthlyBoard; scope: MonthlyScope}>;

export function MonthlyLeaderboard({save, day, open}: {save: Save; day: string; open: boolean}) {
  const {language, t} = useTranslation();
  const [world, title, refresh, failed, loading, , position] = monthlyCopy[language];
  const played = monthlyPlayedCopy[language];
  const [previous, next, noFriends] = monthlyFeatureCopy[language];
  const [, monthHcpLabel, playerLabel] = statisticsCopy[language];
  const current = currentMonth(day);
  const earliest = previousMonth(current);
  const [month, setMonth] = useState(current);
  const [scope, setScope] = useState<MonthlyScope>('world');
  const key = `${scope}:${month}`;
  const [state, setState] = useState<BoardState>(() => {
    const board = readMonthlyCache(current, 'world');
    return board ? {key: `world:${current}`, board} : null;
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<'generic' | 'taken' | null>(null);
  const [trend, setTrend] = useState<number | null>(null);
  const name = playerDisplayName(save.settings, language);
  const auto = Capacitor.isNativePlatform() ? 'join' : 'sync';
  const preview = import.meta.env.DEV && !Capacitor.isNativePlatform();

  useEffect(() => {
    if (!open) return;
    let live = true;
    setBusy(true);
    setError(null);
    const action = month === current ? auto : 'list';
    void monthlyBoard(month, save, day, action, name, scope).then(value => {
      if (live) setState({key, board: value});
    }).catch(reason => {
      if (live) setError(isPlayerNameTakenError(reason) ? 'taken' : 'generic');
    }).finally(() => {
      if (live) setBusy(false);
    });
    return () => { live = false; };
  }, [open, month, current, save, day, auto, name, scope, key]);

  // Background result sync updates this open page in place; the old list remains until fresh data arrives.
  useEffect(() => {
    function update(event: Event) {
      const {board, scope: updatedScope} = (event as BoardEvent).detail;
      if (updatedScope === scope && board.month === month) setState({key: `${scope}:${month}`, board});
    }
    window.addEventListener(MONTHLY_BOARD_EVENT, update);
    return () => window.removeEventListener(MONTHLY_BOARD_EVENT, update);
  }, [month, scope]);

  async function act() {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      const value = await monthlyBoard(month, save, day, month === current ? auto : 'list', name, scope);
      setState({key, board: value});
    } catch (reason) { setError(isPlayerNameTakenError(reason) ? 'taken' : 'generic'); }
    finally { setBusy(false); }
  }

  const visible = preview
    ? scope === 'friends' ? previewFriendMonthlyBoard(month) : previewMonthlyBoard(month)
    : state?.key === key ? state.board : readMonthlyCache(month, scope);
  const selfPlace = visible?.self?.place ?? null;
  useEffect(() => {
    if (preview || month !== current || !selfPlace) { setTrend(null); return; }
    let live = true;
    setTrend(readMonthlyPlaceChange(scope, month, day, selfPlace));
    void recordMonthlyPlace(scope, month, day, selfPlace).then(delta => { if (live) setTrend(delta); });
    return () => { live = false; };
  }, [preview, month, current, scope, day, selfPlace]);

  const number = new Intl.NumberFormat(language === 'no' ? 'nb' : language, {minimumFractionDigits: 2, maximumFractionDigits: 2});
  const label = new Intl.DateTimeFormat(language === 'no' ? 'nb' : language, {month: 'long', year: 'numeric', timeZone: 'UTC'}).format(new Date(`${month}-01T12:00:00Z`));
  // Today's word counts only mean something for the month being played.
  const showToday = month === current;
  const todayHeading = t('todayWords');
  return <section className="monthly-leaderboard">
    {visible?.joined && <section className="monthly-summary" aria-label={position}>
      <div className="monthly-summary-name"><span className="monthly-player-flag" aria-hidden="true">{countryFlag(visible.self?.country ?? visible.country)}</span><div><span>{position}</span><strong>{visible.self?.name || visible.name}</strong></div>{trend !== null && trend !== 0 && <span className={`monthly-trend ${trend > 0 ? 'up' : 'down'}`} aria-label={`${position}: ${trend > 0 ? '+' : ''}${trend}`} title={`${position}: ${trend > 0 ? '+' : ''}${trend}`}>{trend > 0 ? <ArrowUp /> : <ArrowDown />}{Math.abs(trend)}</span>}</div>
      <div className="monthly-summary-metrics"><div><strong>{visible.self?.place ? `#${visible.self.place}` : '—'}</strong><span>{position}</span></div><div><strong>{visible.self ? number.format(visible.self.average) : '—'}</strong><span>Ø</span></div><div><strong>{visible.self?.played ?? 0}</strong><span>{played}</span></div></div>
    </section>}
    <div className="monthly-today"><span>{t('todayWords')}</span><strong>{completedDailyWords(save.rounds, day)}/{DAILY_WORDS}</strong></div>
    <div className="monthly-heading">
      <div className="monthly-scope" aria-label={title}>
        <Button variant="ghost" aria-pressed={scope === 'world'} className={scope === 'world' ? 'active' : ''} onClick={() => setScope('world')}><Globe2 />{world}</Button>
        <Button variant="ghost" aria-pressed={scope === 'friends'} className={scope === 'friends' ? 'active' : ''} onClick={() => setScope('friends')}><Users />{friendCopy(language).friends}</Button>
      </div>
      <Button variant="ghost" disabled={busy} aria-label={refresh} title={refresh} onClick={() => void act()}><RefreshCw className={busy ? 'friends-loading' : ''} /></Button>
    </div>
    <div className="monthly-navigation">
      <Button variant="ghost" disabled={!canViewPreviousMonth(month, current)} aria-label={previous} title={previous} onClick={() => { if (canViewPreviousMonth(month, current)) setMonth(earliest); }}><ChevronLeft /></Button>
      <strong>{label}</strong>
      <Button variant="ghost" disabled={month === current} aria-label={next} title={next} onClick={() => setMonth(current)}><ChevronRight /></Button>
    </div>
    {error && <p role="alert" className="privacy-error">{error === 'taken' ? playerNameTakenCopy[language] : failed}</p>}
    {!visible && busy && <p className="monthly-note" role="status">{loading}</p>}
    {!!visible?.leaders.length && <><div className={`monthly-list-heading${showToday ? ' monthly-list-heading-today' : ''}`}><span aria-label={position}>#</span><span>{playerLabel}</span>{showToday && <span>{todayHeading}</span>}<span>{played}</span><span>{monthHcpLabel}</span></div><ol className={`monthly-list${showToday ? ' monthly-list-today' : ''}`} aria-label={title}>{visible.leaders.map((entry, i) => <li key={`${entry.name}-${entry.place}-${i}`} className={isOwnMonthlyEntry(entry) ? 'monthly-self' : ''}><span className="monthly-place">{entry.place && entry.place <= 3 ? ['🥇', '🥈', '🥉'][entry.place - 1] : entry.place}</span><span className="monthly-player-flag" aria-hidden="true">{countryFlag(entry.country)}</span><div><span className="monthly-player-name"><strong>{entry.name}{isOwnMonthlyEntry(entry) ? ` (${monthlyYouCopy[language]})` : ''}</strong>{entry.place === 1 && (scope === 'world' ? <span className="monthly-world-best"><Crown aria-hidden="true" />{monthlyLeaderCopy[language]}</span> : <Crown className="monthly-friend-leader" aria-hidden="true" />)}</span></div>{showToday && <span className="monthly-today-count" aria-label={`${todayHeading}: ${entry.today ?? 0}`}>{entry.today ?? 0}</span>}<span className="monthly-word-count" aria-label={`${entry.played} ${played}`}>{entry.played}</span><strong className="monthly-hcp" aria-label={`${monthHcpLabel}: ${number.format(entry.average)}`}>{number.format(entry.average)}</strong></li>)}</ol></>}
    {visible && scope === 'friends' && !visible.leaders.length && <p className="monthly-note monthly-empty">{noFriends}</p>}
  </section>;
}
