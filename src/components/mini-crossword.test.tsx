import {act,cleanup,fireEvent,render,waitFor} from '@testing-library/react';
import {afterEach,describe,it,expect,vi} from 'vitest';
import sv from '@/lib/mini/catalogs/sv.json';
import {hintMini,miniSize,startMini,type MiniSave,type MiniPuzzle} from '@/lib/mini/engine';
import type {MiniCatalog} from '@/lib/mini/catalog';
const state=vi.hoisted(()=>({saves:{} as Record<string,MiniSave>,notify:()=>{},ad:vi.fn(async()=>{}),save:vi.fn(async()=>{})}));
vi.mock('@/lib/mini/storage',()=>({initializeMini:async()=>{},loadMini:()=>state.saves,subscribeMini:(fn:()=>void)=>{state.notify=fn;return()=>{};},saveMini:async(s:MiniSave)=>{state.saves={...state.saves,[s.date]:s};state.notify();await state.save();}}));
vi.mock('@/lib/mini/catalog',async original=>({...await original<typeof import('@/lib/mini/catalog')>(),loadMiniCatalog:async()=>sv as MiniCatalog}));
vi.mock('@/lib/mini/social',()=>({syncMiniResults:async()=>{}}));
vi.mock('@/lib/native/interstitial',()=>({initializeAds:async()=>{},dailyAds:{preload:vi.fn(),retarget:vi.fn(),afterResult:state.ad}}));
import {MiniCrossword} from './mini-crossword';
import {dailyAds} from '@/lib/native/interstitial';
afterEach(()=>{cleanup();state.saves={};state.ad.mockReset();state.save.mockReset();});
const day='2026-12-13',puzzle=sv.puzzles[day] as MiniPuzzle;
describe('Mini Crossword result exit',()=>{
 it('keeps a started future puzzle instead of replacing it with the dated catalog puzzle',async()=>{
 const future='2026-12-24';
 const saved=startMini(future,puzzle);saved.letters[puzzle.entries[0]!.cells[0]!]='X';
 state.saves={[future]:saved};
 const view=render(<MiniCrossword date={future} language="sv" panel={null} onPanel={()=>{}} onBusy={()=>{}} onSave={()=>{}}/>);
 await view.findByRole('button',{name:sv.copy.hint});
 expect(view.container.querySelector('.mini-clue-current p')?.textContent).toBe(puzzle.entries[0]!.clue);
 expect(state.saves[future]).toEqual(saved);
 expect(state.save).not.toHaveBeenCalled();
 expect(state.ad).not.toHaveBeenCalled();
 });
 it.each(['next','previous','Tab','ShiftTab'])('visits every unfinished clue using %s without looping at solved crossings',async method=>{
 const dense:MiniPuzzle={id:'clue-cycle',language:'sv',cells:Array<string>(36).fill('A'),entries:[
 ...Array.from({length:6},(_,row)=>({number:row+1,direction:'across' as const,cells:Array.from({length:6},(_,col)=>row*6+col),answer:'AAAAAA',clue:`Rad ${row+1}`})),
 ...Array.from({length:6},(_,col)=>({number:col+7,direction:'down' as const,cells:Array.from({length:6},(_,row)=>row*6+col),answer:'AAAAAA',clue:`Kolumn ${col+1}`}))]};
 const saved=startMini(day,dense);for(let i=6;i<18;i++)saved.letters[i]='A';state.saves={[day]:saved};
 const view=render(<MiniCrossword date={day} language="sv" panel={null} onPanel={()=>{}} onBusy={()=>{}} onSave={()=>{}}/>);
 await view.findByRole('button',{name:sv.copy.hint});
 const remaining=dense.entries.filter(e=>!['Rad 2','Rad 3'].includes(e.clue));
 const ordered=method==='previous'||method==='ShiftTab'?[remaining[0]!,...remaining.slice(1).reverse()]:remaining;
 for(let i=0;i<=ordered.length;i++){
 expect(view.container.querySelector('.mini-clue-current p')?.textContent).toBe(ordered[i%ordered.length]!.clue);
 if(method==='Tab'||method==='ShiftTab')fireEvent.keyDown(document.body,{key:'Tab',shiftKey:method==='ShiftTab'});
 else fireEvent.click(view.getByRole('button',{name:method==='next'?sv.copy.next:sv.copy.previous}));
 }
 });
 it.each(['button','keyboard'])('preserves green crossings and hinted letters when erasing with %s',async method=>{
 const dense:MiniPuzzle={id:'locked-cells',language:'sv',cells:Array<string>(36).fill('A'),entries:[
 {number:1,direction:'across',cells:[0,1,2,3,4,5],answer:'AAAAAA',clue:'Grönt ord'},
 {number:1,direction:'down',cells:[0,6,12,18,24,30],answer:'AAAAAA',clue:'Olöst korsande ord'}]};
 let saved=startMini(day,dense);for(let i=0;i<6;i++)saved.letters[i]='A';saved=hintMini(saved,6);state.saves={[day]:saved};
 const view=render(<MiniCrossword date={day} language="sv" panel={null} onPanel={()=>{}} onBusy={()=>{}} onSave={()=>{}}/>);
 fireEvent.click(await view.findByRole('button',{name:`3, 1: ${sv.copy.empty}`}));
 const erase=()=>method==='button'?fireEvent.click(view.getByRole('button',{name:sv.copy.erase})):fireEvent.keyDown(document.body,{key:'Backspace'});
 erase();expect(state.saves[day]?.letters.slice(0,7)).toEqual(Array<string>(7).fill('A'));
 fireEvent.click(view.getByRole('button',{name:'2, 1: A'}));erase();expect(state.saves[day]?.letters[6]).toBe('A');
 fireEvent.click(view.getByRole('button',{name:'1, 1: A'}));erase();expect(state.saves[day]?.letters[0]).toBe('A');
 if(method==='button')fireEvent.click(view.getByRole('button',{name:/^B$/}));else fireEvent.keyDown(document.body,{key:'B'});
 await waitFor(()=>expect(state.saves[day]?.letters[12]).toBe('B'));expect(state.saves[day]?.letters[0]).toBe('A');expect(state.saves[day]?.letters[6]).toBe('A');
 erase();await waitFor(()=>expect(state.saves[day]?.letters[12]).toBe(''));expect(state.saves[day]?.hintedCells).toEqual([6]);expect(state.saves[day]?.hints).toBe(1);
 });
 it.each(['button','Escape'])('closes the hint confirmation with %s without an ad or assistance',async method=>{
 state.saves={[day]:startMini(day,puzzle)};
 const view=render(<MiniCrossword date={day} language="sv" panel={null} onPanel={()=>{}} onBusy={()=>{}} onSave={()=>{}}/>);
 fireEvent.click(await view.findByRole('button',{name:sv.copy.hint}));
 const dialog=view.getByRole('dialog',{name:sv.copy.hint});
 expect(state.ad).not.toHaveBeenCalled();
 if(method==='button')fireEvent.click(view.getByText('Stäng'));else fireEvent.keyDown(dialog,{key:'Escape'});
 await waitFor(()=>expect(view.queryByRole('dialog',{name:sv.copy.hint})).toBeNull());
 expect(state.ad).not.toHaveBeenCalled();expect(state.saves[day]?.hints).toBe(0);expect(state.saves[day]?.letters.every(c=>!c)).toBe(true);
 });
 it('reveals exactly one new letter even if the selected letter is already correct',async()=>{
 const saved=startMini(day,puzzle),first=puzzle.entries[0]!.cells[0]!;saved.letters[first]=puzzle.cells[first]!;state.saves={[day]:saved};
 const view=render(<MiniCrossword date={day} language="sv" appLanguage="en" panel={null} onPanel={()=>{}} onBusy={()=>{}} onSave={()=>{}}/>);
 fireEvent.click(await view.findByRole('button',{name:'Hint'}));
 fireEvent.click(view.getByRole('button',{name:'Watch ad for hint'}));
 await waitFor(()=>expect(state.saves[day]?.hints).toBe(1));
 expect(state.saves[day]?.letters.filter(Boolean)).toHaveLength(2);expect(state.saves[day]?.letters[first]).toBe(puzzle.cells[first]);
 });
 it('briefly rejects a filled wrong word without revealing letters or recording assistance',async()=>{
 const saved=startMini(day,puzzle),word=puzzle.entries[0]!;
 for(const at of word.cells.slice(0,-1))saved.letters[at]='Q';
 state.saves={[day]:saved};
 const view=render(<MiniCrossword date={day} language="sv" panel={null} onPanel={()=>{}} onBusy={()=>{}} onSave={()=>{}}/>);
 const last=word.cells[word.cells.length-1]!;
 fireEvent.click(await view.findByRole('button',{name:`${Math.floor(last/miniSize(puzzle))+1}, ${last%miniSize(puzzle)+1}: ${sv.copy.empty}`}));
 fireEvent.click(view.getByRole('button',{name:/^Q$/}));
 await waitFor(()=>expect(view.container.querySelectorAll('.mini-reject').length).toBe(word.cells.length));
 expect(word.cells.map(at=>state.saves[day]?.letters[at])).toEqual(word.cells.map(()=>'Q'));
 expect(state.saves[day]?.hints).toBe(0);expect(state.saves[day]?.checks).toBe(0);
 expect(state.saves[day]?.finished).toBe(false);expect(state.ad).not.toHaveBeenCalled();
 await waitFor(()=>expect(view.container.querySelectorAll('.mini-reject').length).toBe(0));
 });
 it('keeps the saved Swedish puzzle and guesses when the menu language changes',async()=>{
 const saved=startMini(day,puzzle);saved.letters[puzzle.entries[0]!.cells[0]!]=puzzle.entries[0]!.answer[0]!;state.saves={[day]:saved};
 const props={date:day,language:'en' as const,panel:null,onPanel:()=>{},onBusy:()=>{},onSave:()=>{}};
 const view=render(<MiniCrossword {...props} appLanguage="en"/>);
 await view.findByRole('button',{name:'Hint'});
 const before=structuredClone(state.saves[day]);
 view.rerender(<MiniCrossword {...props} appLanguage="sv"/>);
 await view.findByRole('button',{name:sv.copy.hint});
 expect(state.saves[day]?.puzzle).toEqual(before?.puzzle);expect(state.saves[day]?.letters).toEqual(before?.letters);expect(state.saves[day]?.puzzle.language).toBe('sv');expect(state.ad).not.toHaveBeenCalled();
 });

 it.each(['close','Escape'])('cancels the start dialog with %s without starting or requesting ads',async method=>{
 const cancel=vi.fn();vi.mocked(dailyAds.preload).mockClear();
 const view=render(<MiniCrossword date={day} language="sv" panel={null} onPanel={()=>{}} onBusy={()=>{}} onSave={()=>{}} onCancelStart={cancel}/>);
 const dialog=await view.findByRole('dialog',{name:sv.copy.ready});
 if(method==='close')fireEvent.click(view.getByRole('button',{name:'Stäng'}));else fireEvent.keyDown(dialog,{key:'Escape'});
 expect(cancel).toHaveBeenCalledTimes(1);expect(state.saves).toEqual({});expect(state.save).not.toHaveBeenCalled();expect(state.ad).not.toHaveBeenCalled();expect(dailyAds.preload).not.toHaveBeenCalled();
 });

 it('persists the completed crossword and hides results until the ad is dismissed',async()=>{
 let dismiss=()=>{};state.ad.mockImplementationOnce(()=>new Promise<void>(resolve=>{dismiss=resolve;}));
 const s=startMini(day,puzzle);s.letters=puzzle.cells.map(c=>c??'');const last=puzzle.cells.findIndex(Boolean);s.letters[last]='';state.saves={[day]:s};
 const panel=vi.fn(),busy=vi.fn();const view=render(<MiniCrossword date={day} language="sv" panel={null} onPanel={panel} onBusy={busy} onSave={()=>{}}/>);
 const cell=await view.findByRole('button',{name:`${Math.floor(last/miniSize(puzzle))+1}, ${last%miniSize(puzzle)+1}: ${sv.copy.empty}`});fireEvent.click(cell);fireEvent.click(view.getByRole('button',{name:puzzle.cells[last]!}));
 await waitFor(()=>expect(state.ad).toHaveBeenCalledWith(`mini:${day}`,true));expect(state.saves[day]?.finished).toBe(true);expect(view.queryByRole('heading',{name:sv.copy.done})).toBeNull();expect(panel).not.toHaveBeenCalled();expect(view.queryByRole('timer')).toBeNull();expect(busy).toHaveBeenCalledWith(true);
 await act(async()=>dismiss());expect(panel).toHaveBeenCalledWith('stats');expect(busy).toHaveBeenLastCalledWith(false);
 });
 it('opens results when no ad is available and never replays ads for restored games',async()=>{
 const completed={...startMini(day,puzzle),letters:puzzle.cells.map(c=>c??''),finished:true};state.saves={[day]:completed};const panel=vi.fn();const view=render(<MiniCrossword date={day} language="en" appLanguage="sv" panel={null} onPanel={panel} onBusy={()=>{}} onSave={()=>{}}/>);await view.findByRole('heading',{name:sv.copy.done});expect(view.getByRole('timer').textContent).toMatch(/^\d{2}:\d{2}:\d{2}$/);expect(state.ad).not.toHaveBeenCalled();fireEvent.click(view.getByRole('button',{name:sv.copy.stats}));expect(panel).toHaveBeenCalledWith('stats');expect(view.queryByRole('button',{name:sv.copy.start})).toBeNull();
 });
 it('addresses the sixth row and column and never wraps arrows across a row',async()=>{
 const dense:MiniPuzzle={id:'mini-v2:sv:test',language:'sv',cells:Array<string>(36).fill('A'),entries:[
 {number:1,direction:'across',cells:[0,1,2,3,4,5],answer:'AAAAAA',clue:'Test'},
 {number:2,direction:'across',cells:[30,31,32,33,34,35],answer:'AAAAAA',clue:'Test'},
 {number:3,direction:'down',cells:[5,11,17,23,29,35],answer:'AAAAAA',clue:'Test'}]};
 state.saves={[day]:startMini(day,dense)};
 const view=render(<MiniCrossword date={day} language="sv" panel={null} onPanel={()=>{}} onBusy={()=>{}} onSave={()=>{}}/>);
 const last=await view.findByRole('button',{name:`6, 6: ${sv.copy.empty}`});fireEvent.click(last);fireEvent.keyDown(document.body,{key:'ArrowRight'});expect(last.getAttribute('aria-pressed')).toBe('true');
 fireEvent.keyDown(document.body,{key:'ArrowUp'});expect(view.getByRole('button',{name:`5, 6: ${sv.copy.empty}`}).getAttribute('aria-pressed')).toBe('true');
 fireEvent.keyDown(document.body,{key:'A'});await waitFor(()=>expect(state.saves[day]?.letters[29]).toBe('A'));
 expect(state.saves[day]?.puzzle).toEqual(dense);expect(state.saves[day]?.letters).toHaveLength(36);
 });

 it('waits for a hint ad before revealing the letter and ignores repeated presses',async()=>{
 let dismiss=()=>{};state.ad.mockImplementationOnce(()=>new Promise<void>(resolve=>{dismiss=resolve;}));
 const saved=startMini(day,puzzle);state.saves={[day]:saved};const busy=vi.fn();
 const view=render(<MiniCrossword date={day} language="sv" panel={null} onPanel={()=>{}} onBusy={busy} onSave={()=>{}}/>);
 const hint=await view.findByRole('button',{name:sv.copy.hint});fireEvent.click(hint);
 expect(state.ad).not.toHaveBeenCalled();const watch=view.getByRole('button',{name:'Se annons för ledtråd'});fireEvent.click(watch);fireEvent.click(watch);
 expect(state.ad).toHaveBeenCalledTimes(1);expect(state.ad).toHaveBeenCalledWith(`mini:${day}:h1`,true);expect(state.saves[day]?.hints).toBe(0);expect(state.saves[day]?.letters.every(c=>!c)).toBe(true);
 await act(async()=>dismiss());await waitFor(()=>expect(state.saves[day]?.hints).toBe(1));const first=puzzle.entries[0]!.cells[0]!;expect(state.saves[day]?.letters[first]).toBe(puzzle.cells[first]);expect(busy).toHaveBeenLastCalledWith(false);
 });
 it('keeps results hidden after a solving hint until the separate completion ad closes',async()=>{
 let closeHint=()=>{},closeResult=()=>{};state.ad.mockImplementationOnce(()=>new Promise<void>(r=>{closeHint=r;})).mockImplementationOnce(()=>new Promise<void>(r=>{closeResult=r;}));
 const saved=startMini(day,puzzle);saved.letters=puzzle.cells.map(c=>c??'');const last=puzzle.entries[0]!.cells[0]!;saved.letters[last]='';state.saves={[day]:saved};const panel=vi.fn();
 const view=render(<MiniCrossword date={day} language="sv" panel={null} onPanel={panel} onBusy={()=>{}} onSave={()=>{}}/>);
 fireEvent.click(await view.findByRole('button',{name:sv.copy.hint}));fireEvent.click(view.getByRole('button',{name:'Se annons för ledtråd'}));await act(async()=>closeHint());
 await waitFor(()=>expect(state.ad).toHaveBeenCalledWith(`mini:${day}`,true));expect(state.saves[day]?.finished).toBe(true);expect(state.saves[day]?.hints).toBe(1);expect(panel).not.toHaveBeenCalled();expect(view.queryByRole('heading',{name:sv.copy.done})).toBeNull();
 await act(async()=>closeResult());expect(panel).toHaveBeenCalledWith('stats');
 });

});
