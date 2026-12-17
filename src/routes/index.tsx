import { Capacitor } from '@capacitor/core';
import { randomPlayerNumber } from '@/lib/i18n/player-copy';
import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from 'react';
import { MiniCrossword } from '@/components/mini-crossword';
import { syncCloudBackup } from '@/lib/ord/cloud-backup';
import { GameMenu } from '@/components/game-menu';
import { WordHunt, HuntStats, HuntRules, useHuntBoard, huntCopy } from '@/components/word-hunt';
import { ChartNoAxesColumnIncreasing, Settings, Delete, ArrowRight, Users } from 'lucide-react';
import { FriendsPanel } from '@/components/friends-panel';
import { FriendNotifications } from '@/components/friend-notifications';
import { Button } from '@/components/ui/button';
import { OrdDialogs, type Panel } from '@/components/ord-dialogs';
import { WordCelebration } from '@/components/word-celebration';
import { GuessTile } from '@/components/guess-tile';
import { DailyCountdown } from '@/components/daily-countdown';
import { useGuessReveal } from '@/hooks/use-guess-reveal';
import { emptySave, evaluate, hasWon, isFinished, keyboardMarks, newRound, gameDate, submitGuess, activeSlot, roundKey, DAILY_WORDS, completedDailyWords, type Save } from '@/lib/ord/engine';
import { initializeSave, loadSave, mergeRound, persistSave, flushNativeSave, retrySave, onSaveError, SAVE_KEY } from '@/lib/ord/storage';
import { installViewportSync } from '@/lib/native/viewport';
import { feedback } from '@/lib/native/feedback';
import { deviceLanguage, setAppLanguage, useTranslation } from '@/lib/i18n';
import { type Language } from '@/lib/i18n/languages';
import { keyboardRows, letters, uppercase, wordPacks } from '@/lib/ord/words/localized';
import { installOpeningListener, shouldShowWelcome } from '@/lib/native/opening';
import { registerAppOpen } from '@/lib/ranking/open-registration';
import { dailyAds, initializeAds, isAdFlowBusy } from '@/lib/native/interstitial';
import { consentMilestoneReached } from '@/lib/native/consent-milestone';
import {syncSocialResults} from '@/lib/social-sync';
import { mergeCloudSave, readCloudBackup } from '@/lib/ord/cloud-backup';
import { PlaceNotice } from '@/components/place-notice';
import { typeAt, eraseAt, cellLetters, HOLE } from '@/lib/ord/cells';
import { monthlyBoard, currentMonth } from '@/lib/ranking/monthly';
import {friendCopy} from '@/lib/i18n/friends-copy';
import { gameStatsLabel } from '@/lib/i18n/friend-search-copy';
import {installAndroidBack, type BackActions} from '@/lib/native/android-back';

export const Route = createFileRoute("/")({
  head: () => ({ meta: [
    {title:'Mr.B. Word Puzzle – dagens svenska ordspel'},
    {name:'description',content:'Dagens svenska ord med Mr. B. Fem bokstäver, sex försök per ord och tre nya ord varje dag.'},
    {property:'og:title',content:'Mr.B. Word Puzzle – tre nya ord varje dag'},
    {property:'og:description',content:'Tre ord varje dag, med sex försök per ord. Spela direkt, utan konto.'},
    {property:'og:type',content:'website'}, {name:'twitter:card',content:'summary_large_image'},
  ]}),
  component: Index,
});

function pressOnPointer(event: React.PointerEvent<HTMLButtonElement>, action: () => void) {
  // Touch is handled by touchstart below; mouse/pen and accessible clicks stay separate.
  if (event.pointerType === 'touch' || (event.pointerType === 'mouse' && event.button !== 0)) return;
  event.preventDefault();
  action();
}
function pressOnTouch(event: React.TouchEvent<HTMLButtonElement>, action: () => void) {
  event.preventDefault();
  action();
}

