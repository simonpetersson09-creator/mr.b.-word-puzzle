import { Input } from './ui/input';
import { UserRound } from 'lucide-react';
import { playerCopy, PLAYER_NAME_MAX, cleanPlayerName, defaultPlayerName } from '@/lib/i18n/player-copy';
import { playerNameTakenCopy } from '@/lib/i18n/player-name-error-copy';
import { friendCopy } from '@/lib/i18n/friends-copy';
import * as Switch from '@radix-ui/react-switch';
import { Vibrate, Check, ArrowRight, Globe2, ShieldCheck, ChevronRight, Sparkles, LockKeyhole, X, Gamepad2, Grid2x2 } from 'lucide-react';
import { useEffect, useState, type CSSProperties } from 'react';
import mrB from '@/assets/mr-b.png';
import { Button } from './ui/button';
import { GameDialog } from './ui/game-dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { evaluate, hasWon, isFinished, statistics, welcomeState, roundKey, DAILY_WORDS, completedDailyWords, type Round, type Save, type Settings } from '@/lib/ord/engine';
import { WordLicenses } from './word-licenses';
import { fetchCountryRank, type CountryRank } from '@/lib/ranking/ranking';
import { cacheRank, readCachedRank, restoreCachedRank } from '@/lib/ranking/rank-cache';
import { flagFor } from '@/lib/ranking/country';
import { useTranslation } from '@/lib/i18n';
import { languages, languageFlags, type Language } from '@/lib/i18n/languages';
import { wordPacks } from '@/lib/ord/words/localized';
import { dailyAds, getAdConsentChoices, initializeAds, nativeAdsEnabled, needsAdPrivacyOptions, showAdPrivacyOptions } from '@/lib/native/interstitial';
import { readAdConsentChoices } from '@/lib/native/ad-consent';
import { feedback } from '@/lib/native/feedback';
import { golfName, statisticsHandicaps, wordScore } from '@/lib/ord/handicap';
import { statisticsCopy } from '@/lib/i18n/statistics-copy';
import { Capacitor } from '@capacitor/core';
import { previewCompletedRounds, previewCountryRank } from '@/lib/preview-social';
import { MonthlyLeaderboard } from './monthly-leaderboard';
import {monthlyCopy} from '@/lib/i18n/monthly-copy';
import {monthlyBoard,currentMonth,isPlayerNameTakenError} from '@/lib/ranking/monthly';
import {restoreMonthlyCache} from '@/lib/ranking/monthly-cache';
import { updatedPlayerSettings } from '@/lib/player-name';
import { OtherGameInstructions } from './other-game-instructions';
import { huntCopy } from '@/lib/i18n/hunt-copy';
import { initializeMini, loadMini, subscribeMini } from '@/lib/mini/storage';

const PRIVACY_POLICY_URL = 'https://mr-b-word-puzzle-legal-guide.lovable.app';

