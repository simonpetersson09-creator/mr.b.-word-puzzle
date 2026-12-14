import { cleanup,fireEvent,render,waitFor } from '@testing-library/react';
import { afterEach,beforeEach,describe,expect,it,vi } from 'vitest';
const mocks=vi.hoisted(()=>({board:vi.fn(),sync:vi.fn()}));
vi.mock('@capacitor/core',()=>({Capacitor:{isNativePlatform:()=>true}}));
vi.mock('@/lib/mini/social',()=>({miniBoard:mocks.board,syncMiniResults:mocks.sync}));
import { MiniLeaderboard } from './mini-leaderboard';
afterEach(cleanup);
beforeEach(()=>{mocks.board.mockReset();mocks.sync.mockReset();mocks.sync.mockResolvedValue(undefined);mocks.board.mockResolvedValue({month:'2026-12',leaders:[{name:'Native player',played:1,average:90,place:1,self:false}],self:null});});
describe('Mini native monthly board',()=>{
 it('reads real results using the puzzle language and applies the accepted-friends filter',async()=>{
 const view=render(<MiniLeaderboard appLanguage="en" gameLanguage="sv" date="2026-12-14" open/>);
 await view.findByText('Native player');expect(mocks.sync).toHaveBeenCalled();expect(mocks.board).toHaveBeenCalledWith('2026-12','2026-12-14','world','sv');
 fireEvent.click(view.getByRole('button',{name:'Friends'}));await waitFor(()=>expect(mocks.board).toHaveBeenLastCalledWith('2026-12','2026-12-14','friends','sv'));
 });
 it('changes language pools without changing the menu language',async()=>{
 const view=render(<MiniLeaderboard appLanguage="sv" gameLanguage="sv" date="2026-12-14" open/>);await view.findByText('Native player');
 view.rerender(<MiniLeaderboard appLanguage="sv" gameLanguage="en" date="2026-12-14" open/>);await waitFor(()=>expect(mocks.board).toHaveBeenLastCalledWith('2026-12','2026-12-14','world','en'));
 });
});