function Index() {
  const {t,language}=useTranslation();
  const [phoneLanguage,setPhoneLanguage]=useState<Language>('sv');
  const [welcome,setWelcome]=useState(true);
  const [save,setSave] = useState<Save>(emptySave);
  const [date,setDate] = useState('2026-11-12');
  const [game,setGame]=useState<'word'|'hunt'|'mini'>('word'); const [huntPanel,setHuntPanel]=useState<null|'stats'|'rules'>(null);
  const previousGame = useRef<'word'|'hunt'|'mini'>('word');
  const [miniPanel,setMiniPanel]=useState<null|'stats'|'rules'>(null);
  const [huntExiting,setHuntExiting]=useState(false);
  const dateRef = useRef(date);
  useEffect(() => { dateRef.current = date; }, [date]);
  const [slot,setSlot]=useState(0);
  const [ready,setReady] = useState(false);
  const [cloudReady,setCloudReady] = useState(false);
  const [consentVisit,setConsentVisit]=useState(0);
  const [input,setInput] = useState('');
  const [cursor,setCursor] = useState<number|null>(null);
  const cellRef=useRef({input:'',cursor:null as number|null}); cellRef.current={input,cursor};
  const composing = useRef(false);
  const [message,setMessage] = useState('');
  const [panel,setPanel] = useState<Panel>(null);
  const [friendsOpen,setFriendsOpen]=useState(false);
  const [friendNoticeOpen,setFriendNoticeOpen]=useState(false);
  const [monthlyRequest,setMonthlyRequest]=useState(0);
  const reveal = useGuessReveal();
  const pressTimers = useRef(new Map<string,ReturnType<typeof setTimeout>>());
  const resultExit = useRef<Promise<void> | null>(null);
  const [exitingResult,setExitingResult] = useState(false);
  const [pressedKeys,setPressedKeys] = useState<Record<string,number>>({});
  const [celebrating,setCelebrating] = useState(false);
  // A rejected word marks its row red for a short moment; the guess itself is never saved.
  const [rejectedRow, setRejectedRow] = useState<number | null>(null);
  const rejectTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  function flashReject(row: number) {
    if (rejectTimer.current) clearTimeout(rejectTimer.current);
    setRejectedRow(row);
    rejectTimer.current = setTimeout(() => { rejectTimer.current = null; setRejectedRow(null); }, 520);
  }
  function flashKey(letter: string) {
    const prior=pressTimers.current.get(letter); if (prior) clearTimeout(prior);
    setPressedKeys(keys=>({...keys,[letter]:(keys[letter] ?? 0)+1}));
    pressTimers.current.set(letter,setTimeout(()=>{setPressedKeys(keys=>{const next={...keys};delete next[letter];return next;});pressTimers.current.delete(letter);},140));
  }
  const saveRef = useRef(save);
  const saveNeedsRetry = useRef(false);
  const recovering = useRef(false);
  const recoveryAt = useRef(0);
  const desiredLanguage=save.settings.gameLanguage && save.settings.gameLanguage !== 'auto' ? save.settings.gameLanguage : phoneLanguage;
  const key=roundKey(date,slot);
  const todayRounds=useMemo(()=>Object.values(save.rounds).filter(r=>r.date===date),[save.rounds,date]);
  const dailyLanguage=todayRounds[0]?.language ?? (todayRounds.length ? 'sv' : desiredLanguage);
  const round = useMemo(()=>save.rounds[key] ?? newRound(date,dailyLanguage,slot,todayRounds.map(r=>r.answer)),[save.rounds,key,date,dailyLanguage,slot,todayRounds]);
  const dailyDone=todayRounds.filter(isFinished).length===DAILY_WORDS;
  // iOS asks for consent/ATT on first launch so App Review can find the prompt.
  const consentMature=useMemo(()=>Capacitor.getPlatform()==='ios' || consentMilestoneReached(save),[save.rounds]);
  const consentAttempt=useRef('');
  useEffect(()=>{
    if(!ready || !consentMature || welcome || celebrating || reveal.row!==null || friendNoticeOpen || friendsOpen || panel==='settings' || panel==='rules' || document.hidden || isAdFlowBusy())return;
    const attempt=String(consentVisit);
    if(consentAttempt.current===attempt)return;
    consentAttempt.current=attempt;
    void initializeAds({allowPrompts:true});
  },[ready,consentMature,consentVisit,welcome,celebrating,reveal.row,friendNoticeOpen,friendsOpen,panel]);
  function nextWord() { setSlot(activeSlot(saveRef.current,date));setInput('');setMessage('');setPanel(null); }
  const wordLanguage=round.language ?? 'sv';
  const available=wordLanguage === 'sv' || !!wordPacks[wordLanguage];
  const rows=useMemo(()=>keyboardRows(wordLanguage),[wordLanguage]);
  const keyColumns=rows ? Math.max(...rows.map(row=>row.length)) : 0;
  const eraseColumns=rows ? keyColumns-(rows[rows.length-1]?.length ?? 0) : 0;
  function openWelcome() {
    if (isAdFlowBusy() || resultExit.current) return;
    reveal.cancel();
    const current = gameDate();
    setCelebrating(false);
    if (dateRef.current !== current) { setInput(''); setPressedKeys({}); }
    setFriendsOpen(false);
    dateRef.current = current;
    setDate(current); setSlot(activeSlot(saveRef.current,current)); setPanel(null); setMessage(''); setWelcome(true);
    void deviceLanguage().then(lang=>{setPhoneLanguage(lang); const choice=saveRef.current.settings.language; setAppLanguage(choice && choice!=='auto' ? choice : lang);});
    void initializeAds().then(()=>{const active=saveRef.current.rounds[roundKey(current,activeSlot(saveRef.current,current))];if(active && !isFinished(active))dailyAds.preload(roundKey(active.date,active.slot),active.guesses.length);});
  }
  const done = isFinished(round);
  const marks = useMemo(()=>keyboardMarks(reveal.row === null ? round : {...round,guesses:round.guesses.slice(0,reveal.row)}),[round,reveal.row]);
  useEffect(()=>{ if(ready && !saveRef.current.settings.playerNumber) commit({...saveRef.current,settings:{...saveRef.current.settings,playerNumber:randomPlayerNumber()}}); // eslint-disable-next-line react-hooks/exhaustive-deps
  },[ready]);
  function commit(next: Save) {
    saveRef.current = next; setSave(next);
    if (!persistSave(next)) { saveNeedsRetry.current=true; setMessage(t('storage')); }
  }
  useEffect(()=>{
    if(!ready||!cloudReady)return;
    let stopped=false;
    let running=false;
    let pending=true;
    async function sync() {
      pending=true;
      if(running||stopped||navigator.onLine===false)return;
      running=true;
      while(pending&&!stopped) {
        pending=false;
        const success=await syncSocialResults(saveRef.current,dateRef.current);
        if(!success) {pending=true;break;}
      }
      running=false;
    }
    void sync();
    const retry=setInterval(()=>{if(pending)void sync();},30000);
    window.addEventListener('online',sync);
    return()=>{stopped=true;clearInterval(retry);window.removeEventListener('online',sync);};
  },[ready,cloudReady,save.rounds,save.settings.playerName,save.settings.playerNumber,save.settings.language,date]);
  useEffect(() => {
    let mounted = true;
    const unsubscribeErrors = onSaveError(() => { saveNeedsRetry.current=true; if (mounted) setMessage(t('storage')); });
    void Promise.all([initializeSave(),deviceLanguage()]).then(([loaded,lang]) => {
      if (!mounted) return;
      saveRef.current = loaded; setSave(loaded); setPhoneLanguage(lang); setAppLanguage(loaded.settings.language && loaded.settings.language!=='auto' ? loaded.settings.language : lang); setDate(gameDate()); setSlot(activeSlot(loaded,gameDate())); setReady(true);
      if (Capacitor.isNativePlatform()) {
        void readCloudBackup().then(remote => {
          if (!mounted || !remote) return;
          const merged=mergeCloudSave(saveRef.current,remote);
          if (Object.keys(merged.rounds).length===Object.keys(saveRef.current.rounds).length && JSON.stringify(merged.rounds)===JSON.stringify(saveRef.current.rounds)) return;
          saveRef.current=merged; setSave(merged); setSlot(activeSlot(merged,gameDate())); setInput('');
          if (!persistSave(merged)) { saveNeedsRetry.current=true; setMessage(t('storage')); }
        }).catch(()=>{}).finally(()=>{if(mounted)setCloudReady(true);});
      } else setCloudReady(true);
      void registerAppOpen();
      void initializeAds().then(() => {
        const active = loaded.rounds[roundKey(gameDate(),activeSlot(loaded,gameDate()))];
        if (active && !isFinished(active)) dailyAds.preload(roundKey(active.date,active.slot), active.guesses.length);
      });
    });
    function recover() {
      if (!saveNeedsRetry.current || recovering.current || Date.now()<recoveryAt.current) return;
      recovering.current=true; recoveryAt.current=Date.now()+15000;
      void retrySave(saveRef.current).then(loaded => {
        if (!mounted) return;
        let merged=loaded;
        for (const r of Object.values(saveRef.current.rounds)) merged=mergeRound(merged,r);
        merged={...merged,settings:saveRef.current.settings};
        saveRef.current=merged; setSave(merged);
        saveNeedsRetry.current=!persistSave(merged);
        if (!saveNeedsRetry.current) setMessage('');
      }).catch(() => { if(mounted) setMessage(t('storage')); }).finally(() => {recovering.current=false;});
    }
    const cleanup = installViewportSync();
    const cleanupOpening=installOpeningListener(awayMs => { if(isAdFlowBusy() || resultExit.current)return;setConsentVisit(visit=>visit+1);if(shouldShowWelcome(awayMs,dateRef.current,gameDate())) openWelcome(); void registerAppOpen(); });
    const languageChanged=()=>openWelcome();
    window.addEventListener('languagechange',languageChanged);
    function refreshDay() {
      if (!document.hidden) recover();
      const current = gameDate();
      if (!document.hidden && dateRef.current !== current) openWelcome();
    }
    function reload(event: StorageEvent) { if (event.key === SAVE_KEY) { reveal.cancel(); let updated=loadSave(); for (const round of Object.values(saveRef.current.rounds)) updated=mergeRound(updated,round); saveRef.current=updated; setSave(updated); setSlot(activeSlot(updated,gameDate())); setInput(''); } }
    const timer=setInterval(refreshDay,1000);
    window.addEventListener('online',recover); window.addEventListener('focus',refreshDay); document.addEventListener('visibilitychange',refreshDay); window.addEventListener('storage',reload);
    return () => { mounted = false; unsubscribeErrors(); cleanup(); cleanupOpening(); window.removeEventListener('languagechange',languageChanged); clearInterval(timer); pressTimers.current.forEach(clearTimeout); if (rejectTimer.current) clearTimeout(rejectTimer.current); window.removeEventListener('online',recover); window.removeEventListener('focus',refreshDay); document.removeEventListener('visibilitychange',refreshDay); window.removeEventListener('storage',reload); };
  },[]);
  function enter() {
    if (!ready || done || welcome || panel || friendsOpen || friendNoticeOpen || celebrating || reveal.busy.current || !available || composing.current) return;
    const currentDate=gameDate();
    if (currentDate !== date) { setDate(currentDate); setSlot(activeSlot(saveRef.current,currentDate)); setInput(''); setMessage(t('newWord')); return; }
    const latest=loadSave(), active=latest.rounds[key] ?? saveRef.current.rounds[key] ?? round;
    const result=submitGuess(active,input);
    if(result.error) { setMessage(t(result.error)); flashReject(active.guesses.length); return; }
    reveal.start(result.round.guesses.length-1, () => {
      void feedback(saveRef.current.settings,hasWon(result.round));
      if (isFinished(result.round)) { if (hasWon(result.round)) setCelebrating(true); else openResult(); }
    });
    setMessage(''); setInput(''); commit(mergeRound({...latest,rounds:{...saveRef.current.rounds,...latest.rounds},settings:saveRef.current.settings},result.round));
    void initializeAds().then(() => dailyAds.preload(key,result.round.guesses.length));
  }
  function type(letter: string) { if(!ready || done || welcome || panel || friendsOpen || friendNoticeOpen || celebrating || reveal.busy.current || !available || marks[letter]==='absent') return; flashKey(letter); void feedback(saveRef.current.settings); setMessage(''); const next=typeAt(cellRef.current.input,letter,cellRef.current.cursor); cellRef.current=next; setInput(next.input); setCursor(next.cursor); }
  function erase() { if(!ready || done || welcome || panel || friendsOpen || friendNoticeOpen || celebrating || reveal.busy.current) return; flashKey('erase'); void feedback(saveRef.current.settings); setMessage(''); eraseStep(); }
  function eraseStep() { const next=eraseAt(cellRef.current.input,cellRef.current.cursor); cellRef.current=next; setInput(next.input); setCursor(next.cursor); }
  const eraseHold=useRef<{delay?:ReturnType<typeof setTimeout>;repeat?:ReturnType<typeof setInterval>}>({});
  function stopEraseHold() { clearTimeout(eraseHold.current.delay); clearInterval(eraseHold.current.repeat); eraseHold.current={}; }
  // Holding Erase removes letters repeatedly after a short pause; a tap still erases exactly one.
  function startEraseHold() { stopEraseHold(); erase(); eraseHold.current.delay=setTimeout(()=>{eraseHold.current.repeat=setInterval(eraseStep,90);},380); }
  useEffect(()=>stopEraseHold,[]);
  useEffect(()=>{setCursor(null);},[key,round.guesses.length]);
  async function restoreRecoveredSave(recovered: Save) {
    if (!persistSave(recovered)) throw new Error('Could not save restored statistics');
    await flushNativeSave();
    saveRef.current=recovered;setSave(recovered);setInput('');setMessage('');
    const current=gameDate();dateRef.current=current;setDate(current);setSlot(activeSlot(recovered,current));
    setAppLanguage(recovered.settings.language && recovered.settings.language!=='auto' ? recovered.settings.language : phoneLanguage);
    void syncSocialResults(recovered,current);
  }
  function runResultExit(onDone: () => void) {
    if (resultExit.current) return resultExit.current;
    if (isAdFlowBusy()) return Promise.resolve();
    setExitingResult(true);
    // Do not reveal the result or unlock the next word until the native ad has been dismissed.
    const exit = flushNativeSave().catch(() => {saveNeedsRetry.current=true;setMessage(t('storage'));}).then(() => dailyAds.afterResult(key,true))
      .finally(() => { onDone(); setCelebrating(false); setExitingResult(false); resultExit.current=null; });
    resultExit.current=exit;
    return exit;
  }
  function closePanel(fromBoard = false) {
    if (resultExit.current) return resultExit.current;
    const showAd = (fromBoard || panel === 'stats' || celebrating) && done;
    if (!showAd) { setPanel(null); return Promise.resolve(); }
    return runResultExit(() => setPanel(null));
  }
  function openResult() {
    if (!done) { setCelebrating(false); setPanel('stats'); return Promise.resolve(); }
    return runResultExit(() => setPanel('stats'));
  }
  function finishCelebration() { void openResult(); }
  const backActions=useRef<Omit<BackActions,'minimize'>>({busy:()=>false,dismissOverlay:()=>false,save:()=>Promise.resolve()});
  backActions.current={
    busy:()=>huntExiting || isAdFlowBusy() || Boolean(resultExit.current) || reveal.busy.current,
    dismissOverlay:()=>{
      if(document.querySelector('[role="dialog"][data-state="open"], [role="listbox"][data-state="open"], [role="menu"][data-state="open"]')) {
        document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',code:'Escape',bubbles:true}));
        return true;
      }
      if(celebrating){finishCelebration();return true;}
      return false;
    },
    save:()=>flushNativeSave(),
  };
  useEffect(()=>installAndroidBack({busy:()=>backActions.current.busy(),dismissOverlay:()=>backActions.current.dismissOverlay(),save:()=>backActions.current.save()}),[]);
  useEffect(() => {
    function keydown(event: KeyboardEvent) {
      if(game!=='word' || panel || friendsOpen || friendNoticeOpen || welcome || celebrating || !rows || event.ctrlKey || event.metaKey || event.altKey || event.repeat) return;
      if(event.key === 'Enter') { event.preventDefault(); enter(); }
      else if(event.key === 'Backspace') { event.preventDefault(); erase(); }
      else if(/^[\p{L}\p{M}]$/u.test(event.key)) { event.preventDefault(); type(uppercase(event.key,wordLanguage)); }
    }
    window.addEventListener('keydown',keydown); return () => window.removeEventListener('keydown',keydown);
  });
  const hunt = useHuntBoard(date, wordLanguage);
  const formatted = new Intl.DateTimeFormat(language === 'no' ? 'nb' : language,{day:'numeric',month:'long',timeZone:'UTC'}).format(new Date(date+'T12:00:00Z'));
  return (
    <div className={`app-screen ${game === 'hunt' ? 'hunt-theme' : game === 'mini' ? 'mini-theme' : ''} ${rows && rows.length > 4 ? 'many-key-rows' : ''}`}>
      <header className="app-header"><nav className="header-tools header-tools-left" aria-label={t('rules')}>
        <GameMenu language={language} date={date} wordCompleted={completedDailyWords(save.rounds,date)} huntDone={hunt.save?.date===date && hunt.save.finished} disabled={reveal.row!==null || huntExiting || exitingResult} game={game} onGame={g=>{if(g!==game)previousGame.current=game;setGame(g);setPanel(null);setHuntPanel(null);setMiniPanel(null);}} onRules={() => game==='mini' ? setMiniPanel('rules') : game==='hunt' ? setHuntPanel('rules') : setPanel('rules')} />
        <span className="tool-with-label"><Button className="tool-button" variant="ghost" disabled={reveal.row!==null || !ready || huntExiting || exitingResult} aria-label={friendCopy(language).friends} title={friendCopy(language).friends} onClick={()=>setFriendsOpen(true)}><Users /></Button><span className="tool-label">{friendCopy(language).friends}</span></span>
      </nav><div className="brand"><div className="brand-label"><h1>{game==='mini' ? 'Mr.B. Mini Crossword' : game==='hunt' ? huntCopy(language).title : 'Mr.B. Word Puzzle'}</h1><small>{game==='mini' ? formatted : game==='hunt' ? `${huntCopy(language).oneADay.split(' · ')[0]} · ${formatted}` : `${t('word')} ${slot+1}/${DAILY_WORDS} · ${formatted}`}</small></div></div><nav className="header-tools header-tools-right" aria-label={t('settings')}>
        <span className="tool-with-label"><Button className="tool-button" variant="ghost" disabled={reveal.row!==null || huntExiting || exitingResult} aria-label={gameStatsLabel[language]} title={gameStatsLabel[language]} onClick={() => game==='mini' ? setMiniPanel('stats') : game==='hunt' ? setHuntPanel('stats') : done ? void openResult() : setPanel('stats')}><ChartNoAxesColumnIncreasing /></Button><span className="tool-label">{gameStatsLabel[language]}</span></span>
        <Button className="tool-button" variant="ghost" disabled={reveal.row!==null || huntExiting || exitingResult} aria-label={t('settings')} title={t('settings')} onClick={() => setPanel('settings')}><Settings /></Button>
      </nav></header>
      {game==="mini" ? <MiniCrossword obscured={!!panel||friendsOpen||friendNoticeOpen||welcome} appLanguage={language} onCancelStart={()=>{setGame(previousGame.current==='mini'?'word':previousGame.current);setMiniPanel(null);}} date={date} language={desiredLanguage} panel={miniPanel} onPanel={setMiniPanel} onBusy={busy=>{setHuntExiting(busy);if(busy){setMiniPanel(null);setFriendsOpen(false);setPanel(null);}}} onSave={()=>{void syncCloudBackup(saveRef.current).catch(()=>{});}} /> : game==="hunt" ? <WordHunt obscured={!!huntPanel||!!panel||friendsOpen||friendNoticeOpen||welcome} appLanguage={language} hunt={hunt} date={date} onCancelStart={()=>{setGame(previousGame.current==='hunt'?'word':previousGame.current);setHuntPanel(null);}} onExitChange={busy=>{setHuntExiting(busy);if(busy){setHuntPanel(null);setFriendsOpen(false);setPanel(null);}}} onFinished={()=>{setHuntPanel('stats');void syncSocialResults(saveRef.current,dateRef.current);}} /> : <main className="game">
        <div className="board-zone"><div className="board" role="grid" aria-label={t('board')}>{Array.from({length:6},(_,row) => {
          const guess=round.guesses[row], active=reveal.row === null && !done && row===round.guesses.length;
          const chars=guess ? letters(guess) : active ? cellLetters(input) : []; const colors=guess ? evaluate(guess,round.answer) : [];
          return Array.from({length:5},(_,col) => <GuessTile key={`${row}-${col}`} letter={chars[col]} mark={colors[col]} active={active} revealing={reveal.row===row} reject={rejectedRow===row && reveal.row===null} column={col} selected={active && !!rows && cursor===col} onSelect={active && rows ? ()=>setCursor(c=>c===col?null:col) : undefined} label={t('cell',{row:row+1,col:col+1,letter:chars[col] ?? t('empty')})+(reveal.row===null && colors[col] ? ', '+t(colors[col]) : '')} />);
        })}</div>{ready && done && !dailyDone && !welcome && !panel && !friendsOpen && !friendNoticeOpen && !celebrating && reveal.row===null && <Button className="board-next-word" disabled={exitingResult} onClick={()=>{if(resultExit.current || isAdFlowBusy())return;void closePanel(true).then(nextWord);}}><span>{t('nextWord')}</span><ArrowRight aria-hidden="true" /></Button>}{ready && dailyDone && !welcome && !panel && !friendsOpen && !celebrating && reveal.row===null && <DailyCountdown />}</div>
        <div className={`game-message ${message ? 'error' : ''}`} aria-live="polite">{message || (done && reveal.row===null ? (hasWon(round) ? t('found',{word:round.answer,count:round.guesses.length}) : t('answer',{word:round.answer})) : '')}<span className="sr-only">{!done && !message && reveal.row===null ? t('attempt',{count:round.guesses.length+1}) : ''}</span></div>
        {!available ? <p className="game-message">{t('unavailable')}</p> : rows ? <div className={`keyboard ${eraseColumns < 2 ? 'narrow-actions' : ''}`} aria-label={t('keyboard')} style={{'--key-columns':keyColumns,'--erase-columns':eraseColumns} as React.CSSProperties}>{rows.map((row,i) => <div className="key-row" key={i} style={{'--row-columns':row.length} as React.CSSProperties}>{row.map(c => <Button key={c} variant="secondary" className={`key ${marks[c] ?? ''} ${pressedKeys[c] ? 'key-pressed' : ''}`} disabled={!ready || done || welcome || reveal.row!==null || marks[c]==='absent'} onPointerDown={event=>pressOnPointer(event,()=>type(c))} onTouchStart={event=>pressOnTouch(event,()=>type(c))} onClick={event => {if(event.detail===0) type(c);}} aria-label={t('letter',{letter:c})}><span className="key-letter">{c}</span>{pressedKeys[c] && <span className="key-pulse" key={pressedKeys[c]} aria-hidden="true" />}</Button>)}{i===rows.length-1 && <Button variant="secondary" className={`key erase-key ${pressedKeys['erase'] ? 'key-pressed' : ''}`} disabled={done || !ready || welcome || reveal.row!==null} onPointerDown={event=>pressOnPointer(event,startEraseHold)} onTouchStart={event=>pressOnTouch(event,startEraseHold)} onPointerUp={stopEraseHold} onPointerLeave={stopEraseHold} onPointerCancel={stopEraseHold} onTouchEnd={stopEraseHold} onTouchCancel={stopEraseHold} onClick={event=>{if(event.detail===0) erase();}} aria-label={t('erase')} title={t('erase')}><Delete />{pressedKeys['erase'] && <span className="key-pulse" key={pressedKeys['erase']} aria-hidden="true" />}</Button>}</div>)}<Button className={`guess-button ${!done && letters(input).length===5 && !input.includes(HOLE) ? 'guess-ready' : ''}`} disabled={!ready || !available || welcome || reveal.row!==null || exitingResult} onClick={done ? () => { void openResult(); } : enter}>{done ? <ChartNoAxesColumnIncreasing /> : <ArrowRight />}{done ? t('result') : t('guess')}</Button></div> : <input className="word-input" value={input} disabled={!ready || done || welcome || reveal.row!==null} aria-label={t('typeWord')} autoCapitalize="characters" autoCorrect="off" autoComplete="off" spellCheck={false} onCompositionStart={()=>{composing.current=true;}} onCompositionEnd={event=>{composing.current=false;setInput(letters(uppercase(event.currentTarget.value,wordLanguage)).slice(0,5).join(''));}} onChange={event=>{const value=event.target.value;setInput(composing.current ? value : letters(uppercase(value,wordLanguage)).slice(0,5).join(''));}} onKeyDown={event=>{if (event.key==='Enter' && !event.nativeEvent.isComposing) enter();}} />}
        {!rows && <Button className={`guess-button ${!done && letters(input).length===5 && !input.includes(HOLE) ? 'guess-ready' : ''}`} disabled={!ready || !available || welcome || reveal.row!==null || exitingResult} onClick={done ? () => { void openResult(); } : enter}>{done ? <ChartNoAxesColumnIncreasing /> : <ArrowRight />}{done ? t('result') : t('guess')}</Button>}
      </main>}
      <HuntStats open={huntPanel==='stats'} onClose={()=>setHuntPanel(null)} appLanguage={language} hunt={hunt} date={date} />
      <HuntRules open={huntPanel==='rules'} onClose={()=>setHuntPanel(null)} appLanguage={language} />
      {celebrating && <WordCelebration round={round} rounds={save.rounds} dailyDone={dailyDone} onNext={()=>{if(resultExit.current || isAdFlowBusy())return;void Promise.resolve(closePanel()).then(nextWord);}} onResult={finishCelebration} />}
      <FriendsPanel open={friendsOpen} close={()=>setFriendsOpen(false)} save={save} day={date} setSettings={settings=>commit({...saveRef.current,settings})} />
      <FriendNotifications enabled={ready} blocked={huntExiting || exitingResult || welcome || !!miniPanel || !!panel || friendsOpen || celebrating || reveal.row!==null} openFriends={()=>setFriendsOpen(true)} onActiveChange={setFriendNoticeOpen} />
      <PlaceNotice enabled={ready && Capacitor.isNativePlatform()} blocked={huntExiting || exitingResult || welcome || !!miniPanel || !!panel || friendsOpen || friendNoticeOpen || celebrating || reveal.row!==null} refresh={()=>monthlyBoard(currentMonth(gameDate()),saveRef.current,gameDate(),'list')} show={()=>{setPanel('stats');setMonthlyRequest(n=>n+1);}} />
      <OrdDialogs welcome={ready && welcome && !panel} dismissWelcome={()=>{setWelcome(false); if(game==='word' && done) setPanel('stats');}} onWelcomeGame={g=>{if(g!==game)previousGame.current=game;setGame(g);setWelcome(false);setPanel(g==='word' && done?'stats':null);setHuntPanel(null);setMiniPanel(null);}} huntStarted={hunt.save?.date===date} huntDone={hunt.save?.date===date && hunt.save.finished} nextWord={nextWord} dailyDone={dailyDone} monthlyRequest={monthlyRequest} phoneLanguage={phoneLanguage} panel={panel} close={closePanel} save={save} round={round} restoreSave={restoreRecoveredSave} setSettings={settings => {commit({...saveRef.current,settings});setAppLanguage(settings.language && settings.language!=='auto' ? settings.language : phoneLanguage);setInput('');}} />
    </div>
  );
}
