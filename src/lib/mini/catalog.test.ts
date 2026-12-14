import {describe,it,expect} from 'vitest';
import {huntLanguages} from '@/lib/hunt/languages';
import {gameDate} from '@/lib/ord/engine';
import {miniLetters,miniSolved,puzzleSchema} from './engine';
import {loadMiniCatalog,type MiniCatalog} from './catalog';
type EditorialApproval = { reviewedAnswers:string[]; excludedAnswers:string[] };
const reviewFiles = import.meta.glob('./catalog-review-v2.json',{eager:true,import:'default'}) as Record<string,Record<string,EditorialApproval>>;
const approvals = reviewFiles['./catalog-review-v2.json']!;
const epochs = { legacy: import.meta.glob('./catalogs/*.json',{eager:true,import:'default'}) as Record<string,MiniCatalog>, current: import.meta.glob('./catalogs-v2/*.json',{eager:true,import:'default'}) as Record<string,MiniCatalog> };
describe.each(Object.entries(epochs))('Frozen %s daily mini crosswords',(epoch,catalogs)=>{
 it('has the exact same 32 playable languages and 62 different dated boards per language',()=>{expect(Object.keys(catalogs)).toHaveLength(32);for(const lang of huntLanguages){const catalog=catalogs[`./${epoch==='legacy'?'catalogs':'catalogs-v2'}/${lang}.json`];expect(catalog).toBeDefined();const puzzles=Object.values(catalog!.puzzles);expect(puzzles).toHaveLength(62);expect(new Set(puzzles.map(p=>JSON.stringify(p.cells))).size).toBe(62);}});
 it.each(huntLanguages)('gives every crossing and white cell a real clued word, with no unlisted accidental words: %s',(lang)=>{const catalog=catalogs[`./${epoch==='legacy'?'catalogs':'catalogs-v2'}/${lang}.json`]!;for(const puzzle of Object.values(catalog.puzzles)){
  expect(puzzleSchema.safeParse(puzzle).success,puzzle.id).toBe(true);
  expect(puzzle.cells,puzzle.id).toHaveLength(epoch==='legacy'?25:36);
  if(epoch==='current'){expect(puzzle.cells.filter(c=>c===null).length,puzzle.id).toBeLessThanOrEqual(12);expect(puzzle.id).toMatch(/^mini-v2:/);}
  expect(puzzle.entries.length,puzzle.id).toBeGreaterThanOrEqual(4);
  const listed=new Set(puzzle.entries.map(e=>`${e.direction}:${e.cells.join(',')}`));
  for(const entry of puzzle.entries){expect(entry.cells.map(i=>puzzle.cells[i]).join(''),puzzle.id).toBe(entry.answer);expect(miniLetters(entry.answer).length).toBe(entry.cells.length);expect(entry.clue.length).toBeGreaterThan(0);}
  const n=Math.round(Math.sqrt(puzzle.cells.length));for(const direction of ['across','down'])for(let axis=0;axis<n;axis++){let run:number[]=[];const check=()=>{if(run.length>=2)expect(listed.has(`${direction}:${run.join(',')}`),`${puzzle.id} ${direction} ${run}`).toBe(true);run=[];};for(let pos=0;pos<=n;pos++){const i=direction==='across'?axis*n+pos:pos*n+axis;if(pos<n&&puzzle.cells[i])run.push(i);else check();}}
  const white=puzzle.cells.flatMap((c,i)=>c?[i]:[]),seen=new Set<number>(),queue=[white[0]!];while(queue.length){const i=queue.pop()!;if(seen.has(i))continue;seen.add(i);const m=Math.round(Math.sqrt(puzzle.cells.length));for(const n of [i-m,i+m,...(i%m?[i-1]:[]),...(i%m<m-1?[i+1]:[])])if(n>=0&&n<puzzle.cells.length&&puzzle.cells[n]&&!seen.has(n))queue.push(n);}
  expect(seen.size,puzzle.id).toBe(white.length);for(const i of white){expect(miniLetters(puzzle.cells[i]!).length).toBe(1);expect(puzzle.entries.some(e=>e.cells.includes(i))).toBe(true);}expect(miniSolved(puzzle,puzzle.cells.map(c=>c??''))).toBe(true);
 }});
 it('uses the common local 03.00 day boundary',()=>{expect(gameDate(new Date(2026,11,14,2,59))).toBe('2026-12-13');expect(gameDate(new Date(2026,11,14,3,0))).toBe('2026-12-14');});
 it('keeps each catalog in its own language and uses the current board size in start copy',()=>{
  for(const lang of huntLanguages){const catalog=catalogs[`./${epoch==='legacy'?'catalogs':'catalogs-v2'}/${lang}.json`]!;
   for(const puzzle of Object.values(catalog.puzzles))expect(puzzle.language).toBe(lang);
   if(epoch==='current'){expect(catalog.copy.intro).not.toMatch(/5\s*[×x]\s*5/);expect(catalog.copy.intro).toMatch(/6\s*[×x]\s*6/);}
  }
 });

});
describe('Reviewed 6×6 answer policy',()=>{
 it('permits only independently reviewed answers from the same language and rejects excluded answers',()=>{
  expect(Object.keys(approvals)).toHaveLength(32);
  for(const lang of huntLanguages){
   const policy=approvals[lang]!;
   const allowed=new Set(policy.reviewedAnswers),excluded=new Set(policy.excludedAnswers);
   const catalog=epochs.current[`./catalogs-v2/${lang}.json`]!;
   for(const puzzle of Object.values(catalog.puzzles))for(const entry of puzzle.entries){
    expect(allowed.has(entry.answer),`${puzzle.id}: ${entry.answer}`).toBe(true);
    expect(excluded.has(entry.answer),`${puzzle.id}: ${entry.answer}`).toBe(false);
   }
  }
 });
 it('keeps English-only and flagged inappropriate answers out of Swedish approvals',()=>{
  for(const answer of ['ABOUT','HOUSE','KUK','AGA','ANAL'])expect(approvals['sv']!.reviewedAnswers).not.toContain(answer);
 });
 it('loads the new frozen size for a round that has not started',async()=>{
  const catalog=await loadMiniCatalog('sv');
  expect(catalog?.puzzles['2026-12-13']?.cells).toHaveLength(36);
  expect(catalog?.puzzles['2026-12-13']?.id).toBe('mini-v2:sv:2026-12-13');
 });
});
