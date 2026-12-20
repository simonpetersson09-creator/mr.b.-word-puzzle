import { useEffect,useMemo,useRef,useState,type CSSProperties } from 'react';
import { ArrowLeft,ArrowRight,Check,Delete,Lightbulb,Play } from 'lucide-react';
import { Button } from './ui/button';
import { GameDialog } from './ui/game-dialog';
import { MiniStatistics } from './mini-statistics';
import { DailyCountdown } from './daily-countdown';
import { MiniLeaderboard } from './mini-leaderboard';
import { monthlyCopy } from '@/lib/i18n/monthly-copy';
import { syncMiniResults } from '@/lib/mini/social';
import type { Language } from '@/lib/i18n/languages';
import { loadMiniCatalog,type MiniCatalog } from '@/lib/mini/catalog';
import { entrySolved,unfinishedMiniEntry,hintMini,miniCellLocked,miniSize,miniLetters,miniTime,startMini,writeMiniLetter,type MiniEntry,type MiniSave } from '@/lib/mini/engine';
import { initializeMini,loadMini,saveMini,subscribeMini } from '@/lib/mini/storage';
import { keyboardRows,uppercase } from '@/lib/ord/words/localized';
import { miniCopy,miniSolvedWordsCopy,miniHintConfirmationCopy } from '@/lib/mini/copy';
import { dailyAds,initializeAds } from '@/lib/native/interstitial';
import { OtherGameInstructions } from './other-game-instructions';
import { startMiniActiveTime } from '@/lib/mini/active-time';
import { miniWordReveal, miniWordReject, solvedMiniCells } from '@/lib/mini/word-reveal';
import { miniPreloadRound } from '@/lib/mini/ad-policy';

