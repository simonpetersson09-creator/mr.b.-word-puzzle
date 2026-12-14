import { beforeEach,describe,expect,it,vi } from 'vitest';
import { miniBoard,miniRankingResults,syncMiniResults } from './social';
import { startMini,type MiniSave,type MiniPuzzle } from './engine';
const mocks=vi.hoisted(()=>({rpc:vi.fn(),native:vi.fn(),saves:{} as Record<string,MiniSave>}));
vi.mock('@/lib/ranking/identity',()=>({rankingIdentity:async()=>({id:'test-device',token:'test-token'})}));
vi.mock('@/integrations/supabase/client',()=>({supabase:{rpc:mocks.rpc}}));
vi.mock('@capacitor/core',()=>({Capacitor:{isNativePlatform:mocks.native,getPlatform:()=>mocks.native()?'ios':'web'}}));
vi.mock('./storage',()=>({initializeMini:async()=>{},loadMini:()=>mocks.saves}));
const puzzle:MiniPuzzle={id:'test',language:'sv',cells:['S','O','L',...Array<null>(22).fill(null)],entries:[{number:1,direction:'across',cells:[0,1,2],answer:'SOL',clue:'Lyser'},{number:2,direction:'down',cells:[0,1],answer:'SO',clue:'Test'}]};
const result=(day:string,elapsed=90,hints=0,checks=0)=>({...startMini(day,puzzle),finished:true,letters:puzzle.cells.map(c=>c??''),elapsed,hints,checks});
beforeEach(()=>{vi.useRealTimers();mocks.rpc.mockReset();mocks.rpc.mockResolvedValue({data:{month:'2026-12',leaders:[],self:null},error:null});mocks.native.mockReturnValue(true);mocks.saves={};});
describe('Mini ranking without help',()=>{
 it('includes only solved rounds with zero hints and zero checks',()=>{const saves=[result('2026-12-10'),result('2026-12-11',5,1),result('2026-12-12',5,0,1),startMini('2026-12-13',puzzle)];expect(miniRankingResults(Object.fromEntries(saves.map(s=>[s.date,s])),'2026-12-14')).toEqual([{day:'2026-12-10',language:'sv',time_ms:90000,hints:0,checks:0,finished:true}]);});
 it('retains millisecond precision and excludes future and older months',()=>{const saves=[result('2026-10-31'),result('2026-11-01',65.125),result('2026-12-15')];expect(miniRankingResults(Object.fromEntries(saves.map(s=>[s.date,s])),'2026-12-14')).toEqual([{day:'2026-11-01',language:'sv',time_ms:65125,hints:0,checks:0,finished:true}]);});
 it('does not upload a forged completion with wrong letters',()=>{const s=result('2026-12-14');s.letters[0]='X';expect(miniRankingResults({[s.date]:s},'2026-12-14')).toEqual([]);});
 it('uploads with a device capability and keeps local results for retry',async()=>{vi.useFakeTimers();vi.setSystemTime(new Date('2026-12-14T12:00:00Z'));mocks.saves={'2026-12-14':result('2026-12-14')};mocks.rpc.mockResolvedValueOnce({error:new Error('offline')});await expect(syncMiniResults()).rejects.toThrow('offline');await syncMiniResults();expect(mocks.rpc).toHaveBeenLastCalledWith('mini_submit',expect.objectContaining({p_device:'test-device',p_token:'test-token',p_platform:'ios',p_results:[expect.objectContaining({time_ms:90000})]}));expect(mocks.saves['2026-12-14']?.elapsed).toBe(90);});
 it('never uploads preview/browser results',async()=>{mocks.native.mockReturnValue(false);mocks.saves={'2026-12-14':result('2026-12-14')};await syncMiniResults();expect(mocks.rpc).not.toHaveBeenCalled();});
 it.each(['world','friends'] as const)('uses the saved game language for %s, not menu language',async scope=>{await miniBoard('2026-12','2026-12-14',scope,'sv');expect(mocks.rpc).toHaveBeenCalledWith('mini_monthly_board',{p_device:'test-device',p_token:'test-token',p_platform:'ios',p_month:'2026-12',p_today:'2026-12-14',p_scope:scope,p_language:'sv'});});
});
