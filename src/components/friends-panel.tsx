import { useEffect, useRef, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { Check, Search, Share2, RefreshCw, UserPlus, Users, ShieldBan, Trash2, Undo2 } from 'lucide-react';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { GameDialog } from './ui/game-dialog';
import { FriendResults } from './friend-results';
import { useTranslation } from '@/lib/i18n';
import { cachedFriends, canSendFriendInvitation, friendsAction, shareFriendCode, validFriendName, type FriendAction, type FriendsState } from '@/lib/friends';
import {friendCopy} from '@/lib/i18n/friends-copy';
import {t} from '@/lib/i18n';
import type { Save } from '@/lib/ord/engine';
import { previewFriends as createPreviewFriends } from '@/lib/preview-social';
import { searchFriends, validFriendSearch, type FriendSearchMatch } from '@/lib/friend-search';
import { friendSearchCopy } from '@/lib/i18n/friend-search-copy';

export function FriendsPanel({open,close,save,day}:{open:boolean;close:()=>void;save:Save;day:string}) {
  const {language}=useTranslation();
  const text=friendCopy(language);
  const [state,setState]=useState<FriendsState | null>(null);
  const [name,setName]=useState('');const [code,setCode]=useState('');
  const [busy,setBusy]=useState(false);const [error,setError]=useState(false);const [notice,setNotice]=useState('');
  const [removedPreviewFriends,setRemovedPreviewFriends]=useState<string[]>([]);
  const [inviteOpen,setInviteOpen]=useState(false);
  const [searchLabel,searchHint,searchEmpty,searchFailed]=friendSearchCopy(language);
  const [query,setQuery]=useState('');
  const [matches,setMatches]=useState<FriendSearchMatch[]>([]);
  const [searchBusy,setSearchBusy]=useState(false);
  const [searched,setSearched]=useState(false);
  const [searchError,setSearchError]=useState(false);
  const searchGeneration=useRef(0);
  useEffect(()=>{
    searchGeneration.current+=1;setMatches([]);setSearchBusy(false);setSearched(false);setSearchError(false);
  },[query,inviteOpen]);
  async function search(){
    if(searchBusy||!validFriendSearch(query))return;
    const generation=++searchGeneration.current;
    setSearchBusy(true);setSearchError(false);setSearched(false);
    try {const result=await searchFriends(query);if(generation===searchGeneration.current){setMatches(result);setSearched(true);}}
    catch {if(generation===searchGeneration.current)setSearchError(true);}
    finally {if(generation===searchGeneration.current)setSearchBusy(false);}
  }
  const previewFriends=import.meta.env.DEV && !Capacitor.isNativePlatform()
    ? createPreviewFriends(day).filter(person=>!removedPreviewFriends.includes(person.id))
    : [];
  useEffect(()=>{
    if(!open){setInviteOpen(false);return;}
    let live=true;
    let fresh=false;
    setBusy(true);setError(false);setNotice('');
    void cachedFriends().then(cached=>{if(live&&!fresh&&cached){setState(cached);setName(cached.name);}});
    void friendsAction('sync',{save,day}).then(value=>{fresh=true;if(live){setState(value);setName(value.name);}}).catch(()=>{if(live)setError(true);}).finally(()=>{if(live)setBusy(false);});
    return()=>{live=false;};
  },[open,save,day]);
  useEffect(()=>{
    if(!open||busy)return;
    let live=true,running=false;
    async function refresh(){
      if(running||document.visibilityState==='hidden'||navigator.onLine===false)return;
      running=true;
      try {const value=await friendsAction('sync',{save,day});if(live){setState(value);setError(false);}}
      catch { /* Retain existing friends on temporary connection failure. */ }
      finally {running=false;}
    }
    const timer=setInterval(()=>void refresh(),30000);
    window.addEventListener('online',refresh);document.addEventListener('visibilitychange',refresh);
    return()=>{live=false;clearInterval(timer);window.removeEventListener('online',refresh);document.removeEventListener('visibilitychange',refresh);};
  },[open,busy,save,day]);
  async function act(action:FriendAction,target?:string,inviteCode?:string) {
    if(busy)return;setBusy(true);setError(false);setNotice('');
    try {const value=await friendsAction(action,{name,code:inviteCode ?? code,target,save,day});setState(value);setName(value.name);if(action==='invite'){setCode('');setNotice(text.sent);setInviteOpen(false);}}
    catch{setError(true);}finally{setBusy(false);}
  }
  async function share() {
    if(!state||busy)return;setBusy(true);
    try {const outcome=await shareFriendCode(`${text.share} ${state.code}`);if(outcome==='copied')setNotice(text.copied);if(outcome==='failed')setError(true);}catch{setError(true);}finally{setBusy(false);}
  }
  const accepted=state?.people.filter(p=>p.status==='accepted') ?? [];
  const pending=state?.people.filter(p=>p.status==='pending') ?? [];
  const blocked=state?.people.filter(p=>p.status==='blocked') ?? [];
  return <>
    <GameDialog open={open} onClose={close} title={text.friends} description={text.friends} fullscreen>
      <div className="friends-page">
        <div className="friends-topbar"><div><h3>{text.mine} · {accepted.length + previewFriends.length}</h3><span>{t('todayWords')}</span></div><Button className="friends-invite-button" aria-haspopup="dialog" aria-controls="friends-invite" onClick={()=>setInviteOpen(true)}><UserPlus />{text.invite}</Button><Button variant="ghost" disabled={busy} aria-label={text.refresh} title={text.refresh} onClick={()=>void act('sync')}><RefreshCw className={busy?'friends-loading':''} /></Button></div>
        {error&&<p className="privacy-error" role="alert">{text.error}</p>}
        {notice&&<p role="status">{notice}</p>}
        {!!pending.length&&<h3>{text.invitations} · {pending.length}</h3>}
        {pending.map(person=><div className="friend-row" key={person.id}><div className="friend-details"><strong>{person.name}</strong><span>{person.incoming?text.incoming:text.pending}</span></div>{person.incoming&&<Button variant="secondary" disabled={busy} aria-label={`${text.accept} ${person.name}`} title={text.accept} onClick={()=>void act('accept',person.id)}><Check /></Button>}<Button variant="ghost" disabled={busy} aria-label={`${text.remove} ${person.name}`} title={text.remove} onClick={()=>void act('remove',person.id)}><Trash2 /></Button><Button variant="ghost" disabled={busy} aria-label={`${text.block} ${person.name}`} title={text.block} onClick={()=>void act('block',person.id)}><ShieldBan /></Button></div>)}
        {previewFriends.map(person=><FriendResults key={person.id} person={person} day={day} language={language} busy={false} test onRemove={()=>setRemovedPreviewFriends(ids=>[...ids,person.id])} />)}
        {!state&&busy ? <p>{text.refresh}</p> : !accepted.length&&!previewFriends.length&&<div className="friends-empty"><Users /><p>{text.empty}</p></div>}
        {accepted.map(person=><FriendResults key={person.id} person={person} day={day} language={language} busy={busy} onRemove={()=>void act('remove',person.id)} onBlock={()=>void act('block',person.id)} />)}
        {!!blocked.length&&<h3>{text.block}</h3>}{blocked.map(person=><div className="friend-row" key={person.id}><strong className="friend-details">{person.name}</strong><Button variant="ghost" disabled={busy} aria-label={`${text.unblock} ${person.name}`} title={text.unblock} onClick={()=>void act('unblock',person.id)}><Undo2 /></Button></div>)}
      </div>
    </GameDialog>
    <GameDialog open={open&&inviteOpen} onClose={()=>setInviteOpen(false)} title={text.invite} description={text.inviteFriend} className="friends-invite-modal" overlayClassName="friends-invite-overlay">
      <section id="friends-invite" className="friends-invite-area">
        <h2>{text.invite}</h2>
        {error&&<p className="privacy-error" role="alert">{text.error}</p>}
        {notice&&<p role="status">{notice}</p>}
        <form onSubmit={e=>{e.preventDefault();void act('name');}}><label htmlFor="friend-name">{text.nickname}</label><div className="friends-input-row"><Input id="friend-name" value={name} maxLength={24} onChange={e=>setName(e.target.value)} autoComplete="nickname" /><Button type="submit" variant="secondary" disabled={busy||!validFriendName(name)} aria-label={text.saveName} title={text.saveName}><Check /></Button></div></form>
        <form onSubmit={e=>{e.preventDefault();void search();}}><label htmlFor="friend-search">{searchLabel}</label><div className="friends-input-row"><Input id="friend-search" value={query} onChange={e=>setQuery(e.target.value)} maxLength={24} placeholder={searchHint} autoCapitalize="none" autoCorrect="off" autoComplete="off" enterKeyHint="search" /><Button type="submit" variant="secondary" disabled={busy||searchBusy||!validFriendSearch(query)} aria-label={searchLabel} title={searchLabel} aria-busy={searchBusy}>{searchBusy ? <RefreshCw className="friends-loading" /> : <Search />}</Button></div>
          <div className="friend-search-results" aria-live="polite">{searchError&&<p className="privacy-error" role="alert">{searchFailed}</p>}{searched&&!matches.length&&<p>{searchEmpty}</p>}{matches.map(person=><div className="friend-search-match" key={person.code}><strong>{person.name}</strong><Button type="button" disabled={busy} aria-label={`${text.send} ${person.name}`} title={text.send} onClick={()=>void act('invite',undefined,person.code)}><UserPlus /></Button></div>)}</div>
        </form>
        <section className="friend-code-section"><span>{text.code}</span><strong>{state?.code.match(/.{1,3}/g)?.join(' ') ?? '—'}</strong><Button className="friends-invite-friend-button" disabled={busy||!state} onClick={()=>void share()}><Share2 />{text.inviteFriend}</Button></section>
        <form onSubmit={e=>{e.preventDefault();void act('invite');}}><label htmlFor="friend-code">{text.addCode}</label><div className="friends-input-row"><Input id="friend-code" value={code} onChange={e=>setCode(e.target.value)} maxLength={16} autoCapitalize="characters" autoCorrect="off" autoComplete="off" /><Button type="submit" disabled={!canSendFriendInvitation(code,busy)} aria-label={text.send} title={text.send}><UserPlus /></Button></div></form>
      </section>
    </GameDialog>
  </>;
}