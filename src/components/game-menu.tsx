import { CircleHelp, Menu, Gamepad2, Check, Grid2x2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from '@/components/ui/sheet';
import { useState } from 'react';
import { huntCopy } from '@/components/word-hunt';
import type { Language } from '@/lib/i18n/languages';

const copy: Partial<Record<Language,{menu:string;how:string;games:string;current:string;daily?:string}>> = {
  sv:{menu:'Meny',how:'Hur spelar man?',games:'Våra spel',current:'Spelas nu',daily:'1 spel per dag · 2 min'},
  en:{menu:'Menu',how:'How to play',games:'Our games',current:'Playing now',daily:'1 game a day · 2 min'},
  no:{menu:'Meny',how:'Hvordan spiller man?',games:'Våre spill',current:'Spilles nå'},
  da:{menu:'Menu',how:'Sådan spiller du',games:'Vores spil',current:'Spilles nu'},
  fi:{menu:'Valikko',how:'Näin pelaat',games:'Pelimme',current:'Pelaat nyt'},
  de:{menu:'Menü',how:'So wird gespielt',games:'Unsere Spiele',current:'Wird gespielt'},
  fr:{menu:'Menu',how:'Comment jouer',games:'Nos jeux',current:'En cours'},
  es:{menu:'Menú',how:'Cómo jugar',games:'Nuestros juegos',current:'Jugando ahora'},
};
export const menuCopy = (l: Language) => ({...copy.en!, ...copy[l]});

export function GameMenu({ language, disabled, onRules, game, onGame }: { language: Language; disabled?: boolean; onRules: () => void; game: 'word' | 'hunt'; onGame: (g: 'word' | 'hunt') => void }) {
  const [open, setOpen] = useState(false); const c = menuCopy(language);
  return <>
    <Button className="tool-button" variant="ghost" disabled={disabled} aria-label={c.menu} title={c.menu} onClick={() => setOpen(true)}><Menu /></Button>
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetContent side="left" className="game-menu">
        <SheetHeader><SheetTitle>Mr.B. Word Puzzle</SheetTitle><SheetDescription className="sr-only">{c.menu}</SheetDescription></SheetHeader>
        <button type="button" className="game-menu-item" onClick={() => { setOpen(false); onRules(); }}><CircleHelp /><span>{c.how}</span></button>
        <h3 className="game-menu-heading">{c.games}</h3>
        {([['word', 'Mr.B. Word Puzzle', Gamepad2, null], ['hunt', huntCopy(language).title, Grid2x2, c.daily]] as const).map(([id, name, Icon, sub]) =>
          <button key={id} type="button" className={`game-menu-item ${game === id ? 'game-menu-current' : ''}`} aria-current={game === id ? 'page' : undefined} onClick={() => { setOpen(false); onGame(id); }}><Icon /><span>{name}</span>{game === id ? <small><Check size={14} /> {c.current}</small> : sub && <small>{sub}</small>}</button>)}
      </SheetContent>
    </Sheet>
  </>;
}
