import {beforeEach,describe,it,expect,vi} from 'vitest';
import sv from './catalogs/sv.json';
import {hintMini,startMini,writeMiniLetter,type MiniPuzzle} from './engine';
const native=vi.hoisted(()=>({raw:null as string|null,fail:false,set:vi.fn(async()=>{})}));
vi.mock('@capacitor/core',()=>({Capacitor:{isNativePlatform:()=>true}}));
vi.mock('@capacitor/preferences',()=>({Preferences:{get:async()=>{if(native.fail)throw new Error('read failed');return{value:native.raw};},set:native.set}}));
beforeEach(()=>{vi.resetModules();localStorage.clear();native.raw=null;native.fail=false;native.set.mockClear();});
describe('Mini native recovery',()=>{
 it('restores and persists hinted-cell locks in the native copy',async()=>{
 const s=hintMini(startMini('2026-12-13',sv.puzzles['2026-12-13'] as MiniPuzzle),0);
 native.raw=JSON.stringify({[s.date]:s});const storage=await import('./storage');await storage.initializeMini();const restored=storage.loadMini()[s.date]!;
 expect(restored.hintedCells).toEqual([0]);expect(writeMiniLetter(restored,0,'')).toBe(restored);expect(writeMiniLetter(restored,0,'X')).toBe(restored);
 await storage.saveMini(restored);expect(native.set).toHaveBeenCalledWith({key:'mrb-word-puzzle:mini-v1',value:JSON.stringify({[s.date]:restored})});
 });
 it('recovers completed native copies independently from a broken browser copy',async()=>{const s={...startMini('2026-12-13',sv.puzzles['2026-12-13'] as MiniPuzzle),letters:sv.puzzles['2026-12-13'].cells.map(c=>c??''),finished:true};native.raw=JSON.stringify({[s.date]:s});localStorage.setItem('mrb-word-puzzle:mini-v1','broken');const storage=await import('./storage');await storage.initializeMini();expect(storage.loadMini()[s.date]).toEqual(s);await storage.saveMini(s);expect(native.set).toHaveBeenCalledWith({key:'mrb-word-puzzle:mini-v1',value:JSON.stringify({[s.date]:s})});});
 it.each(['failed','unsupported'])('does not overwrite native recovery after %s reads',async kind=>{native.fail=kind==='failed';native.raw=JSON.stringify({version:2});const storage=await import('./storage');await expect(storage.initializeMini()).rejects.toThrow();await expect(storage.saveMini(startMini('2026-12-13',sv.puzzles['2026-12-13'] as MiniPuzzle))).rejects.toThrow('Native mini recovery unavailable');expect(native.set).not.toHaveBeenCalled();});
});
