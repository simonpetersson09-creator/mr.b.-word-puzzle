import type { Language } from '@/lib/i18n/languages';
import type { MiniPuzzle } from './engine';
import spreadSchedule from './schedule-spread-v1.json';
export type MiniCopy = Record<'daily'|'time'|'solved'|'across'|'down'|'hint'|'check'|'erase'|'start'|'intro'|'next'|'previous'|'ready'|'done'|'again'|'stats'|'rules'|'rulesText'|'correct'|'incorrect'|'helped'|'best'|'played'|'empty'|'loading'|'unavailable'|'saveError',string>;
export type MiniCatalog = { copy: MiniCopy; puzzles: Record<string,MiniPuzzle> };
const loaders = import.meta.glob('./catalogs-v2/*.json', { import:'default' }) as Record<string,()=>Promise<MiniCatalog>>;
type MiniExpansion = {epoch:string;language:string;puzzles:Record<string,MiniPuzzle>};
const expansions = import.meta.glob('./expansions/*.json', {import:'default'}) as Record<string,()=>Promise<MiniExpansion>>;
/** The first frozen permutation remains intact underneath later content epochs. */
export function spreadMiniCatalog(catalog:MiniCatalog,language:Language):MiniCatalog {
 const schedules: Record<string,Record<string,string>> = spreadSchedule.languages;
 const schedule = schedules[language];
 if (!schedule) return catalog;
 const puzzles = {...catalog.puzzles};
 for (const [date,source] of Object.entries(schedule)) {
  const puzzle = catalog.puzzles[source];
  if (date >= spreadSchedule.epoch && puzzle) puzzles[date] = puzzle;
 }
 return {...catalog,puzzles};
}
export async function loadMiniCatalog(language: Language): Promise<MiniCatalog | null> {
 const loader = loaders[`./catalogs-v2/${language}.json`];
 if (!loader) return null;
 const catalog = spreadMiniCatalog(await loader(),language);
 const expansionLoader = expansions[`./expansions/${language}-v3.json`];
 if (!expansionLoader) return catalog;
 const expansion = await expansionLoader();
 if (expansion.language !== language) return catalog;
 const puzzles = {...catalog.puzzles};
 for (const [date,puzzle] of Object.entries(expansion.puzzles)) {
  if (date >= expansion.epoch) puzzles[date] = puzzle;
 }
 return {...catalog,puzzles};
}
export const miniFallback: MiniCopy = { daily:'Dagens mini',time:'Tid',solved:'Lösta ord',across:'Vågrätt',down:'Lodrätt',hint:'Ledtråd',check:'Kontrollera',erase:'Radera',start:'Starta',intro:'Ett litet korsord varje dag. Ingen tidsgräns – lös det i din egen takt.',next:'Nästa ledtråd',previous:'Föregående ledtråd',ready:'Dagens minikorsord',done:'Korsordet är löst!',again:'Nytt korsord klockan 03.00 · lokal tid',stats:'Statistik',rules:'Hur spelar man?',rulesText:'Tryck på en ruta och fyll i bokstäver efter ledtråden. Tryck igen för att växla mellan vågrätt och lodrätt. Ledtråd fyller i en bokstav; Kontrollera granskar dina svar. Hjälp markeras i statistiken. Ingen tidsgräns.',correct:'Alla ifyllda bokstäver är rätt.',incorrect:'Felaktiga bokstäver är markerade.',helped:'Med hjälp',best:'Bästa tid utan hjälp',played:'Lösta korsord',empty:'Skriv bokstäver',loading:'Laddar korsord…',unavailable:'Inget korsord är tillgängligt för detta datum och språk.',saveError:'Kopian kunde inte sparas. Ditt spel finns kvar här; försök igen innan du stänger appen.' };