export type Panel = 'rules' | 'stats' | 'settings' | null;
export function OrdDialogs({ panel, close, save, round, setSettings, restoreSave, welcome, dismissWelcome, phoneLanguage, nextWord, dailyDone, monthlyRequest = 0, onWelcomeGame, huntStarted = false, huntDone = false }: { panel: Panel; close: () => void | Promise<void>; save: Save; round: Round; setSettings: (settings: Settings) => void; restoreSave:(save:Save)=>Promise<void>; welcome:boolean; dismissWelcome:()=>void; phoneLanguage:Language; nextWord:()=>void; dailyDone:boolean; monthlyRequest?:number; onWelcomeGame?:(game:'word'|'hunt'|'mini')=>void; huntStarted?:boolean; huntDone?:boolean }) {
  const {t,language}=useTranslation();
  const [miniToday,setMiniToday]=useState({started:false,done:false});
  useEffect(()=>{
    let live=true;
    const update=()=>{const saved=loadMini()[round.date];if(live)setMiniToday({started:!!saved,done:!!saved?.finished});};
    const unsubscribe=subscribeMini(update);
    update();void initializeMini().then(update).catch(()=>{});
    return()=>{live=false;unsubscribe();};
  },[round.date]);
  const [monthlyOpen,setMonthlyOpen]=useState(false);
  const [monthlyPreparing,setMonthlyPreparing]=useState(false);
  useEffect(()=>{
    if(panel!=='stats')return;
    void monthlyBoard(currentMonth(round.date),save,round.date,'list').catch(()=>{});
  },[panel,save,round.date]);
  async function openMonthly(){
    if(monthlyPreparing)return;
    setMonthlyPreparing(true);
    try {
      const cached=await restoreMonthlyCache(currentMonth(round.date));
      if(!cached)await monthlyBoard(currentMonth(round.date),save,round.date,'list');
    }catch { /* The page offers retry without hiding a saved board. */ }
    finally {setMonthlyPreparing(false);setMonthlyOpen(true);}
  }
  useEffect(()=>{if(monthlyRequest>0)void openMonthly();// eslint-disable-next-line react-hooks/exhaustive-deps
  },[monthlyRequest]);
  const [nameDraft,setNameDraft]=useState(save.settings.playerName ?? '');
  const [nameSaving,setNameSaving]=useState(false);
  const [nameError,setNameError]=useState<'taken'|'generic'|null>(null);
  useEffect(()=>{setNameDraft(save.settings.playerName ?? '');setNameError(null);},[save.settings.playerName,panel]);
  async function saveName(){
    const name=cleanPlayerName(nameDraft);
    setNameDraft(name);
    if(name===(save.settings.playerName ?? '')||nameSaving)return;
    setNameSaving(true);setNameError(null);
    try {
      const settings=await updatedPlayerSettings(save,name,round.date,language);
      setSettings(settings);
    }catch(reason){setNameError(isPlayerNameTakenError(reason)?'taken':'generic');}
    finally{setNameSaving(false);}
  }
  useEffect(()=>{if(panel!=='stats')setMonthlyOpen(false);},[panel]);
  const [worldTitle,monthlyTitle]=monthlyCopy[language];
  const [licensesOpen, setLicensesOpen] = useState(false);
  const [privacyOpen, setPrivacyOpen] = useState(false);
  const [privacyBusy, setPrivacyBusy] = useState(false);
  const [privacyError, setPrivacyError] = useState(false);
  const [privacyRequired, setPrivacyRequired] = useState(false);
  const [choices, setChoices] = useState(() => readAdConsentChoices(undefined, undefined));
  useEffect(() => {
    if (panel !== 'settings') return;
    let alive = true;
    void initializeAds().then(async () => {
      const saved = await getAdConsentChoices();
      if (alive) { setPrivacyRequired(needsAdPrivacyOptions()); setChoices(saved); }
    });
    return () => { alive = false; };
  }, [panel, privacyOpen]);
  async function changePrivacy() {
    if (privacyBusy) return;
    setPrivacyBusy(true); setPrivacyError(false);
    try {
      const success = await showAdPrivacyOptions();
      setPrivacyError(!success); setChoices(await getAdConsentChoices()); setPrivacyRequired(needsAdPrivacyOptions());
      if (success && !isFinished(round)) dailyAds.preload(round.slot ? `${round.date}:${round.slot+1}` : round.date, round.guesses.length);
    } catch { setPrivacyError(true); } finally { setPrivacyBusy(false); }
  }
  const previewStats = import.meta.env.DEV && !Capacitor.isNativePlatform();
  const statsRounds = previewStats ? previewCompletedRounds(round.date) : save.rounds;
  const stats = statistics(statsRounds, round.date);
  const overviewHcp = statisticsHandicaps(statsRounds, round.date);
  const [allTimeHcpLabel, monthHcpLabel] = statisticsCopy[language];
  const hcpNumber = new Intl.NumberFormat(language === 'no' ? 'nb' : language, {minimumFractionDigits: 2, maximumFractionDigits: 2, signDisplay: 'exceptZero'});
  const distribution = stats.distribution;
  // Use the last valid rank in the first render so the reserved card never
  // appears a frame later and shifts the result page under the player's finger.
  const [rank, setRank] = useState<CountryRank | null>(() => readCachedRank());
  useEffect(() => {
    let live = true;
    void restoreCachedRank().then(r => { if (live && r) setRank(previous => previous ?? r); });
    return () => { live = false; };
  }, []);
  useEffect(() => {
    if (panel !== 'stats') return;
    let live = true;
    void fetchCountryRank(save, round.date).then(r => {
      if (live && r) { setRank(r); void cacheRank(r); }
    });
    return () => { live = false; };
  }, [panel, save, round.date]);
  const visibleRank = previewStats ? previewCountryRank(currentMonth(round.date)) : rank?.month === currentMonth(round.date) && overviewHcp.month !== null ? rank : null;
  const today = Array.from({length: DAILY_WORDS}, (_, i) => save.rounds[roundKey(round.date, i)]);
  const todayCount = completedDailyWords(statsRounds, round.date);
  const dailyResults = Array.from({length: DAILY_WORDS}, (_, i) => statsRounds[roundKey(round.date, i)]);
  const scoreNumber = (score: number) => score < 0 ? `−${Math.abs(score)}` : score > 0 ? `+${score}` : '0';
  const done = isFinished(round), started=Object.values(save.rounds).some(r=>r.date===round.date && r.guesses.length>0);
  const openingState = welcomeState(save,round);
  const welcomeCopy = openingState === 'complete' ? 'welcomeWarmDone' : openingState === 'next' || (openingState === 'new' && started) ? 'welcomeWarmNext' : openingState === 'resume' ? 'welcomeWarmResume' : 'welcomeFresh';
  const c=huntCopy(language);
  const wordCompleted=completedDailyWords(save.rounds,round.date);
  const welcomeGames=[
    {id:'word',name:'Mr.B. Word Puzzle',Icon:Gamepad2,done:wordCompleted===DAILY_WORDS,status:`${wordCompleted} ${c.of} ${DAILY_WORDS} ${c.words}`},
    {id:'hunt',name:'Mr.B. Word Grid',Icon:Grid2x2,done:huntDone,status:huntStarted?t('resume'):c.notPlayed},
    {id:'mini',name:'Mr.B. Mini Crossword',Icon:Grid2x2,done:miniToday.done,status:miniToday.started?t('resume'):c.notPlayed},
  ] as const;
  function languagePicker(kind:'language'|'gameLanguage') {
    return <Select value={save.settings[kind] ?? 'auto'} disabled={kind==='gameLanguage' && started} onValueChange={value=>{if (value==='auto' || value in languages) setSettings({...save.settings,[kind]:value});}}><SelectTrigger className="language-select" aria-label={t(kind)}><SelectValue /></SelectTrigger><SelectContent className="language-options"><SelectItem value="auto">{languageFlags[phoneLanguage]} {t('automatic')} · {languages[phoneLanguage]}</SelectItem>{Object.entries(languages).map(([code,label])=><SelectItem key={code} value={code} disabled={kind==='gameLanguage' && code!=='sv' && !wordPacks[code as Language]}>{languageFlags[code as Language]} {label}</SelectItem>)}</SelectContent></Select>;
  }
  return <>
    <GameDialog open={welcome} onClose={dismissWelcome} title={started ? t('welcomeBack') : t('welcomeReady')} description={t(welcomeCopy)} className="welcome-modal">
      <div className="welcome-body welcome-refreshed">
        <span className="welcome-brand">Mr.B. Word Puzzle</span>
        <div className="welcome-symbol" aria-hidden="true"><Sparkles /></div>
        <h2>{started ? t('welcomeBack') : t('welcomeReady')}</h2>
        <p className="welcome-intro">{t(welcomeCopy)}</p>
        <div className="welcome-progress" role="list" aria-label={t('todayWords')}>
          {today.map((r,i)=><div role="listitem" key={i} className={`welcome-word ${r && isFinished(r) ? hasWon(r) ? 'won' : 'lost' : i===(round.slot ?? 0) ? 'current' : ''}`}><span className="welcome-word-marker">{r && isFinished(r) ? hasWon(r) ? <Check /> : <X /> : i===(round.slot ?? 0) ? <Sparkles /> : <LockKeyhole />}</span><small>{t('word')} {i+1}</small><span className="welcome-word-line" aria-hidden="true" /></div>)}
        </div>
        {started && <p className="welcome-saved"><ShieldCheck />{t('welcomeSaved')}</p>}
        <section className="welcome-games" aria-label={`${c.gamesMenu} · ${c.today}`}>
          <h3>{c.gamesMenu} <span>· {c.today}</span></h3>
          {welcomeGames.map(({id,name,Icon,done:gameDone,status})=><Button key={id} variant="ghost" className={`welcome-game welcome-game-${id} ${gameDone?'welcome-game-done':''}`} onClick={()=>onWelcomeGame?onWelcomeGame(id):dismissWelcome()}>
            <span className="welcome-game-icon"><Icon aria-hidden="true" /></span>
            <span className="welcome-game-copy"><strong>{name}</strong><small>{gameDone?t('finished'):status}</small></span>
            {gameDone?<Check className="welcome-game-check" aria-hidden="true" />:<ChevronRight aria-hidden="true" />}
          </Button>)}
        </section>
        <Button className="welcome-play" onClick={dismissWelcome}>{t(done ? 'result' : started ? 'resume' : 'welcomeBegin')}<ArrowRight /></Button>
        <p className="next-puzzle">{t('next')}</p>
      </div>
    </GameDialog>
    <GameDialog open={panel === 'rules'} onClose={close} title={t('rules')} description={t('rulesIntro')}>
      <h2>{t('rules')}</h2><p className="modal-description">{t('rulesIntro')}</p>
       <div className="rules-body">
         <p>{t('rulesBody')}</p>
         <figure className="rules-example">
           <figcaption>{t('rulesExampleAnswer',{word:'KANEL'})}</figcaption>
           <div className="example" aria-label="KALAS">{'KALAS'.split('').map((c,i) => <span className={`tile ${evaluate('KALAS','KANEL')[i]}`} key={i}>{c}</span>)}</div>
         </figure>
         {([['correct','rulesGreen'],['present','rulesYellow'],['absent','rulesGrey']] as const).map(([mark,label])=><div className="rule-label" key={mark}><i className={mark} aria-hidden="true" /><span>{t(label)}</span></div>)}
         <section className="rules-notes"><h3>{t('rulesGoodToKnow')}</h3><ul><li>{t('rulesValid')}</li><li>{t('rulesDuplicates')}</li><li>{t('rulesDaily')}</li></ul></section>
         <OtherGameInstructions language={language} current="word" />
         <Button className="guess-button rules-continue" onClick={close}><ArrowRight />{t('resume')}</Button>
       </div>
    </GameDialog>
    <GameDialog open={panel === 'stats'} onClose={monthlyOpen?()=>setMonthlyOpen(false):close} title={monthlyOpen?monthlyTitle:t('stats')} description={monthlyOpen?monthlyTitle:t('stats')} className={`stats-modal ${monthlyOpen ? '' : 'stats-overview'}`} fullscreen headerAction={!monthlyOpen&&<Button variant="secondary" className="monthly-header-button" title={monthlyTitle} disabled={monthlyPreparing} aria-busy={monthlyPreparing} onClick={()=>void openMonthly()}>{worldTitle}</Button>} footer={!previewStats && !monthlyOpen && done && !dailyDone ? <><Button className="welcome-play result-next-button" onClick={()=>{void Promise.resolve(close()).then(nextWord);}}><ArrowRight />{t('nextWord')}</Button><p className="next-puzzle">{t('next')}</p></> : null}>
      {monthlyOpen ? <MonthlyLeaderboard save={save} day={round.date} open /> : <>
      <div className="stats-hcp-hero stats-hcp-split" aria-live="polite"><div className="stats-hcp-lifetime"><span>{allTimeHcpLabel}</span><strong>{overviewHcp.allTime === null ? '—' : hcpNumber.format(overviewHcp.allTime)}</strong></div><div className="stats-hcp-month"><span>{monthHcpLabel}</span><strong>{overviewHcp.month === null ? '—' : hcpNumber.format(overviewHcp.month)}</strong></div></div>
      <div className="stat-metrics stats-summary">{([['played',stats.played],['wins',stats.percentage+'%'],['longest',stats.longest]] as const).map(([key,value])=><div key={key}><strong>{value}</strong><span>{key === 'played' ? monthlyCopy[language][5] : t(key)}{key === 'wins' ? ' %' : ''}</span></div>)}</div>
      <div className="distribution"><h3>{t('distribution')}</h3>{distribution.map((count, i) => {
        const score = i - 3;
        const scoreLabel = score > 0 ? `+${score}` : score < 0 ? `−${Math.abs(score)}` : '0';
        return <div className="distribution-row" style={{ '--bar-color': `var(--distribution-${['one', 'two', 'three', 'four', 'five', 'six'][i]})` } as CSSProperties} key={i} title={`${golfName(score)} · ${scoreLabel}`}><span className="distribution-attempt"><strong>{i + 1}</strong><small>{golfName(score)}</small><em>{scoreLabel}</em></span><div className="bar-track"><div className={`bar ${count ? 'nonzero' : ''}`} style={{ width: `${count ? Math.max(8, count / Math.max(1, ...distribution) * 100) : 0}%` }}>{count}</div></div></div>;
      })}</div>
      {stats.played > 0 && <div className="country-rank-slot">{visibleRank && <div className="country-rank"><span className="country-flag" aria-hidden="true">{flagFor(visibleRank.country)}</span><div><strong>{visibleRank.betterThan === null ? t('noComparison') : t('betterThanMonth',{pct: visibleRank.betterThan})}</strong><span>{t('countryMonth',{country: new Intl.DisplayNames([language === 'no' ? 'nb' : language],{type:'region'}).of(visibleRank.country) ?? visibleRank.country})}</span></div></div>}</div>}
      <div className="today-box today-results">
        <div className="today-results-heading"><img src={mrB} alt="" /><strong>{t('todayWords')} · {todayCount}/{DAILY_WORDS}</strong></div>
        <div className="today-results-list">
          {dailyResults.map((entry, index) => {
            const score = entry ? wordScore(entry) : null;
            const finished = score !== null;
            return <div className="today-result-row" key={index}>
              <strong className="today-answer">{finished && entry ? entry.answer : `${t('word')} ${index + 1}`}</strong>
              <span className="today-attempts">{entry && entry.guesses.length ? t('attemptsCount', {count: finished && hasWon(entry) ? entry.guesses.indexOf(entry.answer) + 1 : entry.guesses.length}) : '—'}</span>
              <span className={`today-score ${score === null ? '' : score < 0 ? 'under-par' : score > 0 ? 'over-par' : 'at-par'}`}>{score === null ? t(entry?.guesses.length ? 'ongoingWord' : 'unplayedWord') : <>{entry && hasWon(entry) ? golfName(score) : t('missedWord')} <b>{scoreNumber(score)}</b></>}</span>
            </div>;
          })}
        </div>
      </div>
      {(previewStats || (done && dailyDone)) && <p className="next-puzzle">{t('next')}</p>}
      </>}
    </GameDialog>
    <GameDialog open={panel === 'settings' && !licensesOpen} onClose={close} title={t('settings')} description={t('settingsIntro')}>
      <h2>{t('settings')}</h2><p className="modal-description">{t('settingsIntro')}</p>
      <div className="setting-row"><span className="setting-label"><Vibrate />{t('haptics')}</span><Switch.Root className="switch" checked={save.settings.haptics} onCheckedChange={checked => {const settings={...save.settings,haptics:checked};setSettings(settings);if(checked) void feedback(settings);}} aria-label={t('haptics')}><Switch.Thumb className="switch-thumb" /></Switch.Root></div>
      <form className="setting-row player-name-row" onSubmit={event=>{event.preventDefault();void saveName();}}><label className="setting-label" htmlFor="player-name"><UserRound />{playerCopy[language][1]}</label><div className="player-name-controls"><Input id="player-name" value={nameDraft} maxLength={PLAYER_NAME_MAX} placeholder={defaultPlayerName(save.settings,language)} aria-label={playerCopy[language][1]} enterKeyHint="done" autoComplete="nickname" onChange={e=>{setNameDraft(e.target.value);setNameError(null);}} /><Button type="submit" className="player-name-save" disabled={nameSaving||cleanPlayerName(nameDraft)===(save.settings.playerName ?? '')} aria-busy={nameSaving} aria-label={friendCopy(language).saveName} title={friendCopy(language).saveName}><Check /></Button></div></form>
      {nameError&&<p className="privacy-error player-name-error" role="alert">{nameError==='taken'?playerNameTakenCopy[language]:friendCopy(language).error}</p>}
      <div className="setting-row language-row"><span className="setting-label"><Globe2 />{t('language')}</span>{languagePicker('language')}</div><div className="setting-row language-row"><span>{t('gameLanguage')}</span>{languagePicker('gameLanguage')}</div>{started && <p className="license-note">{t('lockedLanguage')}</p>}
      <div className="setting-detail"><span>{t('changes')}</span><span>{t('localTime')}</span></div>
      <Button variant="secondary" className="privacy-toggle" aria-expanded={privacyOpen} aria-controls="saved-ad-choices" onClick={() => setPrivacyOpen(open => !open)}><ShieldCheck /><span className="flex-1">{t('adPrivacy')}</span><ChevronRight className={privacyOpen ? 'rotate-90' : ''} /></Button>
      {privacyOpen && <div className="privacy-content" id="saved-ad-choices">
        {!nativeAdsEnabled() ? <p>{t(Capacitor.isNativePlatform() ? 'adsOff' : 'adPrivacyWeb')}</p> : <>
          {Object.values(choices).some(value => value !== 'unknown') ? <><strong>{t('adPrivacySaved')}</strong><p>{t('adPrivacySource')}</p><dl>{([['storage','adPrivacyStorage'],['adProfile','adPrivacyProfile'],['useAdProfile','adPrivacyUseProfile']] as const).filter(([key]) => choices[key] !== 'unknown').map(([key,label]) => <div key={key}><dt>{t(label)}</dt><dd>{t(choices[key] === 'allowed' ? 'adPrivacyAllowed' : 'adPrivacyDenied')}</dd></div>)}</dl></> : <p>{t('adPrivacyUnknown')}</p>}
          {privacyRequired && <Button variant="secondary" className="privacy-toggle" disabled={privacyBusy} aria-busy={privacyBusy} onClick={() => { void changePrivacy(); }}><ShieldCheck />{t('adPrivacyChange')}</Button>}
          {privacyError && <p className="privacy-error" role="alert">{t('adPrivacyFailed')}</p>}
        </>}
      </div>}
      <p className="license-note">Mr.B. Word Puzzle · 1.0<br />{nativeAdsEnabled() ? t('adsOn') : t('adsOff')}</p>
      <a className="license-link privacy-link" href={PRIVACY_POLICY_URL} target="_blank" rel="noopener noreferrer">{t('privacyPolicy')}</a>
      <Button variant="link" className="license-link" onClick={() => setLicensesOpen(true)}>{t('dictionary')}</Button>
    </GameDialog>
    <GameDialog open={panel === 'settings' && licensesOpen} onClose={() => setLicensesOpen(false)} title={t('dictionary')} description={t('dictionary')}><h2>{t('dictionary')}</h2><WordLicenses /></GameDialog>
  </>;
}
