import type { Language } from '@/lib/i18n/languages';
import { huntCopy } from '@/lib/i18n/hunt-copy';
import type { MiniCopy } from '@/lib/mini/catalog';
import { miniTime, type MiniSave } from '@/lib/mini/engine';
import { miniStatisticsSummary } from '@/lib/mini/statistics';
import { miniStatsCopy } from '@/lib/mini/statistics-copy';

export function MiniStatistics({all,date,language,copy:c}: {all:Record<string,MiniSave>;date:string;language:Language;copy:MiniCopy}) {
 const s=miniStatisticsSummary(all,date), text=miniStatsCopy(language);
 const current=all[date]?.finished ? all[date] : null;
 const max=Math.max(1,...s.week.map(d=>d.save?.elapsed ?? 0));
 const assisted=(save:MiniSave)=>!!(save.hints||save.checks);
 const dayLabel=(day:string,options:Intl.DateTimeFormatOptions)=>new Date(`${day}T12:00:00Z`).toLocaleDateString(language==='no'?'nb':language,{...options,timeZone:'UTC'});
 const helpDetails=(save:MiniSave)=><p className="mini-history-help">{c.hint}: {save.hints} · {c.check}: {save.checks}</p>;
 return <div className="mini-statistics">
  <div className="stats-hcp-hero stats-hcp-split"><div className="stats-hcp-lifetime"><span>{c.best} · {text.withoutHelp}</span><strong>{s.best===null?'—':miniTime(s.best)}</strong></div><div className="stats-hcp-month"><span>{text.average}</span><strong>{s.average===null?'—':miniTime(s.average)}</strong></div></div>
  <div className="stat-metrics stats-summary"><div><strong>{s.played}</strong><span>{text.solved}</span></div><div><strong>{s.unassisted}</strong><span>{text.withoutHelp}</span></div><div><strong>{s.helped}</strong><span>{c.helped}</span></div></div>
  <div className="stat-metrics stats-summary mini-streaks"><div><strong>{s.streak}</strong><span>{text.streak}</span></div><div><strong>{s.longest}</strong><span>{text.longest}</span></div></div>
  <section className="distribution mini-week"><h3>{text.week}</h3>{s.week.map(({date:day,save})=><div className={`distribution-row ${save&&assisted(save)?'mini-assisted':''}`} key={day} aria-label={`${day}: ${save?`${miniTime(save.elapsed)} · ${assisted(save)?c.helped:text.withoutHelp}`:'—'}`}><span className="mini-week-day">{dayLabel(day,{weekday:'short'})}</span><div className="bar-track"><div className={`bar ${save?'nonzero':''}`} style={{width:save?`${Math.max(5,save.elapsed/max*100)}%`:'0%'}}/></div><span className="mini-week-time">{save?miniTime(save.elapsed):'—'}{save&&assisted(save)&&<b aria-hidden="true"> *</b>}</span></div>)}<p className="mini-help-legend">* {c.helped}</p></section>
  <section className="today-box today-results mini-today"><div className="today-results-heading"><strong>{c.daily}</strong>{current&&<strong>{miniTime(current.elapsed)}</strong>}</div>{current?<><p>{assisted(current)?c.helped:text.withoutHelp}</p><details><summary>{c.solved} · {current.puzzle.entries.length}/{current.puzzle.entries.length}</summary>{helpDetails(current)}<div className="mini-clue-list">{current.puzzle.entries.map(e=><details key={`${e.direction}-${e.number}`}><summary>{e.number} {e.direction==='down'?c.down:c.across} · {e.clue}</summary><strong>{e.answer}</strong></details>)}</div></details></>:<p>{huntCopy(language).notPlayed}</p>}<p className="next-puzzle">{c.again}</p></section>
  <details className="mini-history"><summary>{text.history} · {s.played}</summary>{s.history.length?s.history.map(save=><details key={save.date}><summary><span>{dayLabel(save.date,{day:'numeric',month:'short',year:'numeric'})}</span><strong>{miniTime(save.elapsed)}</strong><small>{assisted(save)?c.helped:text.withoutHelp}</small></summary>{helpDetails(save)}</details>):<p>{text.empty}</p>}</details>
 </div>;
}