import {describe,it,expect} from 'vitest';
import {huntLanguages} from '@/lib/hunt/languages';
import {loadMiniCatalog,spreadMiniCatalog,type MiniCatalog} from './catalog';
import schedule from './schedule-spread-v1.json';

const catalogs = import.meta.glob('./catalogs-v2/*.json',{eager:true,import:'default'}) as Record<string,MiniCatalog>;
const answers = (catalog:MiniCatalog,date:string) => new Set(catalog.puzzles[date]!.entries.map(e=>e.answer));
function repetitions(catalog:MiniCatalog,window:number) {
 const dates=Object.keys(catalog.puzzles).sort();
 const words=dates.map(date=>answers(catalog,date));
 const counts:number[]=[];
 let weighted=0;
 for(let i=0;i<dates.length;i++) {
  if(dates[i]!<schedule.epoch)continue;
  for(let j=Math.max(0,i-window);j<i;j++) {
   const count=[...words[i]!].filter(word=>words[j]!.has(word)).length;
   counts.push(count);weighted+=count**3*(window+1-(i-j));
  }
 }
 return {total:counts.reduce((a,b)=>a+b,0),max:Math.max(...counts),weighted};
}

describe('Frozen future Mini Crossword variation',()=>{
 it('starts on December 24 and covers exactly the same 32 languages',()=>{
  expect(schedule.epoch).toBe('2026-12-24');
  expect(Object.keys(schedule.languages).sort()).toEqual([...huntLanguages].sort());
 });
 it.each(huntLanguages)('spreads existing %s puzzles without changing history, content or availability',async language=>{
  const original=catalogs[`./catalogs-v2/${language}.json`]!;
  const before=JSON.stringify(original);
  const next=spreadMiniCatalog(original,language);
  expect(JSON.stringify(original)).toBe(before);
  expect(Object.keys(next.puzzles).sort()).toEqual(Object.keys(original.puzzles).sort());
  const mappings:Record<string,Record<string,string>>=schedule.languages;
  const mapping=mappings[language]!;
  const dates=Object.keys(original.puzzles).filter(date=>date>=schedule.epoch).sort();
  expect(Object.keys(mapping).sort()).toEqual(dates);
  expect(Object.values(mapping).sort()).toEqual(dates);
  for(const date of Object.keys(next.puzzles)) {
   expect(next.puzzles[date]).toEqual(original.puzzles[date<schedule.epoch?date:mapping[date]!]);
  }
  expect(Object.values(next.puzzles).map(p=>p.id).sort()).toEqual(Object.values(original.puzzles).map(p=>p.id).sort());
  expect(next.puzzles['2027-02-13']).toBeUndefined();
  expect(repetitions(next,7).total).toBeLessThan(repetitions(original,7).total);
  expect(repetitions(next,14).weighted).toBeLessThan(repetitions(original,14).weighted);
  expect(spreadMiniCatalog(original,language)).toEqual(next);
  if(language!=='sv')expect(await loadMiniCatalog(language)).toEqual(next);
 });
 it('substantially reduces Swedish repeated answers within seven days',async()=>{
  const original=catalogs['./catalogs-v2/sv.json']!;
  const next=spreadMiniCatalog(original,'sv');
  expect(repetitions(original,7).total).toBe(233);
  expect(repetitions(next,7).total).toBeLessThanOrEqual(70);
  expect(repetitions(next,7).max).toBeLessThanOrEqual(10);
 });
});