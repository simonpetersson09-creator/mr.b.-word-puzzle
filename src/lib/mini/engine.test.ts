import { describe,it,expect } from 'vitest';
import { hintMini, mergeMini, miniSaveSchema, miniSize, miniLetters, miniSolved, miniStatistics, startMini, writeMiniLetter, wrongMiniCells, type MiniPuzzle } from './engine';
const puzzle: MiniPuzzle = { id:'sv-1',language:'sv',cells:['S','O','L',...Array<null>(22).fill(null)],entries:[{number:1,direction:'across',cells:[0,1,2],answer:'SOL',clue:'Lyser på dagen'}] };
describe('Mini Crossword rules',()=>{
 it('only finishes when every white cell is correct',()=>{ let s=startMini('2026-12-13',puzzle);s=writeMiniLetter(s,0,'S');s=writeMiniLetter(s,1,'O');s=writeMiniLetter(s,2,'X');expect(s.finished).toBe(false);expect(wrongMiniCells(s)).toEqual([2]);s=writeMiniLetter(s,2,'L');expect(s.finished).toBe(true);expect(miniSolved(puzzle,s.letters)).toBe(true);expect(writeMiniLetter(s,0,'X')).toBe(s); });
 it('never writes in black cells or splits composed letters',()=>{ const s=startMini('2026-12-13',puzzle);expect(writeMiniLetter(s,5,'A')).toBe(s);expect(writeMiniLetter(s,0,'AB')).toBe(s);expect(miniLetters('क्ष')).toHaveLength(1);expect(miniLetters('Å')).toHaveLength(1); });
 it('records assistance and excludes assisted solves from best time',()=>{ let s=startMini('2026-12-13',puzzle);for(const cell of [0,1,2])s=hintMini(s,cell);expect(s.hints).toBe(3);expect(s.finished).toBe(true);expect(miniStatistics({[s.date]:s})).toEqual({played:1,helped:1,best:null}); });
 it('preserves completed rounds when a stale backup arrives',()=>{const s={...startMini('2026-12-13',puzzle),finished:true,letters:['S','O','L',...Array<string>(22).fill('')]};const valid={...s,puzzle:{...puzzle,entries:[...puzzle.entries,...puzzle.entries]}};const stale={...valid,finished:false,updatedAt:valid.updatedAt+1000};expect(mergeMini({[valid.date]:valid},{[valid.date]:stale})[valid.date]).toEqual(valid);expect(mergeMini({}, {[valid.date]:valid})[valid.date]).toEqual(valid);});
 it('never treats an unfinished game as a played result',()=>{expect(miniStatistics({'2026-12-13':startMini('2026-12-13',puzzle)}).played).toBe(0);});
 it('supports a complete 6×6 save without changing legacy 5×5 snapshots',()=>{
 const larger:MiniPuzzle={id:'mini-v2:sv:2026-12-14',language:'sv',cells:Array<string>(36).fill('A'),entries:[{number:1,direction:'across',cells:[30,31,32,33,34,35],answer:'AAAAAA',clue:'Test'},{number:2,direction:'down',cells:[5,11,17,23,29,35],answer:'AAAAAA',clue:'Test'}]};
 let next=startMini('2026-12-14',larger,1);for(let i=0;i<36;i++)next=writeMiniLetter(next,i,'A',2);
 expect(miniSize(larger)).toBe(6);expect(next.finished).toBe(true);expect(miniSaveSchema.safeParse(next).success).toBe(true);
 const old=startMini('2026-12-13',{...puzzle,entries:[...puzzle.entries,...puzzle.entries]},1);old.letters[0]='S';
 const merged=mergeMini({[old.date]:old},{[next.date]:next});expect(merged[old.date]).toEqual(old);expect(merged[next.date]).toEqual(next);expect(miniSize(merged[old.date]!.puzzle)).toBe(5);
 expect(miniSaveSchema.safeParse({...next,letters:Array<string>(25).fill('A')}).success).toBe(false);
 });

});
