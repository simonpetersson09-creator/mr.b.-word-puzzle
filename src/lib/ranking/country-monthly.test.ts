import { beforeEach, expect, it, vi } from 'vitest';
import { emptySave } from '../ord/engine';
const mocks = vi.hoisted(() => ({ rpc: vi.fn(), native: vi.fn(() => true) }));
vi.mock('@capacitor/core', () => ({ Capacitor: { isNativePlatform: mocks.native, getPlatform: () => 'ios' } }));
vi.mock('@capacitor/device', () => ({ Device: { getLanguageTag: async () => ({value:'sv-SE'}) } }));
vi.mock('./identity', () => ({rankingIdentity: async () => ({id:'test-device',token:'test-capability'})}));
vi.mock('@/integrations/supabase/client', () => ({supabase:{rpc:mocks.rpc}}));
import { fetchCountryRank } from './ranking';
beforeEach(() => {vi.clearAllMocks();mocks.native.mockReturnValue(true);});
function completedSave() {
  const save = emptySave();
  save.rounds['2026-12-06'] = {date:'2026-12-06',answer:'KANEL',guesses:['KANEL']};
  return save;
}
it('compares monthly scores through the existing enrollment-safe sync with one completed word', async () => {
  const result = {month:'2026-12',country:'SE',players:3,betterThan:67};
  mocks.rpc.mockResolvedValue({data:result,error:null});
  expect(await fetchCountryRank(completedSave(),'2026-12-06')).toEqual(result);
  expect(mocks.rpc).toHaveBeenCalledWith('country_monthly_rank',{p_device:'test-device',p_token:'test-capability',p_month:'2026-12',p_country:'SE',p_platform:'ios',p_rounds:[{day:'2026-12-06',slot:0,score:-3}]});
});
it('does not count browser players', async () => {
  mocks.native.mockReturnValue(false);
  expect(await fetchCountryRank(completedSave(),'2026-12-06')).toBeNull();
  expect(mocks.rpc).not.toHaveBeenCalled();
});
it('does not compare previous-month results without a completed current-month word', async () => {
  expect(await fetchCountryRank(completedSave(),'2027-01-01')).toBeNull();
  expect(mocks.rpc).not.toHaveBeenCalled();
});
it('retains a real no-comparison result for a solo player', async () => {
  mocks.rpc.mockResolvedValue({data:{month:'2026-12',country:'SE',players:0,betterThan:null},error:null});
  expect((await fetchCountryRank(completedSave(),'2026-12-06'))?.betterThan).toBeNull();
});