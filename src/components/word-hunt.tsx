import { useEffect, useMemo, useRef, useState } from 'react';
import { RotateCw, Play, ChevronDown, Check, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { GameDialog } from '@/components/ui/game-dialog';
import type { Language } from '@/lib/i18n/languages';
import { huntScore, HUNT_SECONDS, loadHunt, loadHuntWords, pathWord, remaining, rotateIndex, saveHunt, validPath, wordPoints, BONUS_POINTS, type HuntSave, countsInStats } from '@/lib/hunt/engine';
import { playableDailyBoard } from '@/lib/hunt/playable-board';
import { playableHuntWords } from '@/lib/hunt/word-policy';
import { huntLetters } from '@/lib/hunt/graphemes';
import { dailyAds, initializeAds } from '@/lib/native/interstitial';
import mrB from '@/assets/mr-b.png';
import { HuntLeaderboard } from './hunt-leaderboard';
import { monthlyCopy } from '@/lib/i18n/monthly-copy';
import { Capacitor } from '@capacitor/core';
import { resetPreviewHunt } from '@/lib/hunt/preview';
import { extendHuntPath, huntTileAt } from '@/lib/hunt/selection';
import { savedHuntScore, huntStatistics } from '@/lib/hunt/statistics';

const sv = { title: 'Mr.B. Ordjakt', intro: 'Hitta så många ord du kan på 2 minuter. Dra över bokstäver som ligger bredvid varandra. Varje ord måste innehålla den orange bokstaven och ha minst 3 bokstäver.', start: 'Starta', giveUp: 'Ge upp', confirmTitle: 'Vill du ge upp?', confirmText: 'Dagens ordjakt avslutas och räknas inte i statistiken. Du kan inte spela igen förrän 03.00.', confirmYes: 'Ja, ge upp', confirmNo: 'Fortsätt spela', rotate: 'Vrid', done: 'Dagens ordjakt', points: 'poäng', found: 'Dina ord', missed: 'Ord du missade', again: 'Ny ordjakt klockan 03.00 · lokal tid', unsupported: 'Ordjakt finns inte på ditt spelspråk ännu.', loading: 'Laddar…', already: 'Redan hittat', bad: 'Inte i ordlistan', needGold: 'Måste innehålla orange bokstaven', short: 'Minst 3 bokstäver', close: 'Stäng', of: 'av', words: 'ord', bonus: 'Dagens långa ord', bonusFound: 'Dagens långa ord!', letters: 'bokstäver', intro2: 'Dagens långa ord ger 10 extrapoäng.', stats: 'Statistik', played: 'spelade', best: 'bästa', streak: 'svit', average: 'Snittpoäng', bestScore: 'Bästa poäng', notPlayed: 'Inte spelat idag', ready: 'Redo för dagens ordjakt?', oneADay: '1 spel per dag · 2 minuter', history: 'Senaste 7 dagarna', wordsFound: 'ord', timeLeft: 'Tid kvar', foundCount: 'Hittade ord' };
const copy: Partial<Record<Language, typeof sv>> = { sv, en: { title: 'Mr.B. Ordjakt', intro: 'Find as many words as you can in 2 minutes. Swipe across neighbouring letters. Every word must contain the orange letter and have at least 3 letters.', start: 'Start', giveUp: 'Give up', confirmTitle: 'Give up?', confirmText: "Today's word hunt ends and won't count in your statistics. You can't play again until 03:00.", confirmYes: 'Yes, give up', confirmNo: 'Keep playing', rotate: 'Rotate', done: "Today's word hunt", points: 'points', found: 'Your words', missed: 'Words you missed', again: 'New word hunt at 03:00 · local time', unsupported: 'Word Hunt is not available in your game language yet.', loading: 'Loading…', already: 'Already found', bad: 'Not in word list', needGold: 'Must contain the orange letter', short: 'At least 3 letters', close: 'Close', of: 'of', words: 'words', bonus: "Today's long word", bonusFound: "Today's long word!", letters: 'letters', intro2: "Today's long word gives 10 bonus points.", stats: 'Statistics', played: 'played', best: 'best', streak: 'streak', average: 'Average score', bestScore: 'Best score', notPlayed: 'Not played today', ready: "Ready for today's word hunt?", oneADay: '1 game a day · 2 minutes', history: 'Last 7 days', wordsFound: 'words', timeLeft: 'Time left', foundCount: 'Words found' } };
export const huntCopy = (l: Language) => copy[l] ?? copy.en ?? sv;
const adKey = (date: string) => `hunt:${date}`;

export function useHuntBoard(date: string, language: Language) {
  const [save, setSave] = useState<HuntSave | null>(() => loadHunt()[date] ?? null);
  useEffect(() => { setSave(loadHunt()[date] ?? null); }, [date]);
  const lang = save?.language ?? language;
  const [scheduleWords, setScheduleWords] = useState<Set<string> | null | undefined>(undefined);
  useEffect(() => { let live = true; setScheduleWords(undefined); loadHuntWords(lang).then(w => live && setScheduleWords(w)); return () => { live = false; }; }, [lang]);
  const words = useMemo(() => scheduleWords ? playableHuntWords(scheduleWords, lang) : scheduleWords, [scheduleWords, lang]);
  const daily = useMemo(() => scheduleWords ? playableDailyBoard(date, lang, scheduleWords) : null, [scheduleWords, date, lang]);
  const canReplay = import.meta.env.DEV && !Capacitor.isNativePlatform();
  const replay = () => {
    if (!resetPreviewHunt(date, import.meta.env.DEV, Capacitor.isNativePlatform())) return false;
    setSave(null);
    return true;
  };
  return { save, setSave, words, daily, lang, canReplay, replay };
}
export type HuntBoard = ReturnType<typeof useHuntBoard>;

/** Game page for Ordjakt; responsive four-by-four board, start popup over a hidden board, ad before the result. */
export function WordHunt({ appLanguage, hunt, date, onFinished }: { appLanguage: Language; hunt: HuntBoard; date: string; onFinished: () => void }) {
  const c = huntCopy(appLanguage); const { save, setSave, words, daily } = hunt;
  const latestSave = useRef(save);
  latestSave.current = save;
  const [left, setLeft] = useState(HUNT_SECONDS);
  const [path, setPath] = useState<number[]>([]);
  const [rot, setRot] = useState(0);
  const [flash, setFlash] = useState<{ text: string; ok: boolean } | null>(null);
  const dragging = useRef(false); const ending = useRef(false);
  const grid = useRef<HTMLDivElement>(null);
  const dragPath = useRef<number[]>([]);
  const pointer = useRef<number | null>(null);
  const playing = !!save && !save.finished;
  useEffect(() => {
    if (save) return;
    setLeft(HUNT_SECONDS); setPath([]); setRot(0); setFlash(null);
    dragging.current = false; ending.current = false;
    dragPath.current = []; pointer.current = null;
  }, [save]);

  const [confirmGiveUp, setConfirmGiveUp] = useState(false);
  const finish = (s: HuntSave, gaveUp = false) => {
    if (ending.current) return; ending.current = true; setConfirmGiveUp(false);
    const f = { ...s, finished: true, ...(gaveUp ? { gaveUp: true } : {}) }; saveHunt(f); setSave(f); setPath([]);
    dragging.current = false; dragPath.current = []; pointer.current = null;
    void dailyAds.afterResult(adKey(f.date), true).finally(() => { ending.current = false; onFinished(); });
  };
  useEffect(() => { if (!playing || !save) return; void initializeAds().then(() => dailyAds.preload(adKey(save.date), 1));
    const tick = () => {
      const current = latestSave.current;
      if (!current || current.finished) return;
      const r = remaining(current); setLeft(r); if (r <= 0) finish(current);
    }; tick(); const id = setInterval(tick, 250); return () => clearInterval(id); }, [playing, save?.startedAt]);

  const start = () => { if (!daily) return; const s: HuntSave = { date, language: hunt.lang, startedAt: Date.now(), found: [], finished: false, bonus: daily.bonus }; saveHunt(s); setSave(s); };
  const show = (text: string, ok: boolean) => { setFlash({ text, ok }); setTimeout(() => setFlash(f => f?.text === text ? null : f), 1800); };
  const submit = (p: number[]) => {
    setPath([]); if (!daily || !save || !words || !playing || p.length === 0) return;
    if (p.length < 3) { if (p.length > 1) show(c.short, false); return; }
    if (!validPath(p, daily.gold)) { show(c.needGold, false); return; }
    const w = pathWord(daily.board, p);
    if (save.found.includes(w)) { show(c.already, false); return; }
    if (!words.has(w)) { show(c.bad, false); return; }
    const s = { ...save, found: [...save.found, w] }; saveHunt(s); setSave(s);
    show(`${w} +${wordPoints(w) + (w === daily.bonus ? BONUS_POINTS : 0)}`, true);
    navigator.vibrate?.(15);
  };
  const layout = useMemo(() => { const m = Array(16).fill(0); for (let o = 0; o < 16; o++) { let d = o; for (let k = 0; k < rot; k++) d = rotateIndex(d); m[d] = o; } return m as number[]; }, [rot]);
  const extend = (o: number) => {
    dragPath.current = extendHuntPath(dragPath.current, o); setPath(dragPath.current);
  };
  const tileAt = (x: number, y: number, moving: boolean) => {
    const tiles = Array.from(grid.current?.querySelectorAll<HTMLElement>('[data-hunt]') ?? []).map(el => {
      const rect = el.getBoundingClientRect();
      return { index: Number(el.dataset['hunt']), left: rect.left, top: rect.top, width: rect.width, height: rect.height };
    });
    return huntTileAt(x, y, tiles, moving);
  };

  const score = save ? huntScore(save.found, save.bonus === undefined ? daily?.bonus ?? null : save.bonus) : 0;
  const shown = playing || !!save?.finished;
  const mm = `${Math.floor((playing ? left : save?.finished ? 0 : HUNT_SECONDS) / 60)}:${String((playing ? left : save?.finished ? 0 : HUNT_SECONDS) % 60).padStart(2, '0')}`;
  if (words === null) return <main className="game"><p className="game-message">{c.unsupported}</p></main>;
  return <main className="game hunt-game" data-hunt-language={hunt.lang}>
    <div className="hunt-bar">
      <div className="hunt-metric"><small>{c.timeLeft}</small><strong className="hunt-time">{mm}</strong></div>
      <div className="hunt-metric"><small>{c.points}</small><strong>{score}</strong></div>
      <div className="hunt-metric"><small>{c.foundCount}</small><strong>{save?.found.length ?? 0}<span> / {daily?.solutions.length ?? '—'}</span></strong></div>
    </div>
    <div className="hunt-clock" role="progressbar" aria-label={c.timeLeft} aria-valuemin={0} aria-valuemax={HUNT_SECONDS} aria-valuenow={playing ? left : save?.finished ? 0 : HUNT_SECONDS}><span style={{ transform: `scaleX(${(playing ? left : save?.finished ? 0 : HUNT_SECONDS) / HUNT_SECONDS})` }} /></div>
    <GameDialog open={confirmGiveUp && playing} onClose={() => setConfirmGiveUp(false)} title={c.confirmTitle} description={c.confirmText} className="hunt-theme"><h2 className="hunt-confirm-title">{c.confirmTitle}</h2><p className="hunt-confirm-text">{c.confirmText}</p><div className="hunt-confirm"><Button variant="secondary" onClick={() => setConfirmGiveUp(false)}>{c.confirmNo}</Button><Button variant="destructive" onClick={() => { const cur = latestSave.current; if (cur && !cur.finished) finish(cur, true); }}>{c.confirmYes}</Button></div></GameDialog>
    <p className="hunt-progress">{daily ? daily.bonus && <><span>{c.bonus} · {save?.found.includes(daily.bonus) ? '✓' : `${huntLetters(daily.bonus).length} ${c.letters}`}</span><b>+{BONUS_POINTS} {c.points}</b></> : c.loading}</p>
    <div className="hunt-current" role="status" aria-live="polite" aria-atomic="true">{flash ? <span className={`hunt-feedback ${flash.ok ? 'ok' : 'bad'}`}>{flash.ok ? <Check aria-hidden="true" /> : <X aria-hidden="true" />}<span>{flash.text}</span></span> : (daily && pathWord(daily.board, path)) || '\u00a0'}</div>
    <div className="board-zone hunt-zone">
      <div ref={grid} className="board hunt-grid" role="grid" aria-label={c.title} style={{ touchAction: 'none' }}
        onPointerDown={e => { if (!playing || pointer.current !== null) return; const o = tileAt(e.clientX, e.clientY, false); if (o === null) return; e.preventDefault(); dragging.current = true; pointer.current = e.pointerId; e.currentTarget.setPointerCapture(e.pointerId); dragPath.current = [o]; setPath([o]); }}
        onPointerMove={e => { if (!playing || !dragging.current || pointer.current !== e.pointerId) return; const o = tileAt(e.clientX, e.clientY, true); if (o !== null) extend(o); }}
        onPointerUp={e => { if (pointer.current !== e.pointerId) return; const o = tileAt(e.clientX, e.clientY, true); if (o !== null) extend(o); const selected = dragPath.current; dragging.current = false; pointer.current = null; dragPath.current = []; if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId); submit(selected); }}
        onPointerCancel={() => { dragging.current = false; pointer.current = null; dragPath.current = []; setPath([]); }}>
        {layout.map((o, d) => <div key={d} data-hunt={o} className={`tile hunt-tile ${shown ? 'filled' : ''} ${shown && daily && o === daily.gold ? 'present' : ''} ${path.includes(o) ? 'correct' : ''}`}>{shown && daily ? daily.board[o] : ''}</div>)}
      </div>
      {!save && daily && <div className="hunt-start" role="dialog" aria-label={c.ready}>
        <img src={mrB} alt="" /><h2>{c.ready}</h2><p>{c.intro}</p>{daily.bonus && <p className="hunt-note">{c.intro2}</p>}
        <Button className="welcome-play" onClick={start}><Play />{c.start}</Button><small>{c.oneADay}</small>
      </div>}
      {save?.finished && daily && <div className="hunt-start" role="dialog" aria-label={c.done}>
        <img src={mrB} alt="" /><h2>{c.done}</h2><p><b>{score}</b> {c.points} · {save.found.length} {c.of} {daily.solutions.length} {c.words}</p>
        <Button className="welcome-play" onClick={onFinished}>{c.stats}</Button><small>{c.again}</small>
        {hunt.canReplay && <Button variant="secondary" onClick={hunt.replay}><RotateCw />Spela igen</Button>}
      </div>}
    </div>
    <div className="hunt-actions">
      <Button variant="secondary" className="hunt-rotate" disabled={!playing} onClick={() => setRot(r => (r + 1) % 4)}><RotateCw /> {c.rotate}</Button>
      <Button variant="outline" className="hunt-give-up" disabled={!playing} onClick={() => setConfirmGiveUp(true)}>{c.giveUp}</Button>
    </div>
    <section className="hunt-found" aria-labelledby="hunt-found-heading"><header><h2 id="hunt-found-heading">{c.found}</h2><small>{save?.found.length ?? 0} {c.words}</small></header><div className="hunt-found-scroll"><div className="hunt-words">{save?.found.map(w => <span key={w}>{w}</span>)}</div></div></section>
  </main>;
}

