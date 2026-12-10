import { useEffect, useRef, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { Check, Copy, Pencil, Search, Share2, RefreshCw, UserPlus, Users, ShieldBan, Undo2, X } from 'lucide-react';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import { GameDialog } from './ui/game-dialog';
import { FriendResults } from './friend-results';
import { useTranslation } from '@/lib/i18n';
import { friendToday, cachedFriends, canSendFriendInvitation, copyFriendCode, friendsAction, shareFriendCode, validFriendName, type FriendAction, type FriendsState } from '@/lib/friends';
import {friendCopy} from '@/lib/i18n/friends-copy';
import {t} from '@/lib/i18n';
import type { Save, Settings } from '@/lib/ord/engine';
import { updatedPlayerSettings } from '@/lib/player-name';
import { cleanPlayerName, playerDisplayName } from '@/lib/i18n/player-copy';
import { isPlayerNameTakenError } from '@/lib/ranking/monthly';
import { playerNameTakenCopy } from '@/lib/i18n/player-name-error-copy';
import { previewFriends as createPreviewFriends } from '@/lib/preview-social';
import { searchFriends, validFriendSearch, type FriendSearchMatch } from '@/lib/friend-search';
import { friendInviteCopy, friendSearchCopy, friendSearchEligibility } from '@/lib/i18n/friend-search-copy';

export function FriendsPanel({open,close,save,day,setSettings}:{open:boolean;close:()=>void;save:Save;day:string;setSettings:(settings:Settings)=>void}) {
  const {language}=useTranslation();
  const text=friendCopy(language);
  const [state,setState]=useState<FriendsState | null>(null);
  const [name,setName]=useState('');const [code,setCode]=useState('');
  const [busy,setBusy]=useState(false);const [error,setError]=useState(false);const [notice,setNotice]=useState('');
  const [removedPreviewFriends,setRemovedPreviewFriends]=useState<string[]>([]);
  const [inviteOpen,setInviteOpen]=useState(false);
  const [inviteTab,setInviteTab]=useState('search');
  const [editingName,setEditingName]=useState(false);
  const [nameError,setNameError]=useState(false);
  const [sentCodes,setSentCodes]=useState<string[]>([]);
  const [codeCopied,setCodeCopied]=useState(false);
  const [searchTab,codeTab,copyLabel,editLabel,nameLabel]=friendInviteCopy(language);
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
  useEffect(()=>{if(inviteOpen){setInviteTab('search');setEditingName(false);setCodeCopied(false);setNameError(false);setName(playerDisplayName(save.settings,language));}},[inviteOpen]);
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
    if(action==='name') {
      setNameError(false);
      try {
        const settings=await updatedPlayerSettings(save,name,day,language);
        setSettings(settings);setName(playerDisplayName(settings,language));setEditingName(false);
      } catch(reason) {if(isPlayerNameTakenError(reason))setNameError(true);else setError(true);}
      finally {setBusy(false);}
      return;
    }
    try {const value=await friendsAction(action,{name,code:inviteCode ?? code,target,save,day});setState(value);setName(value.name);if(action==='invite'){setCode('');setNotice(text.sent);if(inviteCode)setSentCodes(codes=>[...codes,inviteCode]);}}
    catch{setError(true);}finally{setBusy(false);}
  }
  async function share() {
    if(!state||busy)return;setBusy(true);
    try {const outcome=await shareFriendCode(`${text.share} ${state.code}`);if(outcome==='copied')setNotice(text.copied);if(outcome==='failed')setError(true);}catch{setError(true);}finally{setBusy(false);}
  }
  async function copyCode() {
    if(!state||busy)return;setBusy(true);setError(false);
    try {const outcome=await copyFriendCode(state.code);if(outcome==='copied'){setCodeCopied(true);setNotice(text.copied);}else setError(true);}
    finally {setBusy(false);}
  }
  const accepted=state?.people.filter(p=>p.status==='accepted') ?? [];
  const pending=state?.people.filter(p=>p.status==='pending') ?? [];
  const blocked=state?.people.filter(p=>p.status==='blocked') ?? [];
  const doneToday=[...accepted,...previewFriends].filter(p=>friendToday(p,day).complete).length;
  return <>
    <GameDialog open={open} onClose={close} title={text.friends} description={text.friends} fullscreen>
      <div className="friends-page">
        <div className="friends-topbar"><div><h3>{text.mine}</h3><div className="friends-summary"><span><Users aria-hidden="true" />{accepted.length + previewFriends.length}</span><span className="done"><Check aria-hidden="true" />{doneToday} {text.completeToday}</span></div></div><Button className="friends-invite-button" aria-haspopup="dialog" aria-controls="friends-invite" onClick={()=>setInviteOpen(true)}><UserPlus />{text.invite}</Button><Button variant="ghost" disabled={busy} aria-label={text.refresh} title={text.refresh} onClick={()=>void act('sync')}><RefreshCw className={busy?'friends-loading':''} /></Button></div>
        {error&&<p className="privacy-error" role="alert">{text.error}</p>}
        {notice&&<p role="status">{notice}</p>}
        {!!pending.length&&<h3>{text.invitations} · {pending.length}</h3>}
        {pending.map(person=><div className={`friend-invite-card ${person.incoming?'incoming':''}`} key={person.id}><span className="friend-avatar" aria-hidden="true">{person.name.slice(0,1).toLocaleUpperCase()}</span><div className="friend-details"><strong>{person.name}</strong><span>{person.incoming?text.incoming:text.pending}</span></div>{person.incoming&&<Button className="friend-accept" disabled={busy} aria-label={`${text.accept} ${person.name}`} onClick={()=>void act('accept',person.id)}><Check />{text.accept}</Button>}<Button variant="ghost" disabled={busy} aria-label={`${text.remove} ${person.name}`} title={text.remove} onClick={()=>void act('remove',person.id)}><X /></Button>{person.incoming&&<Button variant="ghost" disabled={busy} aria-label={`${text.block} ${person.name}`} title={text.block} onClick={()=>void act('block',person.id)}><ShieldBan /></Button>}</div>)}
        {previewFriends.map(person=><FriendResults key={person.id} save={save} person={person} day={day} language={language} busy={false} test onRemove={()=>setRemovedPreviewFriends(ids=>[...ids,person.id])} />)}
        {!state&&busy ? <p>{text.refresh}</p> : !accepted.length&&!previewFriends.length&&<div className="friends-empty"><Users /><p>{text.empty}</p></div>}
        {accepted.map(person=><FriendResults key={person.id} save={save} person={person} day={day} language={language} busy={busy} onRemove={()=>void act('remove',person.id)} onBlock={()=>void act('block',person.id)} />)}
        {!!blocked.length&&<h3>{text.block}</h3>}{blocked.map(person=><div className="friend-row" key={person.id}><strong className="friend-details">{person.name}</strong><Button variant="ghost" disabled={busy} aria-label={`${text.unblock} ${person.name}`} title={text.unblock} onClick={()=>void act('unblock',person.id)}><Undo2 /></Button></div>)}
        <section className="friend-code-section friends-page-code"><div><span>{text.code}</span><strong>{state?.code.match(/.{1,3}/g)?.join(' ') ?? '—'}</strong></div><div className="friend-code-actions"><Button variant="outline" disabled={busy||!state} onClick={()=>void copyCode()} aria-label={copyLabel} title={copyLabel}>{codeCopied?<Check />:<Copy />}</Button><Button variant="outline" disabled={busy||!state} onClick={()=>void share()} aria-label={text.inviteFriend} title={text.inviteFriend}><Share2 /></Button></div></section>
      </div>
    </GameDialog>
    <GameDialog open={open&&inviteOpen} onClose={()=>setInviteOpen(false)} title={text.inviteFriend} description={text.inviteFriend} className="friends-invite-modal" overlayClassName="friends-invite-overlay">
      <section id="friends-invite" className="friends-invite-area">
        <header className="friend-invite-heading"><Users aria-hidden="true" /><h2>{text.inviteFriend}</h2></header>
        {error&&<p className="privacy-error" role="alert">{text.error}</p>}
        {notice&&<p role="status">{notice}</p>}
        <Tabs value={inviteTab} onValueChange={setInviteTab} className="friend-invite-tabs">
          <TabsList className="friend-invite-tab-list" aria-label={text.inviteFriend}>
            <TabsTrigger value="search"><Search aria-hidden="true" /><span>{searchTab}</span></TabsTrigger>
            <TabsTrigger value="code"><Users aria-hidden="true" /><span>{codeTab}</span></TabsTrigger>
          </TabsList>
          <TabsContent value="search" className="friend-invite-tab-content">
            <form onSubmit={e=>{e.preventDefault();void search();}}>
              <label className="sr-only" htmlFor="friend-search">{searchLabel}</label>
              <div className="friends-input-row friend-search-input"><Input id="friend-search" value={query} onChange={e=>setQuery(e.target.value)} maxLength={24} placeholder={searchHint} autoCapitalize="none" autoCorrect="off" autoComplete="off" enterKeyHint="search" /><Button type="submit" variant="outline" disabled={busy||searchBusy||!validFriendSearch(query)} aria-label={searchLabel} title={searchLabel} aria-busy={searchBusy}>{searchBusy ? <RefreshCw className="friends-loading" /> : <Search />}</Button></div>
              <p className="friend-search-hint" id="friend-search-eligibility">{friendSearchEligibility[language]}</p>
              <div className="friend-search-results" aria-live="polite">{searchError&&<p className="privacy-error" role="alert">{searchFailed}</p>}{searched&&!matches.length&&<p>{searchEmpty}</p>}{matches.map(person=>{
                const sent=sentCodes.includes(person.code);
                return <div className="friend-search-match" key={person.code}><span className="friend-search-avatar" aria-hidden="true">{Array.from(person.name)[0]}</span><strong>{person.name}</strong>{sent?<span className="friend-invite-sent"><Check aria-hidden="true" /><span>{text.sent}</span></span>:<Button type="button" variant="outline" disabled={busy} aria-label={`${text.send} ${person.name}`} title={text.send} onClick={()=>void act('invite',undefined,person.code)}><UserPlus /></Button>}</div>;
              })}</div>
            </form>
          </TabsContent>
          <TabsContent value="code" className="friend-invite-tab-content">
            <form onSubmit={e=>{e.preventDefault();void act('invite');}}><label htmlFor="friend-code">{text.addCode}</label><div className="friends-input-row"><Input id="friend-code" value={code} onChange={e=>setCode(e.target.value)} placeholder="ABC 123" maxLength={16} autoCapitalize="characters" autoCorrect="off" autoComplete="off" enterKeyHint="send" /><Button type="submit" variant="outline" disabled={!canSendFriendInvitation(code,busy)} aria-label={text.send} title={text.send}><UserPlus /></Button></div></form>
          </TabsContent>
        </Tabs>
        <section className="friend-code-section"><div><span>{text.code}</span><strong>{state?.code.match(/.{1,3}/g)?.join(' ') ?? '—'}</strong></div><div className="friend-code-actions"><Button variant="outline" disabled={busy||!state} onClick={()=>void copyCode()} aria-label={copyLabel} title={copyLabel}>{codeCopied?<Check />:<Copy />}</Button><Button variant="outline" disabled={busy||!state} onClick={()=>void share()} aria-label={text.inviteFriend} title={text.inviteFriend}><Share2 /></Button></div></section>
        <section className="friend-name-section">
          {editingName?<form onSubmit={e=>{e.preventDefault();void act('name');}}><label htmlFor="friend-name">{nameLabel}</label><div className="friends-input-row"><Input id="friend-name" value={name} maxLength={24} onChange={e=>{setName(e.target.value);setNameError(false);}} autoComplete="nickname" autoFocus /><Button type="submit" variant="outline" disabled={busy||!validFriendName(name)||cleanPlayerName(name)===(save.settings.playerName??'')} aria-label={text.saveName} title={text.saveName}><Check /></Button><Button type="button" variant="ghost" aria-label={t('close')} title={t('close')} onClick={()=>{setNameError(false);setEditingName(false);}}><Undo2 /></Button></div>{nameError&&<p className="privacy-error" role="alert">{playerNameTakenCopy[language]}</p>}</form>:<><div><span>{nameLabel}</span><strong>{playerDisplayName(save.settings,language)}</strong></div><Button variant="ghost" disabled={busy} aria-label={editLabel} title={editLabel} onClick={()=>{setName(playerDisplayName(save.settings,language));setEditingName(true);}}><Pencil /></Button></>}
        </section>
      </section>
    </GameDialog>
  </>;
}