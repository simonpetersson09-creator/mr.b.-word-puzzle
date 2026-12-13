import fs from 'node:fs';
import path from 'node:path';
// Editorial packs are original clues, not translations of someone else's puzzle.
const input = process.argv[2] ?? 'src/lib/mini/editorial';
const output = process.argv[3] ?? '/tmp/mini-catalogs';
const segmenter = new Intl.Segmenter(undefined,{granularity:'grapheme'});
const letterCache = new Map();
const letters = text => { if (!letterCache.has(text)) letterCache.set(text,[...segmenter.segment(text.normalize('NFC'))].map(s=>s.segment)); return letterCache.get(text); };
fs.mkdirSync(output,{recursive:true});
let seed=371925;
const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
const shuffle=list=>[...list].sort(()=>random()-.5);
function place(grid,used,word,direction,start) {
 const chars=letters(word),step=direction==='across'?1:5;
 if(start<0||start>=25||chars.length<2||chars.length>5)return null;
 if(direction==='across'&&start%5+chars.length>5||direction==='down'&&Math.floor(start/5)+chars.length>5)return null;
 const cells=chars.map((_,i)=>start+i*step),before=start-step,after=start+chars.length*step;
 if(direction==='across'?(start%5>0&&grid[before]||after%5>0&&after<25&&grid[after]):(before>=0&&grid[before]||after<25&&grid[after]))return null;
 let crosses=0,newCells=0;
 for(let i=0;i<cells.length;i++){
  const cell=cells[i],existing=grid[cell];
  if(existing){if(existing!==chars[i]||(used[cell]??[]).includes(direction))return null;crosses++;}
  else{
   newCells++;
   const sides=direction==='across'?[cell-5,cell+5]:[cell%5>0?cell-1:-1,cell%5<4?cell+1:-1];
   if(sides.some(s=>s>=0&&s<25&&grid[s]))return null;
  }
 }
 if(!newCells||(grid.some(Boolean)&&!crosses))return null;
 return cells;
}
function generate(words) {
 const grid=Array(25).fill(null),used=Array.from({length:25},()=>[]),entries=[];
 const available=shuffle(Object.keys(words).filter(w=>letters(w).length>=2&&letters(w).length<=5));
 const first=available.shift();if(!first)return null;
 const firstChars=letters(first),start=10+Math.floor((5-firstChars.length)/2);
 const put=(word,direction,cells)=>{letters(word).forEach((c,i)=>{grid[cells[i]]=c;used[cells[i]].push(direction);});entries.push({direction,cells,answer:word,clue:words[word]});};
 put(first,'across',firstChars.map((_,i)=>start+i));
 for(let round=0;round<4;round++)for(const word of available){
  if(entries.some(e=>e.answer===word))continue;
  const chars=letters(word),candidates=[];
  for(let cell=0;cell<25;cell++)if(grid[cell])for(let i=0;i<chars.length;i++)if(chars[i]===grid[cell])for(const direction of ['across','down']){
   const start=cell-i*(direction==='across'?1:5),cells=place(grid,used,word,direction,start);
   if(cells)candidates.push({direction,cells});
  }
  const candidate=shuffle(candidates)[0];if(candidate)put(word,candidate.direction,candidate.cells);
 }
 const starts=[...new Set(entries.map(e=>e.cells[0]))].sort((a,b)=>a-b);
 return {cells:grid,entries:entries.map(e=>({number:starts.indexOf(e.cells[0])+1,...e})).sort((a,b)=>a.number-b.number||a.direction.localeCompare(b.direction))};
}
for(const file of fs.readdirSync(input).filter(f=>f.endsWith('.json')).sort()){
 const packs=JSON.parse(fs.readFileSync(path.join(input,file),'utf8'));
 for(const [language,pack] of Object.entries(packs)){
  const found=new Map();
  for(let attempt=0;attempt<1500;attempt++){
   const puzzle=generate(pack.words);if(!puzzle||puzzle.entries.length<4)continue;
   const signature=JSON.stringify(puzzle.cells);if(!found.has(signature))found.set(signature,puzzle);
  }
  const options=[...found.values()].sort((a,b)=>b.entries.length-a.entries.length||b.cells.filter(Boolean).length-a.cells.filter(Boolean).length);
  if(options.length<62)throw new Error(`${language}: only ${options.length} unique boards`);
  const puzzles={};
  for(let index=0;index<62;index++){
   const date=new Date(Date.UTC(2026,11,13+index)).toISOString().slice(0,10);
   puzzles[date]={id:`mini-v1:${language}:${date}`,language,...options[index]};
  }
  const destination=path.join(output,`${language}.json`);
  if(fs.existsSync(destination))throw new Error(`Refusing to replace frozen catalog: ${destination}. Generate into a fresh temporary folder and append reviewed future dates.`);
  fs.writeFileSync(destination,JSON.stringify({copy:pack.copy,puzzles}));
  console.log(language,options.length,'unique grids;',options[0].entries.length,'to',options[61].entries.length,'words');
 }
}
