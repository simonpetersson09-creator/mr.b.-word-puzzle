import {describe,it,expect} from 'vitest';
import original from './catalogs-v2/sv.json';
import expansion from './expansions/sv-v3.json';
import editorial from './editorial-sv-v3.json';
import review from './catalog-review-sv-v3.json';
import oldReviews from './catalog-review-v2.json';
import {loadMiniCatalog} from './catalog';
import {hintMini,mergeMini,miniLetters,miniSaveSchema,puzzleSchema,startMini,type MiniPuzzle} from './engine';

const originalPuzzles:Record<string,MiniPuzzle>=Object.fromEntries(Object.entries(original.puzzles).map(([date,puzzle])=>[date,puzzleSchema.parse(puzzle)]));
const additions:Record<string,MiniPuzzle>=Object.fromEntries(Object.entries(expansion.puzzles).map(([date,puzzle])=>[date,puzzleSchema.parse(puzzle)]));
const newBoards=Object.values(additions).filter(p=>p.id.startsWith('mini-sv-v3:'));
const originalWords=new Set(Object.values(originalPuzzles).flatMap(p=>p.entries.map(e=>e.answer)));
const answers=(p:MiniPuzzle)=>new Set(p.entries.map(e=>e.answer));

describe('Swedish Mini Crossword content expansion',()=>{
 it('adds 40 unique new boards and 217 additional answers and retires near-duplicate old boards from future dates',async()=>{
  const catalog=(await loadMiniCatalog('sv'))!;
  expect(newBoards).toHaveLength(40);
  expect(Object.keys(catalog.puzzles)).toHaveLength(82);
  const ids=Object.values(catalog.puzzles).map(p=>p.id);
  expect(Object.values(additions).filter(p=>!p.id.startsWith('mini-sv-v3:'))).toHaveLength(31);
  expect(new Set(ids).size).toBe(82);
  expect(new Set(Object.values(catalog.puzzles).map(p=>JSON.stringify(p.cells))).size).toBe(82);
  const added=new Set(newBoards.flatMap(p=>p.entries.map(e=>e.answer)).filter(word=>!originalWords.has(word)));
  expect(added.size).toBe(217);
  for(const puzzle of newBoards)expect([...answers(puzzle)].filter(word=>!originalWords.has(word)).length).toBeGreaterThanOrEqual(4);
 });
 it('starts on December 24, preserves earlier dates and supplies every day through March 4',async()=>{
  const catalog=(await loadMiniCatalog('sv'))!;
  expect(expansion.epoch).toBe('2026-12-24');
  for(const [date,puzzle] of Object.entries(originalPuzzles))if(date<expansion.epoch)expect(catalog.puzzles[date]).toEqual(puzzle);
  expect(catalog.puzzles[expansion.epoch]!.id).toMatch(/^mini-sv-v3:/);
  const dates=Object.keys(catalog.puzzles).sort();
  expect(dates[0]).toBe('2026-12-13');expect(dates.at(-1)).toBe('2027-03-04');
  for(let i=1;i<dates.length;i++)expect(Date.parse(dates[i]!)-Date.parse(dates[i-1]!)).toBe(86400000);
  expect(catalog.puzzles['2027-03-05']).toBeUndefined();
  expect(await loadMiniCatalog('sv')).toEqual(catalog);
 });
 it('uses separate Swedish editorial approvals and the correct exact clue for every new answer',()=>{
  const approved=new Set([...oldReviews.sv.reviewedAnswers,...review.reviewedAnswers]);
  const excluded=new Set([...oldReviews.sv.excludedAnswers,...review.excludedAnswers]);
  const clues:Record<string,string>=editorial.words;
  expect(review.language).toBe('sv');expect(editorial.language).toBe('sv');
  for(const puzzle of newBoards)for(const entry of puzzle.entries){
   expect(puzzle.language).toBe('sv');
   expect(approved.has(entry.answer),entry.answer).toBe(true);
   expect(excluded.has(entry.answer),entry.answer).toBe(false);
   if(clues[entry.answer])expect(entry.clue).toBe(clues[entry.answer]);
   else expect(originalWords.has(entry.answer),entry.answer).toBe(true);
  }
 });
 it('keeps all crossings, clued runs, grapheme cells and connected 6×6 grids valid',()=>{
  for(const puzzle of Object.values(additions)){
   expect(puzzleSchema.safeParse(puzzle).success,puzzle.id).toBe(true);
   expect(puzzle.cells).toHaveLength(36);
   expect(puzzle.cells.filter(c=>c===null).length).toBeLessThanOrEqual(12);
   expect(puzzle.entries.length).toBeGreaterThanOrEqual(8);
   const listed=new Set(puzzle.entries.map(e=>`${e.direction}:${e.cells.join(',')}`));
   const starts=[...new Set(puzzle.entries.map(e=>e.cells[0]!))].sort((a,b)=>a-b);
   for(const entry of puzzle.entries){
    expect(entry.number).toBe(starts.indexOf(entry.cells[0]!)+1);
    expect(entry.cells.map(i=>puzzle.cells[i]).join('')).toBe(entry.answer);
    expect(miniLetters(entry.answer).length).toBe(entry.cells.length);
    expect(entry.clue.length).toBeGreaterThan(5);
   }
   for(const direction of ['across','down'])for(let axis=0;axis<6;axis++){
    let run:number[]=[];
    for(let pos=0;pos<=6;pos++){
     const cell=direction==='across'?axis*6+pos:pos*6+axis;
     if(pos<6&&puzzle.cells[cell])run.push(cell);
     else{if(run.length>=2)expect(listed.has(`${direction}:${run.join(',')}`),puzzle.id).toBe(true);run=[];}
    }
   }
   const white=puzzle.cells.flatMap((c,i)=>c?[i]:[]),seen=new Set<number>(),queue=[white[0]!];
   while(queue.length){const i=queue.pop()!;if(seen.has(i))continue;seen.add(i);
    for(const next of [i-6,i+6,...(i%6?[i-1]:[]),...(i%6<5?[i+1]:[])])if(next>=0&&next<36&&puzzle.cells[next]&&!seen.has(next))queue.push(next);
   }
   expect(seen.size,puzzle.id).toBe(white.length);
   for(const i of white){expect(miniLetters(puzzle.cells[i]!).length).toBe(1);expect(puzzle.entries.some(e=>e.cells.includes(i))).toBe(true);}
  }
 });
 it('shares at most one answer between any two rounds within seven days after the new epoch',async()=>{
  const catalog=(await loadMiniCatalog('sv'))!;
  const dates=Object.keys(catalog.puzzles).sort();
  for(let i=0;i<dates.length;i++)if(dates[i]!>=expansion.epoch){
   const current=answers(catalog.puzzles[dates[i]!]!);
   for(let j=Math.max(0,i-7);j<i;j++){
    const previous=answers(catalog.puzzles[dates[j]!]!);
    expect([...current].filter(word=>previous.has(word)).length,`${dates[j]} → ${dates[i]}`).toBeLessThanOrEqual(1);
   }
  }
 });
 it('never repeats an answer on consecutive days after the new epoch',async()=>{
  const catalog=(await loadMiniCatalog('sv'))!;
  const dates=Object.keys(catalog.puzzles).sort();
  for(let i=1;i<dates.length;i++)if(dates[i]!>=expansion.epoch){
   const previous=answers(catalog.puzzles[dates[i-1]!]!);
   expect([...answers(catalog.puzzles[dates[i]!]!)].filter(word=>previous.has(word)),`${dates[i-1]} → ${dates[i]}`).toEqual([]);
  }
 });
 it('keeps rounds that share five or more answers at least 28 days apart after the new epoch',async()=>{
  const catalog=(await loadMiniCatalog('sv'))!;
  const dates=Object.keys(catalog.puzzles).sort();
  for(let i=0;i<dates.length;i++)if(dates[i]!>=expansion.epoch){
   const current=answers(catalog.puzzles[dates[i]!]!);
   for(let j=Math.max(0,i-27);j<i;j++){
    const previous=answers(catalog.puzzles[dates[j]!]!);
    expect([...current].filter(word=>previous.has(word)).length,`${dates[j]} → ${dates[i]}`).toBeLessThan(5);
   }
  }
 });
 it('restores started old puzzles and hint locks without adopting the new dated crossword',async()=>{
  const date=expansion.epoch,puzzle=originalPuzzles[date]!;
  const save=hintMini(startMini(date,puzzle,100),puzzle.entries[0]!.cells[0]!);
  const restored=mergeMini({},JSON.parse(JSON.stringify({[date]:save})))[date]!;
  expect(miniSaveSchema.safeParse(restored).success).toBe(true);
  expect(restored).toEqual(save);
  expect(restored.puzzle.id).not.toBe((await loadMiniCatalog('sv'))!.puzzles[date]!.id);
 });
});