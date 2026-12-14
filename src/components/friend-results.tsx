import { CheckCheck, Clock3, ShieldBan, Trash2, Trophy, MoreHorizontal } from 'lucide-react';
import { Button } from './ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from './ui/dropdown-menu';
import {friendCopy} from '@/lib/i18n/friends-copy';
import {t} from '@/lib/i18n';
import { golfName } from '@/lib/ord/handicap';
import type {Language} from '@/lib/i18n/languages';
import { friendToday, visibleFriendWord, type Friend } from '@/lib/friends';
import type { Save } from '@/lib/ord/engine';
import { huntCopy } from './word-hunt';
import { miniFriendSummary } from '@/lib/mini/friend-result';

export function FriendResults({person,day,language,busy,onRemove,onBlock,test=false,save}:{save:Save;person:Friend;day:string;language:Language;busy:boolean;onRemove:()=>void;onBlock?:()=>void;test?:boolean}) {
  const text=friendCopy(language);
  const today=friendToday(person,day);
  const mini=miniFriendSummary(person,day,language);
  const number=new Intl.NumberFormat(language==='no'?'nb':language,{minimumFractionDigits:2,maximumFractionDigits:2});
  return <article className="friend-player">
    <div className="friend-player-heading">
      <span className="friend-avatar" aria-hidden="true">{person.name.slice(0,1).toLocaleUpperCase()}</span>
      <div className="friend-player-name"><strong>{person.name}</strong>{test&&<span>{text.test}</span>}</div>
      <div className="friend-hcp"><small>HCP</small><strong>{person.hcp===null?'—':number.format(person.hcp)}</strong></div>
      <div className="friend-player-tools"><DropdownMenu><DropdownMenuTrigger asChild><Button variant="ghost" disabled={busy} aria-label={`${text.manage} ${person.name}`} title={text.manage}><MoreHorizontal /></Button></DropdownMenuTrigger><DropdownMenuContent align="end" className="friend-action-menu"><DropdownMenuItem onSelect={onRemove}><Trash2 />{text.remove}</DropdownMenuItem>{onBlock&&<DropdownMenuItem onSelect={onBlock}><ShieldBan />{text.block}</DropdownMenuItem>}</DropdownMenuContent></DropdownMenu></div>
    </div>
    <div className={`friend-day-status ${today.complete?'complete':''}`}>
      {today.complete?<CheckCheck />:<Clock3 />}<span>{today.complete?text.done:`${today.completed}/3 ${text.completeToday}`}</span>
    </div>
    <div className="friend-results-grid">{today.results.map((result,slot)=><div key={slot} className={`friend-result ${result ? result.won?'won':'lost':'waiting'}`}>
      <span className="friend-result-label">{visibleFriendWord(result,save,day,slot) ?? `${t('word')} ${slot+1}`}</span>
      <span className="friend-result-dots" aria-label={result?(result.won?`${result.attempts}/6`:'6/6'):today.current&&slot<today.completed?text.completed:text.incomplete}>{Array.from({length:6},(_,i)=><i key={i} className={result&&i<result.attempts?'on':''} />)}</span>
      {result&&<span className={`friend-result-golf ${result.score<0?'under-par':result.score>0?'over-par':'at-par'}`}>{result.won?golfName(result.score):t('missedWord')} {result.score>0?'+':result.score<0?'−':''}{Math.abs(result.score)}</span>}{!result&&<span className="friend-result-golf waiting">—</span>}
    </div>)}</div>
    {today.complete && today.results.every(result=>result!==null)&&<div className="friend-day-total"><Trophy /><span>{text.total}</span><strong>{(()=>{const sum=today.results.reduce((total,result)=>total+(result?.score??0),0);return `${sum>0?'+':''}${sum}`;})()}</strong></div>}
    {(()=>{const h=person.hunt?.day===day?person.hunt:null;const c=huntCopy(language);return <div className={`friend-hunt ${h?'played':''}`}><strong>{c.title}</strong><span>{h?`${h.score} ${c.points} · ${h.words}/${h.total} ${c.words}`:c.notPlayed}</span></div>;})()}
    <div className={`friend-hunt friend-mini ${mini.completed?'played':''}`}><strong>Mr.B. Mini Crossword</strong><span>{mini.text}</span></div>
    {!today.current&&person.day&&<p className="friend-last-update">{text.lastDay}: {person.day}</p>}
  </article>;
}