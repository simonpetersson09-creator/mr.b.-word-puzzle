import {beforeEach,expect,it,vi} from 'vitest';
import {emptySave} from '../ord/engine';
const mocks=vi.hoisted(()=>({locale:vi.fn(),rpc:vi.fn(),cache:vi.fn()}));
vi.mock('@capacitor/core',()=>({Capacitor:{isNativePlatform:()=>true,getPlatform:()=> 'ios'}}));
vi.mock('@capacitor/device',()=>({Device:{getLanguageTag:mocks.locale}}));
vi.mock('./identity',()=>({rankingIdentity:async()=>({id:'test-device',token:'test-capability'})}));
vi.mock('./monthly-cache',()=>({restoreMonthlyCache:async()=>null,cacheMonthlyBoard:mocks.cache}));
vi.mock('@/integrations/supabase/client',()=>({supabase:{rpc:mocks.rpc}}));
import {isPlayerNameTakenError,monthlyBoard,PlayerNameTakenError} from './monthly';
beforeEach(()=>{vi.clearAllMocks();});
it('still uploads completed results when the native language lookup fails',async()=>{
  mocks.locale.mockRejectedValue(new Error('Device unavailable'));
  const board={month:'2026-11',country:'ZZ',joined:true,name:'Player 1234',leaders:[],self:null};
  mocks.rpc.mockResolvedValue({data:board,error:null});
  const save=emptySave();save.rounds['2026-11-16']={date:'2026-11-16',answer:'KANEL',guesses:['KANEL']};
  expect(await monthlyBoard('2026-11',save,'2026-11-16','join','Player 1234')).toEqual(board);
  expect(mocks.rpc).toHaveBeenCalledWith('global_monthly_board',expect.objectContaining({p_platform:'ios',p_action:'join',p_name:'Player 1234',p_rounds:[{day:'2026-11-16',slot:0,score:-3}],p_today:'2026-11-16'}));
  expect(mocks.cache).toHaveBeenCalledWith(board,'world');
});
it('reads only the accepted-friends aggregate when the friend filter is selected',async()=>{
  const board={month:'2026-11',country:'SE',joined:true,name:'Player 1234',leaders:[],self:null};
  mocks.locale.mockResolvedValue({value:'sv-SE'});mocks.rpc.mockResolvedValue({data:board,error:null});
  expect(await monthlyBoard('2026-11',emptySave(),'2026-11-16','list','','friends')).toEqual(board);
  expect(mocks.rpc).toHaveBeenCalledOnce();
  expect(mocks.rpc).toHaveBeenCalledWith('friends_monthly_board',{p_device:'test-device',p_token:'test-capability',p_month:'2026-11',p_today:'2026-11-16'});
  expect(mocks.cache).toHaveBeenCalledWith(board,'friends');
});
it('reports a duplicate player name separately from connection failures',async()=>{
  mocks.locale.mockResolvedValue({value:'sv-SE'});
  mocks.rpc.mockResolvedValue({data:null,error:{code:'23505',message:'player name already taken'}});
  await expect(monthlyBoard('2026-12',emptySave(),'2026-12-03','join','Simon')).rejects.toBeInstanceOf(PlayerNameTakenError);
  expect(mocks.cache).not.toHaveBeenCalled();
  expect(isPlayerNameTakenError({code:'23505'})).toBe(true);
  expect(isPlayerNameTakenError({code:'PGRST116',message:'connection failed'})).toBe(false);
});