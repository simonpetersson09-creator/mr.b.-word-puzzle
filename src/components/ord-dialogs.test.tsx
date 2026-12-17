import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { emptySave, type Round, type Settings } from '@/lib/ord/engine';
import { setAppLanguage } from '@/lib/i18n';

const mocks=vi.hoisted(()=>({monthly:vi.fn(),mini:vi.fn(()=>({}))}));
vi.mock('@/lib/mini/storage',()=>({loadMini:()=>mocks.mini(),initializeMini:async()=>{},subscribeMini:()=>()=>{}}));
vi.mock('@capacitor/core',()=>({Capacitor:{isNativePlatform:()=>true,getPlatform:()=>'ios'}}));
vi.mock('@/lib/ranking/monthly',async importOriginal=>({...(await importOriginal<typeof import('@/lib/ranking/monthly')>()),monthlyBoard:mocks.monthly}));
vi.mock('@/lib/ranking/monthly-cache',()=>({restoreMonthlyCache:async()=>null}));
vi.mock('@/lib/ranking/rank-cache',()=>({readCachedRank:()=>null,restoreCachedRank:async()=>null,cacheRank:async()=>{}}));
vi.mock('@/lib/ranking/ranking',()=>({fetchCountryRank:async()=>null}));
vi.mock('@/lib/native/interstitial',()=>({dailyAds:{preload:vi.fn()},getAdConsentChoices:async()=>({storage:'unknown',adProfile:'unknown',useAdProfile:'unknown'}),initializeAds:async()=>{},nativeAdsEnabled:()=>false,needsAdPrivacyOptions:()=>false,showAdPrivacyOptions:async()=>false}));
vi.mock('@/lib/native/ad-consent',()=>({readAdConsentChoices:()=>({storage:'unknown',adProfile:'unknown',useAdProfile:'unknown'})}));
vi.mock('@/lib/native/feedback',()=>({feedback:async()=>{}}));
vi.mock('@/components/monthly-leaderboard',()=>({MonthlyLeaderboard:()=>null}));
vi.mock('@/components/cloud-backup-settings',()=>({CloudBackupSettings:()=>null}));

import { OrdDialogs } from './ord-dialogs';
import { PlayerNameTakenError } from '@/lib/ranking/monthly';

const round:Round={date:'2026-12-03',slot:0,language:'sv',answer:'KANEL',guesses:[]};
function renderSettings(setSettings:(settings:Settings)=>void) {
  const save=emptySave();save.settings.language='sv';save.settings.gameLanguage='sv';save.settings.playerName='Simon';
  render(<OrdDialogs panel="settings" close={()=>{}} save={save} round={round} setSettings={setSettings} restoreSave={async()=>{}} welcome={false} dismissWelcome={()=>{}} phoneLanguage="sv" nextWord={()=>{}} dailyDone={false} />);
  fireEvent.change(screen.getByLabelText('Spelarnamn'),{target:{value:'Alex'}});
  fireEvent.click(screen.getByRole('button',{name:'Spara smeknamn'}));
  return save;
}

beforeEach(()=>{setAppLanguage('sv');mocks.monthly.mockReset();mocks.mini.mockReturnValue({});});
afterEach(()=>cleanup());

it('keeps the old name and explains when another active player already uses the new name',async()=>{
  const setSettings=vi.fn();mocks.monthly.mockRejectedValue(new PlayerNameTakenError());
  renderSettings(setSettings);
  expect(await screen.findByRole('alert')).toHaveTextContent('Namnet är upptaget. Välj ett annat spelarnamn.');
  expect(setSettings).not.toHaveBeenCalled();
  expect(mocks.monthly).toHaveBeenCalledWith('2026-12',expect.objectContaining({settings:expect.objectContaining({playerName:'Alex'})}),'2026-12-03','join','Alex');
});

it('saves the new name after the leaderboard accepts it',async()=>{
  const setSettings=vi.fn();mocks.monthly.mockResolvedValue({month:'2026-12',country:'SE',joined:true,name:'Alex',leaders:[],self:null});
  renderSettings(setSettings);
  await waitFor(()=>expect(setSettings).toHaveBeenCalledWith(expect.objectContaining({playerName:'Alex'})));
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
});

it('opens each chosen welcome game without changing settings or dismissing into Word Puzzle statistics',async()=>{
  const onWelcomeGame=vi.fn(),dismissWelcome=vi.fn(),setSettings=vi.fn();
  render(<OrdDialogs panel={null} close={()=>{}} save={emptySave()} round={round} setSettings={setSettings} restoreSave={async()=>{}} welcome dismissWelcome={dismissWelcome} onWelcomeGame={onWelcomeGame} phoneLanguage="sv" nextWord={()=>{}} dailyDone={false} />);
  await act(async()=>{});
  fireEvent.click(screen.getByRole('button',{name:/Mr.B. Word Puzzle/}));
  fireEvent.click(screen.getByRole('button',{name:/Mr.B. Word Grid/}));
  fireEvent.click(screen.getByRole('button',{name:/Mr.B. Mini Crossword/}));
  expect(onWelcomeGame.mock.calls).toEqual([['word'],['hunt'],['mini']]);
  expect(dismissWelcome).not.toHaveBeenCalled();
  expect(setSettings).not.toHaveBeenCalled();
  expect(screen.queryByRole('combobox')).not.toBeInTheDocument();
});

it('uses actual dated results, not preview statistics, for welcome completion',async()=>{
  const save=emptySave();save.rounds[round.date]={...round,guesses:['KANEL']};
  mocks.mini.mockReturnValue({[round.date]:{finished:true}});
  render(<OrdDialogs panel={null} close={()=>{}} save={save} round={round} setSettings={()=>{}} restoreSave={async()=>{}} welcome dismissWelcome={()=>{}} phoneLanguage="sv" nextWord={()=>{}} dailyDone={false} huntDone />);
  await act(async()=>{});
  expect(screen.getByRole('button',{name:/Mr.B. Word Puzzle/})).toHaveTextContent('1 av 3 ord');
  expect(screen.getByRole('button',{name:/Mr.B. Word Grid/})).toHaveTextContent('Dagens runda är avslutad');
  expect(screen.getByRole('button',{name:/Mr.B. Mini Crossword/})).toHaveTextContent('Dagens runda är avslutad');
});

it('does not mark today complete from yesterday’s crossword and offers resume for a started grid',async()=>{
  mocks.mini.mockReturnValue({'2026-12-02':{finished:true}});
  render(<OrdDialogs panel={null} close={()=>{}} save={emptySave()} round={round} setSettings={()=>{}} restoreSave={async()=>{}} welcome dismissWelcome={()=>{}} phoneLanguage="sv" nextWord={()=>{}} dailyDone={false} huntStarted />);
  await act(async()=>{});
  expect(screen.getByRole('button',{name:/Mr.B. Mini Crossword/})).toHaveTextContent('Inte spelat idag');
  expect(screen.getByRole('button',{name:/Mr.B. Word Grid/})).toHaveTextContent('Fortsätt');
});
