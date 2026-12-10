import { useEffect, useMemo, useRef, useState } from 'react';
import { RotateCw, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { Language } from '@/lib/i18n/languages';
import { gameDate } from '@/lib/ord/engine';
import { dailyBoard, huntScore, HUNT_SECONDS, loadHunt, loadHuntWords, pathWord, remaining, rotateIndex, saveHunt, validPath, wordPoints, adjacent, BONUS_POINTS, type HuntSave } from '@/lib/hunt/engine';

const sv =  { title: 'Ordjakt', intro: 'Hitta så många ord du kan på 2 minuter. Dra över bokstäver som ligger bredvid varandra. Varje ord måste innehålla den gula bokstaven och ha minst 3 bokstäver.', start: 'Starta', giveUp: 'Ge upp', rotate: 'Vrid', done: 'Dagens ordjakt är klar', points: 'poäng', found: 'Dina ord', missed: 'Ord du missade', again: 'Ny ordjakt i morgon klockan 03.00', unsupported: 'Ordjakt finns inte på ditt spelspråk ännu.', loading: 'Laddar…', already: 'Redan hittat', bad: 'Inte i ordlistan', needGold: 'Måste innehålla gula bokstaven', short: 'Minst 3 bokstäver', close: 'Stäng', of: 'av', words: 'ord', bonus: 'Dagens långa ord', bonusFound: 'Dagens långa ord!', letters: 'bokstäver', intro2: 'Dagens långa ord ger 10 extrapoäng.' };
const copy: Partial<Record<Language, typeof sv>> = { sv, en: { title: 'Word Hunt', intro: 'Find as many words as you can in 2 minutes. Swipe across neighbouring letters. Every word must contain the gold letter and have at least 3 letters.', start: 'Start', giveUp: 'Give up', rotate: 'Rotate', done: "Today's word hunt is done", points: 'points', found: 'Your words', missed: 'Words you missed', again: 'New word hunt tomorrow at 03:00', unsupported: 'Word Hunt is not available in your game language yet.', loading: 'Loading…', already: 'Already found', bad: 'Not in word list', needGold: 'Must contain the gold letter', short: 'At least 3 letters', close: 'Close', of: 'of', words: 'words', bonus: "Today's long word", bonusFound: "Today's long word!", letters: 'letters', intro2: "Today's long word gives 10 bonus points." },
};
export const huntCopy = (l: Language) => copy[l] ?? copy.en!;

export function WordHunt({ language, appLanguage, onClose }: { language: Language; appLanguage: Language; onClose: () => void }) {
  const c = huntCopy(appLanguage);
  const [date] = useState(() => gameDate());
  const [words, setWords] = useState<Set<string> | null | undefined>(undefined);
  const [save, setSave] = useState<HuntSave | null>(() => { const s = loadHunt()[date]; return s ?? null; });
  const lang = save?.language ?? language;
  useEffect(() => { let live = true; loadHuntWords(lang).then(w => live && setWords(w)); return () => { live = false; }; }, [lang]);
  const daily = useMemo(() => words ? dailyBoard(date, lang, words) : null, [words, date, lang]);
  const [left, setLeft] = useState(HUNT_SECONDS);
  const [path, setPath] = useState<number[]>([]);
  const [rot, setRot] = useState(0);
  const [flash, setFlash] = useState<{ text: string; ok: boolean } | null>(null);
  const dragging = useRef(false);

  const playing = !!save && !save.finished;
  const finish = (s: HuntSave) => { const f = { ...s, finished: true }; saveHunt(f); setSave(f); setPath([]); };
  useEffect(() => { if (!playing || !save) return; const tick = () => { const r = remaining(save); setLeft(r); if (r <= 0) finish(save); }; tick(); const id = setInterval(tick, 250); return () => clearInterval(id); }, [playing, save]);

  const start = () => { const s: HuntSave = { date, language: lang, startedAt: Date.now(), found: [], finished: false }; saveHunt(s); setSave(s); };
  const show = (text: string, ok: boolean) => { setFlash({ text, ok }); setTimeout(() => setFlash(f => f?.text === text ? null : f), 1100); };
  const submit = (p: number[]) => {
    setPath([]); if (!daily || !save || !playing || p.length === 0) return;
    if (p.length < 3) { if (p.length > 1) show(c.short, false); return; }
    if (!validPath(p, daily.gold)) { show(c.needGold, false); return; }
    const w = pathWord(daily.board, p);
    if (save.found.includes(w)) { show(c.already, false); return; }
    if (!words!.has(w)) { show(c.bad, false); return; }
    const s = { ...save, found: [...save.found, w] }; saveHunt(s); setSave(s); show(w === daily.bonus ? `${c.bonusFound} +${wordPoints(w) + BONUS_POINTS}` : `${w} +${wordPoints(w)}`, true);
    navigator.vibrate?.(15);
  };
  // display position -> original index
  const layout = useMemo(() => { const m = Array(16).fill(0); for (let o = 0; o < 16; o++) { let d = o; for (let k = 0; k < rot; k++) d = rotateIndex(d); m[d] = o; } return m as number[]; }, [rot]);
  const extend = (o: number) => setPath(p => { if (p.includes(o)) return p.length > 1 && p[p.length - 2] === o ? p.slice(0, -1) : p; if (p.length && !adjacent(p[p.length - 1]!, o)) return p; return [...p, o]; });
  const tileAt = (x: number, y: number) => { const el = document.elementFromPoint(x, y)?.closest<HTMLElement>('[data-hunt]'); return el ? Number(el.dataset['hunt']) : null; };

  const score = save ? huntScore(save.found, daily?.bonus ?? null) : 0;
  const mm = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
  return <div className="hunt-screen" role="dialog" aria-label={c.title}>
    <header className="hunt-head"><Button variant="ghost" className="tool-button" aria-label={c.close} onClick={onClose}><X /></Button><h2>{c.title}</h2><span aria-hidden="true" /></header>
    {words === null ? <p className="hunt-note">{c.unsupported}</p> : !daily ? <p className="hunt-note">{c.loading}</p> : !save ? (
      <div className="hunt-intro"><p>{c.intro}</p>{daily.bonus && <p className="hunt-note">{c.intro2}</p>}<Button className="hunt-primary" onClick={start}>{c.start}</Button></div>
    ) : save.finished ? (
      <div className="hunt-result">
        <h3>{c.done}</h3>{daily.bonus && <p className="hunt-note">{c.bonus}: <b>{daily.bonus}</b> {save.found.includes(daily.bonus) ? '✓' : ''}</p>}<p className="hunt-big">{score} <small>{c.points}</small></p>
        <section><h4>{c.found} · {save.found.length}</h4><p className="hunt-words">{save.found.map(w => <span key={w} className="ok">{w}</span>)}</p></section>
        <section><h4>{c.missed} · {daily.solutions.filter(w => !save.found.includes(w)).length}</h4><p className="hunt-words">{daily.solutions.filter(w => !save.found.includes(w)).slice(0, 60).map(w => <span key={w}>{w}</span>)}</p></section>
        <p className="hunt-note">{c.again}</p>
      </div>
    ) : <>
      <div className="hunt-bar"><span className="hunt-time">{mm}</span><span className="hunt-score">{score}</span><Button variant="secondary" onClick={() => finish(save)}>{c.giveUp}</Button></div>
      <p className="hunt-progress">{save.found.length} {c.of} {daily.solutions.length} {c.words}{daily.bonus && <> · {c.bonus}: {save.found.includes(daily.bonus) ? '✓' : `${Array.from(daily.bonus).length} ${c.letters}`}</>}</p>
      <div className="hunt-current" aria-live="polite">{flash ? <span className={flash.ok ? 'ok' : 'bad'}>{flash.text}</span> : pathWord(daily.board, path) || '\u00a0'}</div>
      <div className="hunt-grid" style={{ touchAction: 'none' }}
        onPointerDown={e => { const o = tileAt(e.clientX, e.clientY); if (o === null) return; dragging.current = true; (e.target as HTMLElement).releasePointerCapture?.(e.pointerId); setPath([o]); }}
        onPointerMove={e => { if (!dragging.current) return; const o = tileAt(e.clientX, e.clientY); if (o !== null) extend(o); }}
        onPointerUp={() => { dragging.current = false; setPath(p => { if (p.length >= 3) { queueMicrotask(() => submit(p)); return p; } return p.length > 1 ? (show(c.short, false), []) : []; }); }}>
        {layout.map((o, d) => <div key={d} data-hunt={o} className={`hunt-tile ${o === daily.gold ? 'gold' : ''} ${path.includes(o) ? 'picked' : ''}`}>{daily.board[o]}</div>)}
      </div>
      <Button variant="secondary" className="hunt-rotate" onClick={() => setRot(r => (r + 1) % 4)}><RotateCw /> {c.rotate}</Button>
    </>}
  </div>;
}