export function MiniCrossword({ date,language,appLanguage=language,panel,onPanel,onBusy,onSave,onCancelStart,obscured=false }: { date:string;language:Language;appLanguage?:Language;panel:'stats'|'rules'|null;onPanel:(panel:'stats'|'rules'|null)=>void;onBusy:(busy:boolean)=>void;onSave:()=>void;onCancelStart?:()=>void;obscured?:boolean }) {
 const [monthlyOpen,setMonthlyOpen]=useState(false);
 const [worldTitle,monthlyTitle]=monthlyCopy[appLanguage];
 useEffect(()=>{if(panel!=='stats')setMonthlyOpen(false);},[panel]);
 const [catalog,setCatalog]=useState<MiniCatalog|null>(null),[loaded,setLoaded]=useState(false);
 const [all,setAll]=useState<Record<string,MiniSave>>({});
 const [storageReady,setStorageReady]=useState(false),[error,setError]=useState(false);
 const [cell,setCell]=useState(0),[direction,setDirection]=useState<'across'|'down'>('across');
 const [message,setMessage]=useState(''),[exiting,setExiting]=useState(false);
 const [hintConfirm,setHintConfirm]=useState(false);
 const [hintExplanation,hintWatch,hintClose]=miniHintConfirmationCopy[appLanguage];
 const [flips,setFlips]=useState<Record<number,number>>({});
 const [rejected,setRejected]=useState<number[]>([]);
 const rejectTimer=useRef<ReturnType<typeof setTimeout>|null>(null);
 useEffect(()=>{setRejected([]);return()=>{if(rejectTimer.current)clearTimeout(rejectTimer.current);};},[date]);
 const current=all[date] ?? null; const lang=(current?.puzzle.language ?? language) as Language;
 const puzzle=current?.puzzle ?? catalog?.puzzles[date] ?? null;
 const c=miniCopy(appLanguage);
 const size=puzzle?miniSize(puzzle):6;
 const hintAd=(s:MiniSave|null)=>`mini:${date}:h${(s?.hints ?? 0)+1}`;
 const latest=useRef(current);latest.current=current;
 useEffect(()=>{if(!storageReady)return;const sync=()=>{void syncMiniResults().catch(()=>{});};sync();window.addEventListener('online',sync);return()=>window.removeEventListener('online',sync);},[storageReady,current?.finished,date]);
 const busy=useRef(false); const composition=useRef(false);
 useEffect(()=>{let live=true;setLoaded(false);void loadMiniCatalog(lang).then(value=>{if(live){setCatalog(value);setLoaded(true);}}).catch(()=>{if(live)setLoaded(true);});return()=>{live=false;};},[lang]);
 useEffect(()=>{let live=true;const update=()=>{if(live)setAll({...loadMini()});};const unsubscribe=subscribeMini(update);void initializeMini().then(()=>{update();if(live)setStorageReady(true);}).catch(()=>{if(live)setError(true);});return()=>{live=false;unsubscribe();};},[]);
 useEffect(()=>{if(puzzle){setCell(puzzle.entries[0]?.cells[0] ?? 0);setDirection(puzzle.entries[0]?.direction ?? 'across');setMessage('');setFlips({});}},[puzzle?.id]);
 const entry=puzzle?.entries.find(e=>e.direction===direction && e.cells.includes(cell)) ?? puzzle?.entries.find(e=>e.cells.includes(cell));
 useEffect(()=>setMessage(''),[appLanguage]);
 const playing=!!current && !current.finished && !exiting;
 const timeEnabled=useRef(false);timeEnabled.current=playing&&!panel&&!hintConfirm;
 const activeTime=useRef<ReturnType<typeof startMiniActiveTime>|null>(null);
 const persist=(s:MiniSave)=>{latest.current=s;void saveMini(s).then(()=>{setError(false);onSave();}).catch(()=>setError(true));};
 const commit=(s:MiniSave,typed=false)=>{
  if(busy.current)return;
  activeTime.current?.refresh();
  s={...s,elapsed:Math.max(s.elapsed,latest.current?.elapsed ?? 0)};
  const green=solvedMiniCells(s.puzzle,s.letters);
  const reveal=miniWordReveal(s.puzzle,latest.current?.letters ?? [],s.letters);
  if(rejectTimer.current){clearTimeout(rejectTimer.current);rejectTimer.current=null;}
  setRejected(typed?miniWordReject(s.puzzle,latest.current?.letters ?? [],s.letters):[]);
  if(typed)rejectTimer.current=setTimeout(()=>{rejectTimer.current=null;setRejected([]);},520);
  setFlips(previous=>window.matchMedia('(prefers-reduced-motion: reduce)').matches?{}:{...Object.fromEntries(Object.entries(previous).filter(([cell])=>green.has(Number(cell)))),...reveal});
  persist(s);
  if(s.finished && !current?.finished){dailyAds.retarget(hintAd(current),`mini:${date}`);busy.current=true;setExiting(true);onBusy(true);void dailyAds.afterResult(`mini:${date}`,true).catch(()=>{}).finally(()=>{busy.current=false;setExiting(false);onBusy(false);onPanel('stats');});}
 };
 const preloadRound=current?miniPreloadRound(current):null;
 useEffect(()=>{if(!playing||!preloadRound)return;let live=true;void initializeAds().then(()=>{if(!live)return;dailyAds.retarget(hintAd(latest.current),preloadRound);dailyAds.preload(preloadRound,1);}).catch(()=>{});return()=>{live=false;};},[playing,preloadRound]);
 useEffect(()=>{if(!playing)return;const clock=startMiniActiveTime(()=>timeEnabled.current&&!busy.current,seconds=>{const s=latest.current;if(!s||s.date!==date||s.finished)return;const next={...s,elapsed:s.elapsed+seconds,updatedAt:Date.now()};latest.current=next;setAll(a=>({...a,[date]:next}));},()=>{const s=latest.current;if(s?.date===date&&!s.finished)persist(s);});activeTime.current=clock;return()=>{clock.stop();activeTime.current=null;};},[playing,date]);
 useEffect(()=>{activeTime.current?.refresh();},[panel,exiting,hintConfirm]);
 const hint=()=>{const s=latest.current;if(!s||!playing||busy.current)return;const e=entry;const candidates=[cell,...(e?.cells ?? []),...s.puzzle.cells.map((_,i)=>i)];const at=candidates.find(i=>s.puzzle.cells[i]&&s.letters[i]!==s.puzzle.cells[i]);setHintConfirm(false);if(at===undefined)return;dailyAds.retarget(`mini:${date}`,hintAd(s));busy.current=true;setExiting(true);onBusy(true);void dailyAds.afterResult(hintAd(s),true).catch(()=>{}).finally(()=>{busy.current=false;setExiting(false);onBusy(false);const now=latest.current;if(!now||now.finished)return;const next=hintMini(now,at);commit(next);if(e&&e.cells.includes(at))advance(at,e);});};
 const selectEntry=(requested:MiniEntry,at?:number,delta=1)=>{if(!puzzle)return;const e=unfinishedMiniEntry(puzzle,latest.current?.letters ?? [],requested,at,delta);setDirection(e.direction);setCell(e===requested&&at!==undefined?at:e.cells.find(i=>!latest.current?.letters[i]) ?? e.cells[0] ?? 0);};
 const selectCell=(at:number,d=direction)=>{if(!puzzle)return;const e=puzzle.entries.find(e=>e.direction===d&&e.cells.includes(at))??puzzle.entries.find(e=>e.cells.includes(at));if(e)selectEntry(e,at);};
 const advance=(from:number,e:MiniEntry)=>{const s=latest.current;if(!s)return;const remaining=e.cells.slice(e.cells.indexOf(from)+1).filter(i=>!miniCellLocked(s,i));const next=remaining.find(i=>!s.letters[i]) ?? remaining[0];if(next!==undefined)setCell(next);};
 const type=(text:string)=>{const s=latest.current;if(!s||!playing||!entry||busy.current)return;let next=s;let index=entry.cells.indexOf(cell);let last:number|undefined;for(const ch of miniLetters(uppercase(text,lang))){if(!/\p{L}/u.test(ch))continue;while(index<entry.cells.length&&miniCellLocked(next,entry.cells[index]!))index++;const at=entry.cells[index];if(at===undefined)break;next=writeMiniLetter(next,at,ch);last=at;index++;}if(last===undefined)return;setMessage('');commit(next,true);advance(last,entry);};
 const erase=()=>{const s=latest.current;if(!s||!playing||!entry||busy.current)return;const at=entry.cells.slice(0,entry.cells.indexOf(cell)+1).reverse().find(i=>!!s.letters[i]&&!miniCellLocked(s,i));if(at===undefined)return;setCell(at);commit(writeMiniLetter(s,at,''));};
 useEffect(()=>{if(!playing||panel)return;const keydown=(event:KeyboardEvent)=>{const target=event.target as HTMLElement|null;if(target?.closest('input,textarea,[role="dialog"]')||document.querySelector('[role="dialog"]')||event.ctrlKey||event.metaKey||event.altKey)return;if(event.key==='Backspace'){event.preventDefault();erase();}else if(event.key==='Tab'){event.preventDefault();if(puzzle&&entry){const index=puzzle.entries.indexOf(entry);selectEntry(puzzle.entries[(index+(event.shiftKey?-1:1)+puzzle.entries.length)%puzzle.entries.length]!,undefined,event.shiftKey?-1:1);}}else if(event.key==='ArrowRight'||event.key==='ArrowLeft'||event.key==='ArrowUp'||event.key==='ArrowDown'){event.preventDefault();if(puzzle){const n=miniSize(puzzle),total=puzzle.cells.length;const step=event.key==='ArrowLeft'?-1:event.key==='ArrowRight'?1:event.key==='ArrowDown'?n:-n;const row=Math.floor(cell/n);let at=cell+step;const inside=(i:number)=>i>=0&&i<total&&(Math.abs(step)===n||Math.floor(i/n)===row);while(inside(at)&&!puzzle.cells[at])at+=step;if(inside(at)&&puzzle.cells[at])selectCell(at,Math.abs(step)===n?'down':'across');}}else if(miniLetters(event.key).length===1&&/\p{L}/u.test(event.key)){event.preventDefault();type(event.key);}};window.addEventListener('keydown',keydown);return()=>window.removeEventListener('keydown',keydown);});
 const rows=useMemo(()=>{const base=keyboardRows(lang);if(!base)return null;const used=new Set(base.flat());const extra=[...new Set([...Object.values(catalog?.puzzles ?? {}),...(puzzle?[puzzle]:[])].flatMap(p=>p.cells.filter((c):c is string=>!!c)))].filter(c=>!used.has(c));const result=base.map(r=>[...r]);for(let i=0;i<extra.length;i+=11)result.push(extra.slice(i,i+11));return result;},[lang,catalog,puzzle]);
 const numbers=new Map(puzzle?.entries.map(e=>[e.cells[0],e.number]));
 const greenCells=useMemo(()=>puzzle?solvedMiniCells(puzzle,current?.letters ?? []):new Set<number>(),[puzzle,current?.letters]);
 const navigate=(delta:number)=>{if(!puzzle||!entry)return;selectEntry(puzzle.entries[(puzzle.entries.indexOf(entry)+delta+puzzle.entries.length)%puzzle.entries.length]!,undefined,delta);};
 const start=()=>{if(puzzle&&storageReady){commit(startMini(date,puzzle));}};
 return <>
 <main className="game mini-game" aria-busy={exiting}>
 {!loaded||!storageReady ? <p role="status">{error?c.saveError:c.loading}</p> : !puzzle ? <div className="mini-unavailable"><h2>{c.ready}</h2><p>{c.unavailable}</p></div> : <>
 <div className="mini-metrics"><div><small>{c.time}</small><strong>{miniTime(current?.elapsed ?? 0)}</strong></div><div><small>{miniSolvedWordsCopy[appLanguage]}</small><strong>{puzzle.entries.filter(e=>entrySolved(e,current?.letters ?? [])).length}<span> / {puzzle.entries.length}</span></strong></div></div>
 <div className="mini-board-zone"><div className="mini-board" style={{"--mini-size":miniSize(puzzle)} as CSSProperties} role="group" aria-label="Mr.B. Mini Crossword">{puzzle.cells.map((letter,i)=>letter===null?<div key={i} className="mini-block" aria-hidden="true"/>:<button key={i} type="button" className={`mini-cell ${entry?.cells.includes(i)?'mini-word':''} ${cell===i?'mini-selected':''} ${greenCells.has(i)?'mini-solved':''} ${rejected.includes(i)?'mini-reject':''} ${flips[i]!==undefined&&greenCells.has(i)?'mini-flipping':''}`} style={{'--mini-flip-delay':`${flips[i] ?? 0}ms`} as CSSProperties} onAnimationEnd={event=>{if(event.target===event.currentTarget)setFlips(previous=>{const next={...previous};delete next[i];return next;});}} disabled={!current||current.finished||exiting} aria-label={`${Math.floor(i/size)+1}, ${i%size+1}: ${current?.letters[i]||c.empty}`} aria-pressed={cell===i} aria-invalid={rejected.includes(i)} onClick={()=>selectCell(i,cell===i?(direction==='across'?'down':'across'):direction)}>{numbers.has(i)&&<small>{numbers.get(i)}</small>}<span>{current?.letters[i]??''}</span></button>)}</div>{current?.finished&&!exiting&&!panel&&!obscured&&<DailyCountdown title={c.done} releaseLabel={c.again} />}</div>
 {current?.finished && !exiting ? <section className="mini-completed"><Check/><p>{miniTime(current.elapsed)} · {current.hints||current.checks?c.helped:c.correct}</p><Button onClick={()=>onPanel('stats')}>{c.stats}</Button></section> : <>
 <section className="mini-clue" aria-live="polite"><Button variant="ghost" aria-label={c.previous} onClick={()=>navigate(-1)}><ArrowLeft/></Button><div className="mini-clue-copy"><div className="mini-clue-sizing" aria-hidden="true">{puzzle.entries.map(e=><div key={`${e.number}-${e.direction}`}><small>{e.number} {e.direction==='down'?c.down:c.across} · {e.cells.length}</small><p>{e.clue}</p></div>)}</div><div className="mini-clue-current"><small>{entry?.number} {entry?.direction==='down'?c.down:c.across} · {entry?.cells.length}</small><p>{entry?.clue}</p></div></div><Button variant="ghost" aria-label={c.next} onClick={()=>navigate(1)}><ArrowRight/></Button></section>
 <div className="mini-actions"><Button variant={entry?.direction==='across'?'default':'ghost'} onClick={()=>{const e=puzzle.entries.find(e=>e.direction==='across'&&e.cells.includes(cell))??puzzle.entries.find(e=>e.direction==='across');if(e)selectEntry(e,e.cells.includes(cell)?cell:undefined);}}>{c.across}</Button><Button variant={entry?.direction==='down'?'default':'ghost'} onClick={()=>{const e=puzzle.entries.find(e=>e.direction==='down'&&e.cells.includes(cell))??puzzle.entries.find(e=>e.direction==='down');if(e)selectEntry(e,e.cells.includes(cell)?cell:undefined);}}>{c.down}</Button><Button variant="outline" disabled={!playing} onClick={()=>setHintConfirm(true)}><Lightbulb/>{c.hint}</Button></div>
 <div className={`mini-status ${!error&&!exiting&&!message?'mini-status-empty':''}`} role="status">{error?<button onClick={()=>{if(latest.current)persist(latest.current);}}>{c.saveError}</button>:exiting?c.loading:message||'\u00a0'}</div>
 {rows?<div className="mini-keyboard" aria-label={c.empty} style={{'--mini-key-columns':Math.max(...rows.map(row=>row.length))} as CSSProperties}>{rows.map((row,i)=><div className={`mini-key-row ${i===rows.length-1?'mini-key-row-last':''} ${i===rows.length-1&&Math.max(...rows.map(r=>r.length))-row.length<2?'mini-key-row-full':''}`} key={i} style={{'--mini-row-columns':row.length} as CSSProperties}>{row.map(letter=><Button key={letter} variant="secondary" className="key" disabled={!playing} onClick={()=>type(letter)}><span className="key-letter">{letter}</span></Button>)}{i===rows.length-1&&<Button variant="secondary" className="key erase-key" disabled={!playing} aria-label={c.erase} onClick={erase}><Delete/></Button>}</div>)}</div>:<div className="mini-native-input"><input aria-label={c.empty} placeholder={c.empty} disabled={!playing} autoComplete="off" autoCorrect="off" autoCapitalize="characters" spellCheck={false} onCompositionStart={()=>{composition.current=true;}} onCompositionEnd={e=>{composition.current=false;type(e.currentTarget.value);e.currentTarget.value='';}} onChange={e=>{if(!composition.current){type(e.currentTarget.value);e.currentTarget.value='';}}}/><Button variant="secondary" disabled={!playing} aria-label={c.erase} onClick={erase}><Delete/></Button></div>}
 </>}
 <GameDialog open={!current&&loaded&&storageReady&&!panel} onClose={()=>onCancelStart?.()} title={c.ready} description={c.intro} className="mini-theme"><div className="mini-start"><small>Mr.B. Mini Crossword</small><h2>{c.ready}</h2><p>{c.intro}</p><Button onClick={start}><Play/>{c.start}</Button><small>{c.again}</small></div></GameDialog>
 </>}
 </main>
 <GameDialog open={hintConfirm&&!panel&&!exiting} onClose={()=>setHintConfirm(false)} title={c.hint} description={hintExplanation} className="mini-theme mini-hint-dialog"><div className="mini-hint-confirm"><Lightbulb aria-hidden="true"/><h2>{c.hint}</h2><p>{hintExplanation}</p><Button onClick={hint}><Play aria-hidden="true"/>{hintWatch}</Button><Button variant="ghost" onClick={()=>setHintConfirm(false)}>{hintClose}</Button></div></GameDialog>
 <GameDialog open={panel==='rules'} onClose={()=>onPanel(null)} title={c.rules} description={c.rulesText} className="mini-theme" fullscreen><h2>Mr.B. Mini Crossword</h2><p className="mini-rules">{c.rulesText}</p><OtherGameInstructions language={appLanguage} current="mini" /></GameDialog>
 <GameDialog open={panel==='stats'&&!exiting} onClose={monthlyOpen?()=>setMonthlyOpen(false):()=>onPanel(null)} title={monthlyOpen?monthlyTitle:c.stats} description={monthlyOpen?monthlyTitle:c.stats} className={`mini-theme stats-modal ${monthlyOpen?'':'stats-overview mini-stats'}`} fullscreen headerAction={!monthlyOpen&&<Button variant="secondary" className="monthly-header-button" title={monthlyTitle} onClick={()=>setMonthlyOpen(true)}>{worldTitle}</Button>}>{monthlyOpen?<MiniLeaderboard appLanguage={appLanguage} gameLanguage={lang} date={date} open/>:<MiniStatistics all={all} date={date} language={appLanguage} copy={c}/>}</GameDialog>
 </>;
}
