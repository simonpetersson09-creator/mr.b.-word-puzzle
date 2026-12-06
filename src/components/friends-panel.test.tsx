import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { emptySave } from '@/lib/ord/engine';
import { setAppLanguage } from '@/lib/i18n';

const mocks=vi.hoisted(()=>({monthly:vi.fn(),search:vi.fn(),friends:vi.fn()}));
vi.mock('@capacitor/core',()=>({Capacitor:{isNativePlatform:()=>true,getPlatform:()=>'ios'}}));
vi.mock('@/lib/ranking/monthly',async original=>({...(await original<typeof import('@/lib/ranking/monthly')>()),monthlyBoard:mocks.monthly}));
vi.mock('@/lib/friends',async original=>({...(await original<typeof import('@/lib/friends')>()),cachedFriends:async()=>null,friendsAction:mocks.friends}));
vi.mock('@/lib/friend-search',async original=>({...(await original<typeof import('@/lib/friend-search')>()),searchFriends:mocks.search}));
import { FriendsPanel } from './friends-panel';
import { PlayerNameTakenError } from '@/lib/ranking/monthly';

beforeEach(()=>{setAppLanguage('sv');vi.clearAllMocks();mocks.friends.mockResolvedValue({name:'Simon',code:'ABC123',people:[]});mocks.monthly.mockResolvedValue({});mocks.search.mockResolvedValue([]);});
afterEach(cleanup);
async function openInvite(){
  const save=emptySave();save.settings.playerName='Simon';
  const setSettings=vi.fn();
  render(<FriendsPanel open close={()=>{}} save={save} day="2026-12-06" setSettings={setSettings} />);
  await waitFor(()=>expect(screen.getByRole('button',{name:'Uppdatera'})).not.toBeDisabled());
  fireEvent.click(screen.getByRole('button',{name:'Lägg till vän'}));
  return {save,setSettings};
}
it('saves an invite-page name to the same device settings after checking availability',async()=>{
  const {save,setSettings}=await openInvite();
  fireEvent.click(screen.getByRole('button',{name:'Ändra spelarnamn'}));
  fireEvent.change(screen.getByLabelText('Ditt spelarnamn'),{target:{value:'Alex'}});
  fireEvent.click(screen.getByRole('button',{name:'Spara smeknamn'}));
  await waitFor(()=>expect(setSettings).toHaveBeenCalledWith({...save.settings,playerName:'Alex'}));
  expect(mocks.monthly).toHaveBeenCalledWith('2026-12',expect.objectContaining({settings:expect.objectContaining({playerName:'Alex'})}),'2026-12-06','join','Alex');
});
it('does not replace the saved name when it is already taken',async()=>{
  mocks.monthly.mockRejectedValue(new PlayerNameTakenError());
  const {setSettings}=await openInvite();
  fireEvent.click(screen.getByRole('button',{name:'Ändra spelarnamn'}));
  fireEvent.change(screen.getByLabelText('Ditt spelarnamn'),{target:{value:'Alex'}});
  fireEvent.click(screen.getByRole('button',{name:'Spara smeknamn'}));
  expect(await screen.findByRole('alert')).toHaveTextContent('Namnet är upptaget');
  expect(setSettings).not.toHaveBeenCalled();
});
it('runs player search from the search button after three characters',async()=>{
  await openInvite();
  fireEvent.change(screen.getByRole('textbox',{name:'Sök på spelarnamn'}),{target:{value:'Si'}});
  expect(screen.getByRole('button',{name:'Sök på spelarnamn'})).toBeDisabled();
  fireEvent.change(screen.getByRole('textbox',{name:'Sök på spelarnamn'}),{target:{value:'Simon'}});
  fireEvent.click(screen.getByRole('button',{name:'Sök på spelarnamn'}));
  await waitFor(()=>expect(mocks.search).toHaveBeenCalledWith('Simon'));
});