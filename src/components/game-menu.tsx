import { CircleHelp, Menu, Gamepad2, Check, Grid2x2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from '@/components/ui/sheet';
import { useState } from 'react';
import { huntCopy } from '@/lib/i18n/hunt-copy';
import type { Language } from '@/lib/i18n/languages';

export const menuCopy = (language: Language) => {
  const c = huntCopy(language);
  return { menu: c.menu, how: c.how, games: c.gamesMenu, current: c.current, daily: c.oneADay };
};

export function GameMenu({ language, disabled, onRules, game, onGame }: { language: Language; disabled?: boolean; onRules: () => void; game: 'word' | 'hunt' | 'mini'; onGame: (g: 'word' | 'hunt' | 'mini') => void }) {
  const [open, setOpen] = useState(false); const c = menuCopy(language);
  return <>
    <Button className="tool-button" variant="ghost" disabled={disabled} aria-label={c.menu} title={c.menu} onClick={() => setOpen(true)}><Menu /></Button>
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetContent side="left" className="game-menu">
        <SheetHeader><SheetTitle>Mr.B. Word Puzzle</SheetTitle><SheetDescription className="sr-only">{c.menu}</SheetDescription></SheetHeader>
        <Button variant="ghost" className="game-menu-item h-auto whitespace-normal" onClick={() => { setOpen(false); onRules(); }}><CircleHelp /><span>{c.how}</span></Button>
        <h3 className="game-menu-heading">{c.games}</h3>
        {([['word', 'Mr.B. Word Puzzle', Gamepad2, null], ['hunt', huntCopy(language).title, Grid2x2, c.daily], ['mini', 'Mr.B. Mini Crossword', Grid2x2, c.daily]] as const).map(([id, name, Icon, sub]) =>
          <Button key={id} variant="ghost" className={`game-menu-item h-auto whitespace-normal ${game === id ? 'game-menu-current' : ''}`} aria-current={game === id ? 'page' : undefined} onClick={() => { setOpen(false); onGame(id); }}><Icon /><span>{name}</span>{game === id ? <small><Check size={14} /> {c.current}</small> : sub && <small>{sub}</small>}</Button>)}
      </SheetContent>
    </Sheet>
  </>;
}
