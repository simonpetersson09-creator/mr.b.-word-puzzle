import { useEffect, useRef, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { ChevronLeft, ChevronRight, Crown, Globe2, RefreshCw, Users } from 'lucide-react';
import { Button } from './ui/button';
import type { Language } from '@/lib/i18n/languages';
import { languages, languageFlags } from '@/lib/i18n/languages';
import { huntLanguages, huntSupported } from '@/lib/hunt/engine';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from './ui/select';
import { monthlyCopy } from '@/lib/i18n/monthly-copy';
import { monthlyFeatureCopy, monthlyYouCopy } from '@/lib/i18n/monthly-feature-copy';
import { friendCopy } from '@/lib/i18n/friends-copy';
import { flagFor } from '@/lib/ranking/country';
import { previousMonth } from '@/lib/ranking/monthly';
import { huntBoard, type HuntBoardData, type HuntEntry } from '@/lib/hunt/social';
import { previewMonthlyBoard, previewFriendMonthlyBoard } from '@/lib/preview-social';

// Visual fixtures reuse the existing preview players, never upload or persist results.
function previewBoard(month: string, scope: 'world' | 'friends'): HuntBoardData {
  const source = scope === 'world' ? previewMonthlyBoard(month) : previewFriendMonthlyBoard(month);
  const leaders: HuntEntry[] = source.leaders.map((row, index) => ({
    name: row.name, ...(row.country ? { country: row.country } : {}),
    played: 10, words: 210 - index * 6, average: 100 - index * 3, best: 120 - index * 3,
    today: 80 - index * 2, place: index + 1, self: row.self === true,
  }));
  return { month, leaders, self: leaders.find(row => row.self) ?? null };
}

export function HuntLeaderboard({ appLanguage, gameLanguage, date, open }: { appLanguage: Language; gameLanguage: Language; date: string; open: boolean }) {
  const [world, title, refresh, failed, loading, , position] = monthlyCopy[appLanguage];
  const worldFilter = appLanguage === 'sv' ? 'Världen' : appLanguage === 'en' ? 'World' : world;
  const [previous, next, noFriends] = monthlyFeatureCopy[appLanguage];
  const c = appLanguage === 'sv'
    ? { player: 'Spelare', games: 'Spel', avg: 'Snittpoäng', today: 'Idag', empty: 'Inga resultat ännu den här månaden.', appOnly: 'Topplistan visas i appen.' }
    : { player: 'Player', games: 'Games', avg: 'Average score', today: 'Today', empty: 'No results yet this month.', appOnly: 'The leaderboard is shown in the app.' };
  const current = date.slice(0, 7);
  const [month, setMonth] = useState(current);
  const [scope, setScope] = useState<'world' | 'friends'>('world');
  const [language, setLanguage] = useState<Language>(huntSupported(gameLanguage) ? gameLanguage : 'en');
  const [state, setState] = useState<{ key: string; board: HuntBoardData } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const [revision, setRevision] = useState(0);
  const cache = useRef(new Map<string, HuntBoardData>());
  const native = Capacitor.isNativePlatform();
  const preview = import.meta.env.DEV && !native;
  const key = `${scope}:${month}:${language}`;

  useEffect(() => { setMonth(current); }, [current]);
  useEffect(() => {
    if (!open || !native) return;
    let live = true;
    setBusy(true); setError(false);
    void huntBoard(month, date, scope, language).then(board => {
      if (!live) return;
      cache.current.set(key, board); setState({ key, board });
    }).catch(() => { if (live) setError(true); }).finally(() => { if (live) setBusy(false); });
    return () => { live = false; };
  }, [open, native, month, date, scope, key, revision, language]);

  const visible = preview ? previewBoard(month, scope) : state?.key === key ? state.board : cache.current.get(key);
  const rows = visible ? [...visible.leaders, ...(visible.self && !visible.leaders.some(row => row.self) ? [visible.self] : [])] : [];
  const self = visible?.self;
  const number = new Intl.NumberFormat(appLanguage === 'no' ? 'nb' : appLanguage, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const label = new Intl.DateTimeFormat(appLanguage === 'no' ? 'nb' : appLanguage, { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${month}-01T12:00:00Z`));
  const countryFlag = (country?: string | null) => country && /^[A-Z]{2}$/.test(country) && country !== 'ZZ' ? flagFor(country) : '🌐';
  const showToday = month === current;

  return <section className="monthly-leaderboard hunt-monthly">
    <section className="monthly-summary" aria-label={position}>
      <div className="monthly-summary-name"><span className="monthly-player-flag" aria-hidden="true">{countryFlag(self?.country)}</span><div><span>{position}</span><strong>{self?.name ?? '—'}</strong></div></div>
      <div className="monthly-summary-metrics"><div><strong>{self ? `#${self.place}` : '—'}</strong><span>{position}</span></div><div><strong>{self ? number.format(self.average) : '—'}</strong><span>{c.avg}</span></div><div><strong>{self?.played ?? 0}</strong><span>{c.games}</span></div></div>
    </section>
    <div className="monthly-heading">
      <div className="monthly-scope" aria-label={title}>
        <Button variant="ghost" aria-pressed={scope === 'world'} className={scope === 'world' ? 'active' : ''} onClick={() => setScope('world')}><Globe2 />{worldFilter}</Button>
        <Button variant="ghost" aria-pressed={scope === 'friends'} className={scope === 'friends' ? 'active' : ''} onClick={() => setScope('friends')}><Users />{friendCopy(appLanguage).friends}</Button>
      </div>
      <Button variant="ghost" disabled={busy} aria-label={refresh} title={refresh} onClick={() => setRevision(value => value + 1)}><RefreshCw className={busy ? 'friends-loading' : ''} /></Button>
    </div>
    <div className="monthly-navigation">
      <Button variant="ghost" disabled={month !== current} aria-label={previous} title={previous} onClick={() => setMonth(previousMonth(current))}><ChevronLeft /></Button><strong>{label}</strong>
      <Button variant="ghost" disabled={month === current} aria-label={next} title={next} onClick={() => setMonth(current)}><ChevronRight /></Button>
    </div>
    <Select value={language} onValueChange={value => { if (value in languages && huntSupported(value as Language)) setLanguage(value as Language); }}>
      <SelectTrigger aria-label={appLanguage === 'sv' ? 'Spelspråk' : 'Game language'} className="hunt-ranking-language"><SelectValue /></SelectTrigger>
      <SelectContent>{huntLanguages.map(lang => <SelectItem key={lang} value={lang}>{languageFlags[lang]} {languages[lang]}</SelectItem>)}</SelectContent>
    </Select>
    {error && <p className="privacy-error" role="alert">{failed}</p>}
    {!native && !preview && <p className="monthly-note">{c.appOnly}</p>}
    {!visible && busy && <p className="monthly-note" role="status">{loading}</p>}
    {visible && !rows.length && <p className="monthly-note monthly-empty">{scope === 'friends' ? noFriends : c.empty}</p>}
    {!!rows.length && <><div className={`monthly-list-heading${showToday ? ' monthly-list-heading-today' : ''}`}><span>#</span><span>{c.player}</span>{showToday && <span>{c.today}</span>}<span>{c.games}</span><span>{appLanguage === 'sv' ? 'Ord' : 'Words'}</span><span>{c.avg}</span></div>
      <ol className={`monthly-list${showToday ? ' monthly-list-today' : ''}`} aria-label={title}>{rows.map((row, index) => <li key={`${row.name}-${row.place}-${index}`} className={row.self ? 'monthly-self' : ''}>
        <span className="monthly-place">{row.place >= 1 && row.place <= 3 ? ['🥇', '🥈', '🥉'][row.place - 1] : row.place}</span><span className="monthly-player-flag" aria-hidden="true">{countryFlag(row.country)}</span>
        <div><span className="monthly-player-name"><strong>{row.name}{row.self ? ` (${monthlyYouCopy[appLanguage]})` : ''}</strong>{row.place === 1 && <Crown className="monthly-friend-leader" aria-hidden="true" />}</span></div>
        {showToday && <span className="monthly-today-count">{row.today ?? '—'}</span>}<span className="monthly-word-count">{row.played}</span><span className="monthly-word-count">{row.words}</span><strong className="monthly-hcp">{number.format(row.average)}</strong>
      </li>)}</ol>
    </>}
  </section>;
}