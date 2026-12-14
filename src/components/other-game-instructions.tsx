import type { Language } from '@/lib/i18n/languages';
import { t } from '@/lib/i18n';
import { huntCopy } from '@/lib/i18n/hunt-copy';
import { miniCopy } from '@/lib/mini/copy';

// Reuse the lightweight UI translations, never the puzzle catalogs.
export function OtherGameInstructions({ language, current }: { language: Language; current: 'word' | 'hunt' | 'mini' }) {
  const hunt = huntCopy(language);
  const mini = miniCopy(language);
  const games = [
    { id: 'word', title: 'Mr.B. Word Puzzle', text: t('rulesBody') },
    { id: 'hunt', title: 'Mr.B. Word Grid', text: `${hunt.intro} ${hunt.pathRule} ${hunt.goldDouble}` },
    { id: 'mini', title: 'Mr.B. Mini Crossword', text: mini.rulesText },
  ];
  return <section className="other-game-instructions" aria-label={hunt.gamesMenu}>
    <h3>{hunt.gamesMenu}</h3>
    {games.filter(game => game.id !== current).map(game => <section key={game.id}>
      <h4>{game.title}</h4><p>{game.text}</p>
    </section>)}
  </section>;
}