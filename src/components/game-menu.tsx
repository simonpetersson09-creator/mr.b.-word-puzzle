import { CircleHelp, Menu, Gamepad2, Check, Grid2x2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from '@/components/ui/sheet';
import { useEffect, useState } from 'react';
import { huntCopy } from '@/lib/i18n/hunt-copy';
import type { Language } from '@/lib/i18n/languages';
import { t } from '@/lib/i18n';
import { initializeMini, loadMini, subscribeMini } from '@/lib/mini/storage';

export const menuCopy = (language: Language) => {
  const c = huntCopy(language);
  return { menu: c.menu, how: c.how, games: c.gamesMenu, current: c.current, daily: c.oneADay };
};

export function GameMenu({ language, disabled, onRules, game, onGame, date, wordCompleted = 0, huntDone = false }: { language: Language; disabled?: boolean; onRules: () => void; game: 'word' | 'hunt' | 'mini'; onGame: (g: 'word' | 'hunt' | 'mini') => void; date?: string; wordCompleted?: number; huntDone?: boolean }) {
  const [open, setOpen] = useState(false); const c = menuCopy(language);
  const [miniDone, setMiniDone] = useState(false);
  useEffect(() => {
    let live = true;
    const update = () => { if (live) setMiniDone(!!date && !!loadMini()[date]?.finished); };
    const unsubscribe = subscribeMini(update);
    update();
    void initializeMini().then(update).catch(() => {});
    return () => { live = false; unsubscribe(); };
  }, [date]);
  const cards = [
    { id: 'word', name: 'Mr.B. Word Puzzle', Icon: Gamepad2, done: wordCompleted === 3, detail: `${huntCopy(language).today} · ${wordCompleted}/3` },
    { id: 'hunt', name: huntCopy(language).title, Icon: Grid2x2, done: huntDone, detail: c.daily },
    { id: 'mini', name: 'Mr.B. Mini Crossword', Icon: Grid2x2, done: miniDone, detail: `${huntCopy(language).today} · ${miniDone ? 1 : 0}/1` },
  ] as const;
  return <>
    <Button className="tool-button" variant="ghost" disabled={disabled} aria-label={c.menu} title={c.menu} onClick={() => setOpen(true)}><Menu /></Button>
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetContent side="left" className="game-menu">
        <SheetHeader><SheetTitle>Mr.B. Word Puzzle</SheetTitle><SheetDescription className="sr-only">{c.menu}</SheetDescription></SheetHeader>
        <Button variant="ghost" className="game-menu-item h-auto whitespace-normal" onClick={() => { setOpen(false); onRules(); }}><CircleHelp /><span>{c.how}</span></Button>
        <h3 className="game-menu-heading">{c.games}</h3>
        <div className="game-menu-games">
          {cards.map(({ id, name, Icon, done, detail }) =>
            <Button key={id} variant="ghost" className={`game-menu-item game-menu-card h-auto whitespace-normal ${game === id ? 'game-menu-current' : ''} ${done ? 'game-menu-done' : ''}`} aria-current={game === id ? 'page' : undefined} onClick={() => { setOpen(false); onGame(id); }}>
              <span className="game-menu-icon"><Icon aria-hidden="true" /></span>
              <span className="game-menu-card-copy"><span>{name}</span><small>{done ? t('finished') : detail}</small></span>
              {done ? <Check className="game-menu-check" aria-hidden="true" /> : game === id ? <span className="game-menu-active" title={c.current}><span className="sr-only">{c.current}</span></span> : null}
            </Button>)}
        </div>
      </SheetContent>
    </Sheet>
  </>;
}
