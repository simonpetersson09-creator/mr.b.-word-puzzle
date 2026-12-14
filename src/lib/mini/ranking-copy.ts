import type { Language } from '@/lib/i18n/languages';
import { miniStatsCopy } from './statistics-copy';
const average: Partial<Record<Language,string>> = {
 sv:'Snittid',en:'Average time',no:'Snittid',da:'Gennemsnitstid',fi:'Keskimääräinen aika',de:'Ø Zeit',fr:'Temps moyen',es:'Tiempo medio',it:'Tempo medio',nl:'Gemiddelde tijd',ca:'Temps mitjà',ro:'Timp mediu',tr:'Ortalama süre',pl:'Średni czas',cs:'Průměrný čas',sk:'Priemerný čas',sl:'Povprečni čas',hr:'Prosječno vrijeme',hu:'Átlagidő',pt:'Tempo médio','pt-BR':'Tempo médio',id:'Waktu rata-rata',ms:'Purata masa',vi:'Thời gian trung bình',el:'Μέσος χρόνος',ru:'Среднее время',uk:'Середній час',ja:'平均時間',ko:'평균 시간',hi:'औसत समय',bn:'গড় সময়',ta:'சராசரி நேரம்',
};
export function miniRankingCopy(language:Language) { const stats=miniStatsCopy(language);return {solved:stats.solved,withoutHelp:stats.withoutHelp,average:average[language]??average.en!,empty:stats.empty}; }
