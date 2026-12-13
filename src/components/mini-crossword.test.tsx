import {act,cleanup,fireEvent,render,waitFor} from '@testing-library/react';
import {afterEach,describe,it,expect,vi} from 'vitest';
import sv from '@/lib/mini/catalogs/sv.json';
import {startMini,type MiniSave,type MiniPuzzle} from '@/lib/mini/engine';
import type {MiniCatalog} from '@/lib/mini/catalog';
const state=vi.hoisted(()=>({saves:{} as Record<string,MiniSave>,notify:()=>{},ad:vi.fn(async()=>{}),save:vi.fn(async()=>{})}));
vi.mock('@/lib/mini/storage',()=>({initializeMini:async()=>{},loadMini:()=>state.saves,subscribeMini:(fn:()=>void)=>{state.notify=fn;return()=>{};},saveMini:async(s:MiniSave)=>{state.saves={...state.saves,[s.date]:s};state.notify();await state.save();}}));
vi.mock('@/lib/mini/catalog',async original=>({...await original<typeof import('@/lib/mini/catalog')>(),loadMiniCatalog:async()=>sv as MiniCatalog}));
vi.mock('@/lib/native/interstitial',()=>({initializeAds:async()=>{},dailyAds:{preload:vi.fn(),afterResult:state.ad}}));
import {MiniCrossword} from './mini-crossword';
afterEach(()=>{cleanup();state.saves={};state.ad.mockReset();state.save.mockReset();});
const day='2026-12-13',puzzle=sv.puzzles[day] as MiniPuzzle;
describe('Mini Crossword result exit',()=>{
 it('persists the completed crossword and hides results until the ad is dismissed',async()=>{
 let dismiss=()=>{};state.ad.mockImplementationOnce(()=>new Promise<void>(resolve=>{dismiss=resolve;}));
 const s=startMini(day,puzzle);s.letters=puzzle.cells.map(c=>c??'');const last=puzzle.cells.findIndex(Boolean);s.letters[last]='';state.saves={[day]:s};
 const panel=vi.fn(),busy=vi.fn();const view=render(<MiniCrossword date={day} language="sv" panel={null} onPanel={panel} onBusy={busy} onSave={()=>{}}/>);
 const cell=await view.findByRole('button',{name:`${Math.floor(last/5)+1}, ${last%5+1}: ${sv.copy.empty}`});fireEvent.click(cell);fireEvent.click(view.getByRole('button',{name:puzzle.cells[last]!,exact:true}));
 await waitFor(()=>expect(state.ad).toHaveBeenCalledWith(`mini:${day}`,true));expect(state.saves[day]?.finished).toBe(true);expect(view.queryByRole('heading',{name:sv.copy.done})).toBeNull();expect(panel).not.toHaveBeenCalled();expect(busy).toHaveBeenCalledWith(true);
 await act(async()=>dismiss());expect(panel).toHaveBeenCalledWith('stats');expect(busy).toHaveBeenLastCalledWith(false);
 });
 it('opens results when no ad is available and never replays ads for restored games',async()=>{
 const completed={...startMini(day,puzzle),letters:puzzle.cells.map(c=>c??''),finished:true};state.saves={[day]:completed};const panel=vi.fn();const view=render(<MiniCrossword date={day} language="en" panel={null} onPanel={panel} onBusy={()=>{}} onSave={()=>{}}/>);await view.findByRole('heading',{name:sv.copy.done});expect(state.ad).not.toHaveBeenCalled();fireEvent.click(view.getByRole('button',{name:sv.copy.stats,exact:true}));expect(panel).toHaveBeenCalledWith('stats');expect(view.queryByRole('button',{name:sv.copy.start})).toBeNull();
 });
});
