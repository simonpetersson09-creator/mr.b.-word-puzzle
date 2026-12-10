import type { CSSProperties } from 'react';
import type { Mark } from '@/lib/ord/engine';
import { FLIP_DURATION, FLIP_STAGGER } from '@/hooks/use-guess-reveal';

export function GuessTile({ letter, mark, active, revealing, reject, column, label, selected, onSelect }: {
  letter: string | undefined; mark: Mark | undefined; active: boolean; revealing: boolean; reject?: boolean; column: number; label: string; selected?: boolean; onSelect?: (() => void) | undefined;
}) {
  return <div role="gridcell" aria-label={label} aria-selected={onSelect ? !!selected : undefined} onPointerDown={onSelect ? (e)=>{e.preventDefault();onSelect();} : undefined} className={`tile ${active ? 'active' : ''} ${active && letter ? 'filled' : ''} ${reject ? 'tile-reject' : ''} ${selected ? 'tile-selected' : ''} ${active && column===0 && !revealing ? 'tile-shine' : ''} ${revealing ? 'tile-flipping' : mark ?? ''}`}
    style={revealing ? {'--flip-delay':`${column * FLIP_STAGGER}ms`, '--flip-duration':`${FLIP_DURATION}ms`} as CSSProperties : undefined}>
    {revealing ? <span className="tile-rotor" aria-hidden="true"><span className="tile-face tile-front">{letter}</span><span className={`tile-face tile-back ${mark ?? ''}`}>{letter}</span></span> : letter}
  </div>;
}