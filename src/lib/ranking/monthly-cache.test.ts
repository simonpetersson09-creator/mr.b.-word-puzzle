import {beforeEach,expect,it,vi} from 'vitest';
import type {MonthlyBoard} from './monthly';
const mocks=vi.hoisted(()=>({native:vi.fn(()=>false),get:vi.fn()}));
vi.mock('@capacitor/core',()=>({Capacitor:{isNativePlatform:mocks.native}}));
vi.mock('@capacitor/preferences',()=>({Preferences:{get:mocks.get}}));
beforeEach(()=>{vi.resetModules();localStorage.clear();mocks.native.mockReturnValue(false);mocks.get.mockReset();});
const board:MonthlyBoard={month:'2026-11',country:'SE',joined:true,name:'Spelare 1234',leaders:[{name:'Alex',played:30,average:-1,place:1}],self:null};
it('restores a previously loaded board before opening and never shows it in another month',async()=>{
  const cache=await import('./monthly-cache');await cache.cacheMonthlyBoard(board);
  vi.resetModules();const restored=await import('./monthly-cache');
  expect(restored.readMonthlyCache('2026-11')).toEqual(board);
  expect(restored.readMonthlyCache('2026-12')).toBeNull();
});
it('keeps a successful board available when local persistence fails',async()=>{
  const cache=await import('./monthly-cache');
  vi.spyOn(Storage.prototype,'setItem').mockImplementationOnce(()=>{throw new Error('storage blocked');});
  await cache.cacheMonthlyBoard(board);
  expect(cache.readMonthlyCache('2026-11')?.leaders[0]?.name).toBe('Alex');
});
it('restores the new month from native storage even when memory retains the previous month',async()=>{
  const cache=await import('./monthly-cache');await cache.cacheMonthlyBoard(board);
  mocks.native.mockReturnValue(true);
  const december={...board,month:'2026-12',leaders:[{name:'December',played:30,average:0,place:1}]};
  mocks.get.mockResolvedValue({value:JSON.stringify(december)});
  expect(await cache.restoreMonthlyCache('2026-12')).toEqual(december);
  expect(cache.readMonthlyCache('2026-12')?.leaders[0]?.name).toBe('December');
});
it('keeps world and friends boards separate within the same month',async()=>{
  const cache=await import('./monthly-cache');
  const friends={...board,leaders:[{name:'Friend',played:2,average:0,place:1}]};
  await cache.cacheMonthlyBoard(board,'world');await cache.cacheMonthlyBoard(friends,'friends');
  expect(cache.readMonthlyCache('2026-11','world')?.leaders[0]?.name).toBe('Alex');
  expect(cache.readMonthlyCache('2026-11','friends')?.leaders[0]?.name).toBe('Friend');
});
it('updates an open board through a cache event without clearing the visible list',async()=>{
  const cache=await import('./monthly-cache');const listener=vi.fn();
  window.addEventListener(cache.MONTHLY_BOARD_EVENT,listener);
  await cache.cacheMonthlyBoard(board,'world');
  expect(listener).toHaveBeenCalledOnce();
  expect((listener.mock.calls[0]?.[0] as CustomEvent).detail).toEqual({board,scope:'world'});
  window.removeEventListener(cache.MONTHLY_BOARD_EVENT,listener);
});