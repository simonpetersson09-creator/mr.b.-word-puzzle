import { act, fireEvent, render, screen, waitFor, cleanup } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { emptySave, gameDate, roundKey } from '@/lib/ord/engine';
const mocks=vi.hoisted(()=>({initialize:vi.fn(async(_options?:{allowPrompts?:boolean})=>{}),afterResult:vi.fn(async(_key:string,_done:boolean)=>{}),save:null as import('@/lib/ord/engine').Save | null,opening:null as ((awayMs:number)=>void) | null,back:null as {busy:()=>boolean;dismissOverlay:()=>boolean} | null}));
vi.mock('@/lib/native/interstitial',()=>({initializeAds:mocks.initialize,isAdFlowBusy:()=>false,dailyAds:{preload:vi.fn(),afterResult:mocks.afterResult}}));
vi.mock('@/lib/ord/storage',async importOriginal=>({...(await importOriginal<typeof import('@/lib/ord/storage')>()),SAVE_KEY:'test-save',initializeSave:async()=>mocks.save,loadSave:()=>mocks.save,persistSave:(save:import('@/lib/ord/engine').Save)=>{mocks.save=save;return true;},flushNativeSave:async()=>{},retrySave:async()=>mocks.save,onSaveError:()=>()=>{}}));
vi.mock('@/lib/native/opening',()=>({installOpeningListener:(cb:(awayMs:number)=>void)=>{mocks.opening=cb;return ()=>{};},shouldShowWelcome:()=>false}));
vi.mock('@/lib/native/viewport',()=>({installViewportSync:()=>()=>{}}));
vi.mock('@/lib/native/feedback',()=>({feedback:async()=>{}}));
vi.mock('@/lib/native/android-back',()=>({installAndroidBack:(actions:{busy:()=>boolean;dismissOverlay:()=>boolean})=>{mocks.back=actions;return ()=>{};}}));
vi.mock('@/lib/ranking/open-registration',()=>({registerAppOpen:async()=>{}}));
vi.mock('@/lib/social-sync',()=>({syncSocialResults:async()=>true}));
vi.mock('@/components/friends-panel',()=>({FriendsPanel:()=>null}));
vi.mock('@/components/friend-notifications',()=>({FriendNotifications:()=>null}));
vi.mock('@/components/ord-dialogs',()=>({OrdDialogs:({welcome,dismissWelcome,panel,close}:{welcome:boolean;dismissWelcome:()=>void;panel:string|null;close:()=>Promise<void>})=>welcome?<button onClick={dismissWelcome}>Start test game</button>:panel==='stats'?<button onClick={()=>void close()}>Close test result</button>:null}));
vi.mock('@/components/word-celebration',()=>({WordCelebration:({onNext,onResult}:{onNext:()=>void;onResult:()=>void})=><>
  <button onClick={onNext}>Next from celebration</button>
  <button onClick={onResult}>Finish celebration</button>
</>}));
import { Route } from '@/routes/index';
afterEach(()=>{cleanup();mocks.initialize.mockClear();mocks.afterResult.mockReset();mocks.opening=null;mocks.back=null;});
it('plays the third word before allowing prompts and retries only on a later foreground visit',async()=>{
  const save=emptySave();save.settings.language='sv';save.settings.gameLanguage='sv';
  const day=gameDate();
  for(let slot=0;slot<3;slot++)save.rounds[roundKey(day,slot)]={date:day,slot,language:'sv',answer:'KANEL',guesses:slot<2?['KANEL']:[]};
  mocks.save=save;
  const Component=Route.options.component;if(!Component)throw new Error('Missing game');
  render(<Component />);
  fireEvent.click(await screen.findByRole('button',{name:'Start test game'}));
  act(()=>{mocks.opening?.(1000);});
  expect(mocks.initialize.mock.calls.filter(call=>call[0]?.allowPrompts)).toHaveLength(0);
  for(const key of 'KANEL')fireEvent.keyDown(window,{key});
  fireEvent.keyDown(window,{key:'Enter'});
  fireEvent.click(await screen.findByRole('button',{name:'Finish celebration'},{timeout:5000}));
  await waitFor(()=>expect(mocks.initialize.mock.calls.filter(call=>call[0]?.allowPrompts)).toHaveLength(1));
  expect(mocks.save?.rounds[roundKey(day,2)]?.guesses).toEqual(['KANEL']);
  act(()=>{mocks.opening?.(1000);});
  await waitFor(()=>expect(mocks.initialize.mock.calls.filter(call=>call[0]?.allowPrompts)).toHaveLength(2));
});
it('flashes the rejected row red and clears it without saving the guess',async()=>{
  const save=emptySave();save.settings.language='sv';save.settings.gameLanguage='sv';
  const day=gameDate();mocks.save=save;
  const Component=Route.options.component;if(!Component)throw new Error('Missing game');
  render(<Component />);
  fireEvent.click(await screen.findByRole('button',{name:'Start test game'}));
  for(const key of 'QWERT')fireEvent.keyDown(window,{key});
  fireEvent.keyDown(window,{key:'Enter'});
  await waitFor(()=>expect(document.querySelectorAll('.tile-reject')).toHaveLength(5));
  expect(Object.values(mocks.save?.rounds ?? {}).some(r => r.guesses.length > 0)).toBe(false);
  await waitFor(()=>expect(document.querySelectorAll('.tile-reject')).toHaveLength(0),{timeout:3000});
});
it('advances from the completed board only after the dated result ad finishes',async()=>{
  const save=emptySave();save.settings.language='sv';save.settings.gameLanguage='sv';
  const day=gameDate();mocks.save=save;
  const Component=Route.options.component;if(!Component)throw new Error('Missing game');
  render(<Component />);
  fireEvent.click(await screen.findByRole('button',{name:'Start test game'}));
  for(const key of 'KANEL')fireEvent.keyDown(window,{key});
  fireEvent.keyDown(window,{key:'Enter'});
  const answer=mocks.save?.rounds[roundKey(day,0)]?.answer;
  if(!answer)throw new Error('Missing saved answer');
  await waitFor(()=>expect(document.querySelector('.tile-flipping')).toBeNull(),{timeout:5000});
  if(answer!=='KANEL'){
    for(const key of answer)fireEvent.keyDown(window,{key});
    fireEvent.keyDown(window,{key:'Enter'});
  }
  fireEvent.click(await screen.findByRole('button',{name:'Finish celebration'},{timeout:5000}));
  fireEvent.click(await screen.findByRole('button',{name:'Close test result'}));
  const next=await screen.findByRole('button',{name:'Nästa ord'});
  let dismissAd: (()=>void) | undefined;
  mocks.afterResult.mockImplementationOnce(()=>new Promise<void>(resolve=>{dismissAd=resolve;}));
  fireEvent.click(next);
  await waitFor(()=>expect(dismissAd).toBeTypeOf('function'));
  expect(mocks.afterResult).toHaveBeenLastCalledWith(roundKey(day,0),true);
  expect(screen.getByRole('heading',{level:1}).parentElement?.textContent).toContain('Ord 1/3');
  expect(mocks.save?.rounds[roundKey(day,1)]).toBeUndefined();
  await act(async()=>{dismissAd?.();});
  await waitFor(()=>expect(screen.getByRole('heading',{level:1}).parentElement?.textContent).toContain('Ord 2/3'));
  expect(mocks.save?.rounds[roundKey(day,0)]?.guesses.at(-1)).toBe(answer);
});
it('shows the dated ad before opening statistics after word 1 and word 2, and blocks rapid taps and Android back',async()=>{
  const day=gameDate();
  for (const slot of [0, 1]) {
    const save=emptySave();save.settings.language='sv';save.settings.gameLanguage='sv';
    for(let i=0;i<slot;i++)save.rounds[roundKey(day,i)]={date:day,slot:i,language:'sv',answer:'KANEL',guesses:['KANEL']};
    save.rounds[roundKey(day,slot)]={date:day,slot,language:'sv',answer:'KANEL',guesses:[]};
    mocks.save=save;
    const Component=Route.options.component;if(!Component)throw new Error('Missing game');
    render(<Component />);
    fireEvent.click(await screen.findByRole('button',{name:'Start test game'}));
    for(const key of 'KANEL')fireEvent.keyDown(window,{key});
    fireEvent.keyDown(window,{key:'Enter'});
    const resultButton=await screen.findByRole('button',{name:'Finish celebration'},{timeout:5000});
    let dismissAd: (()=>void) | undefined;
    mocks.afterResult.mockImplementationOnce(()=>new Promise<void>(resolve=>{dismissAd=resolve;}));
    fireEvent.click(resultButton);
    fireEvent.click(resultButton);
    fireEvent.click(screen.getByRole('button',{name:'Next from celebration'}));
    await waitFor(()=>expect(dismissAd).toBeTypeOf('function'));
    expect(mocks.afterResult).toHaveBeenCalledTimes(1);
    expect(mocks.afterResult).toHaveBeenLastCalledWith(roundKey(day,slot),true);
    expect(mocks.back?.busy()).toBe(true);
    expect(screen.queryByRole('button',{name:'Close test result'})).toBeNull();
    await act(async()=>{dismissAd?.();});
    await screen.findByRole('button',{name:'Close test result'});
    expect(mocks.back?.busy()).toBe(false);
    expect(screen.getByRole('heading',{level:1}).parentElement?.textContent).toContain(`Ord ${slot+1}/3`);
    cleanup();
    mocks.afterResult.mockReset();
  }
});
it('shows the dated ad before opening statistics from the completed board buttons on word 1 and word 2',async()=>{
  const day=gameDate();
  const save=emptySave();save.settings.language='sv';save.settings.gameLanguage='sv';
  save.rounds[roundKey(day,0)]={date:day,slot:0,language:'sv',answer:'KANEL',guesses:[]};
  mocks.save=save;
  const Component=Route.options.component;if(!Component)throw new Error('Missing game');
  render(<Component />);
  fireEvent.click(await screen.findByRole('button',{name:'Start test game'}));
  for(const key of 'KANEL')fireEvent.keyDown(window,{key});
  fireEvent.keyDown(window,{key:'Enter'});
  fireEvent.click(await screen.findByRole('button',{name:'Finish celebration'},{timeout:5000}));
  fireEvent.click(await screen.findByRole('button',{name:'Close test result'}));
  await waitFor(()=>expect(screen.queryByRole('button',{name:'Close test result'})).toBeNull());
  for (const label of ['Statistik', 'Visa resultat']) {
    mocks.afterResult.mockClear();
    let dismissAd: (()=>void) | undefined;
    mocks.afterResult.mockImplementationOnce(()=>new Promise<void>(resolve=>{dismissAd=resolve;}));
    fireEvent.click(screen.getByRole('button',{name:label}));
    await waitFor(()=>expect(dismissAd).toBeTypeOf('function'));
    expect(mocks.afterResult).toHaveBeenLastCalledWith(roundKey(day,0),true);
    expect(screen.queryByRole('button',{name:'Close test result'})).toBeNull();
    await act(async()=>{dismissAd?.();});
    fireEvent.click(await screen.findByRole('button',{name:'Close test result'}));
    await waitFor(()=>expect(screen.queryByRole('button',{name:'Close test result'})).toBeNull());
  }
});