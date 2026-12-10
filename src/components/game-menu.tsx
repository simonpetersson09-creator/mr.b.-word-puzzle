import { CircleHelp, Menu, Gamepad2, Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from '@/components/ui/sheet';
import { useState } from 'react';
import type { Language } from '@/lib/i18n/languages';

const copy: Partial<Record<Language,{menu:string;how:string;games:string;current:string}>> = {
  sv:{menu:'Meny',how:'Hur spelar man?',games:'Våra spel',current:'Spelas nu'},
  en:{menu:'Menu',how:'How to play',games:'Our games',current:'Playing now'},
  no:{menu:'Meny',how:'Hvordan spiller man?',games:'Våre spill',current:'Spilles nå'},
  da:{menu:'Menu',how:'Sådan spiller du',games:'Vores spil',current:'Spilles nu'},
  fi:{menu:'Valikko',how:'Näin pelaat',games:'Pelimme',current:'Pelaat nyt'},
  de:{menu:'Menü',how:'So wird gespielt',games:'Unsere Spiele',current:'Wird gespielt'},
  fr:{menu:'Menu',how:'Comment jouer',games:'Nos jeux',current:'En cours'},
  es:{menu:'Menú',how:'Cómo jugar',games:'Nuestros juegos',current:'Jugando ahora'},
};
export const menuCopy = (l: Language) => copy[l] ?? copy.en!;

export function GameMenu({ language, disabled, onRules }: { language: Language; disabled?: boolean; onRules: () => void }) {
  const [open, setOpen] = useState(false); const c = menuCopy(language);
  return <>
    <Button className="tool-button" variant="ghost" disabled={disabled} aria-label={c.menu} title={c.menu} onClick={() => setOpen(true)}><Menu /></Button>
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetContent side="left" className="game-menu">
        <SheetHeader><SheetTitle>Mr.B. Word Puzzle</SheetTitle><SheetDescription className="sr-only">{c.menu}</SheetDescription></SheetHeader>
        <button type="button" className="game-menu-item" onClick={() => { setOpen(false); onRules(); }}><CircleHelp /><span>{c.how}</span></button>
        <h3 className="game-menu-heading">{c.games}</h3>
        <div className="game-menu-item game-menu-current" aria-current="page"><Gamepad2 /><span>Mr.B. Word Puzzle</span><small><Check size={14} /> {c.current}</small></div>
      </SheetContent>
    </Sheet>
  </>;
}