/** Statistik for Ordjakt, same fullscreen panel and cards as Word Puzzle; today's result on top. */
export function HuntStats({ open, onClose, appLanguage, hunt, date }: { open: boolean; onClose: () => void; appLanguage: Language; hunt: HuntBoard; date: string }) {
  const c = huntCopy(appLanguage); const all = useMemo(() => loadHunt(), [open, hunt.save]);
  const [monthlyOpen, setMonthlyOpen] = useState(false);
  const [wordsOpen, setWordsOpen] = useState(false);
  const [missedOpen, setMissedOpen] = useState(false);
  const [worldTitle, monthlyTitle] = monthlyCopy[appLanguage];
  useEffect(() => { if (!open) { setMonthlyOpen(false); setWordsOpen(false); setMissedOpen(false); } }, [open]);
  const games = useMemo(() => Object.values(all).filter(countsInStats).sort((a, b) => a.date.localeCompare(b.date)), [all]);
  const [scoreMap, setScoreMap] = useState<Record<string, number>>({});
  useEffect(() => {
    if (!open) return;
    let live = true;
    void Promise.all(games.map(async game => [game.date, await savedHuntScore(game)] as const)).then(entries => {
      if (live) setScoreMap(Object.fromEntries(entries));
    }).catch(() => { if (live) setScoreMap({}); });
    return () => { live = false; };
  }, [open, games]);
  const { best, average: avg } = huntStatistics(games, scoreMap);
  let streak = 0; { const d = new Date(date + 'T12:00:00Z'); while (countsInStats(all[d.toISOString().slice(0, 10)])) { streak++; d.setUTCDate(d.getUTCDate() - 1); } }
  const week = Array.from({ length: 7 }, (_, i) => { const d = new Date(date + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() - 6 + i); const k = d.toISOString().slice(0, 10); const g = all[k]; return { k, v: countsInStats(g) ? scoreMap[k] ?? null : 0 }; });
  const max = Math.max(1, ...week.map(w => w.v ?? 0)); const today = hunt.save?.finished ? hunt.save : null; const daily = hunt.daily;
  const fmt = new Intl.NumberFormat(appLanguage === 'no' ? 'nb' : appLanguage, { maximumFractionDigits: 1 });
  return <GameDialog open={open} onClose={monthlyOpen ? () => setMonthlyOpen(false) : onClose} title={monthlyOpen ? monthlyTitle : c.stats} description={monthlyOpen ? monthlyTitle : c.stats} className={`hunt-theme stats-modal ${monthlyOpen ? '' : 'stats-overview hunt-stats'}`} fullscreen headerAction={!monthlyOpen && <Button variant="secondary" className="monthly-header-button" title={monthlyTitle} onClick={() => setMonthlyOpen(true)}>{worldTitle}</Button>}>
    {monthlyOpen ? <HuntLeaderboard appLanguage={appLanguage} gameLanguage={hunt.lang} date={date} open /> : <>
    {hunt.canReplay && hunt.save?.finished && <Button onClick={() => { if (hunt.replay()) onClose(); }}><RotateCw />Spela igen</Button>}
    <div className="stats-hcp-hero stats-hcp-split"><div className="stats-hcp-lifetime"><span>{c.bestScore}</span><strong>{best ?? '—'}</strong></div><div className="stats-hcp-month"><span>{c.average}</span><strong>{avg === null ? '—' : fmt.format(avg)}</strong></div></div>
    <div className="stat-metrics stats-summary"><div><strong>{games.length}</strong><span>{c.played}</span></div><div><strong>{today ? scoreMap[today.date] ?? '—' : '—'}</strong><span>{c.points}</span></div><div><strong>{streak}</strong><span>{c.streak}</span></div></div>
    <div className="distribution"><h3>{c.history}</h3>{week.map(w => <div className="distribution-row" key={w.k}><span className="distribution-attempt"><strong>{new Date(w.k + 'T12:00:00Z').toLocaleDateString(appLanguage, { weekday: 'short', timeZone: 'UTC' })}</strong></span><div className="bar-track"><div className={`bar ${w.v ? 'nonzero' : ''}`} style={{ width: `${w.v ? Math.max(8, w.v / max * 100) : 0}%` }}>{w.v ?? '—'}</div></div></div>)}</div>
    <div className="today-box today-results">
      <div className="today-results-heading"><img src={mrB} alt="" /><strong>{c.done}{today && daily ? ` · ${today.found.length}/${daily.solutions.length} ${c.wordsFound}` : ''}</strong></div>
      {!today || !daily ? <p className="hunt-note">{c.notPlayed}</p> : <>
        <Button variant="ghost" className="hunt-words-toggle" aria-expanded={wordsOpen} aria-controls="hunt-found-words" onClick={() => setWordsOpen(value => !value)}><span>{c.found} · {today.found.length}</span><ChevronDown className={wordsOpen ? 'hunt-chevron-open' : ''} /></Button>
        {wordsOpen && <div id="hunt-found-words">{daily.bonus && today.found.includes(daily.bonus) && <p className="hunt-note">{c.bonus}: <b>{daily.bonus}</b> ✓</p>}<p className="hunt-words">{today.found.map(w => <span key={w} className="ok">{w}</span>)}</p></div>}
        <Button variant="ghost" className="hunt-words-toggle" aria-expanded={missedOpen} aria-controls="hunt-missed-words" onClick={() => setMissedOpen(value => !value)}><span>{c.missed} · {daily.solutions.filter(w => !today.found.includes(w)).length}</span><ChevronDown className={missedOpen ? 'hunt-chevron-open' : ''} /></Button>
        {missedOpen && <div id="hunt-missed-words">{daily.bonus && !today.found.includes(daily.bonus) && <p className="hunt-note">{c.bonus}: <b>{daily.bonus}</b></p>}<p className="hunt-words">{daily.solutions.filter(w => !today.found.includes(w)).map(w => <span key={w}>{w}</span>)}</p></div>}
      </>}
      <p className="next-puzzle">{c.again}</p>
    </div>
    </>}
  </GameDialog>;
}

export function HuntRules({ open, onClose, appLanguage }: { open: boolean; onClose: () => void; appLanguage: Language }) {
  const c = huntCopy(appLanguage);
  return <GameDialog open={open} onClose={onClose} title={c.title} description={c.intro} className="hunt-theme">
    <div className="hunt-rules"><img src={mrB} alt="" /><h2>{c.title}</h2><p>{c.intro}</p><p>{c.intro2}</p><p className="hunt-note">3 = 1 · 4 = 2 · 5 = 4 · 6 = 6 · 7 = 10 · 8+ = 15 {c.points}</p><p className="next-puzzle">{c.oneADay}</p></div>
  </GameDialog>;
}
