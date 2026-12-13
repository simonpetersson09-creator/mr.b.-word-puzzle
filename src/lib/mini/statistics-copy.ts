import type { Language } from '@/lib/i18n/languages';
// Solved, unassisted, average (last 30), current streak, longest, week, history, empty.
const copy: Partial<Record<Language, readonly [string,string,string,string,string,string,string,string]>> = {
 sv:['Lösta korsord','Utan hjälp','Snittid · senaste 30 utan hjälp','Nuvarande svit','Längsta svit','Senaste 7 dagarna','Historik','Inga lösta korsord ännu'],
 en:['Crosswords solved','Without help','Average · last 30 without help','Current streak','Longest streak','Last 7 days','History','No solved crosswords yet'],
 no:['Løste kryssord','Uten hjelp','Snittid · siste 30 uten hjelp','Nåværende rekke','Lengste rekke','Siste 7 dager','Historikk','Ingen løste kryssord ennå'],
 da:['Løste krydsord','Uden hjælp','Gennemsnit · seneste 30 uden hjælp','Nuværende stime','Længste stime','Seneste 7 dage','Historik','Ingen løste krydsord endnu'],
 fi:['Ratkaistut ristikot','Ilman apua','Keskiarvo · viimeiset 30 ilman apua','Nykyinen putki','Pisin putki','Viimeiset 7 päivää','Historia','Ei vielä ratkaistuja ristikoita'],
 de:['Gelöste Kreuzworträtsel','Ohne Hilfe','Ø Zeit · letzte 30 ohne Hilfe','Aktuelle Serie','Längste Serie','Letzte 7 Tage','Verlauf','Noch keine gelösten Kreuzworträtsel'],
 fr:['Grilles résolues','Sans aide','Temps moyen · 30 dernières sans aide','Série actuelle','Meilleure série','7 derniers jours','Historique','Aucune grille résolue'],
 es:['Crucigramas resueltos','Sin ayuda','Tiempo medio · últimos 30 sin ayuda','Racha actual','Mejor racha','Últimos 7 días','Historial','Aún no hay crucigramas resueltos'],
 it:['Cruciverba risolti','Senza aiuti','Tempo medio · ultimi 30 senza aiuti','Serie attuale','Serie più lunga','Ultimi 7 giorni','Cronologia','Nessun cruciverba risolto'],
 nl:['Opgeloste kruiswoorden','Zonder hulp','Gemiddelde · laatste 30 zonder hulp','Huidige reeks','Langste reeks','Laatste 7 dagen','Geschiedenis','Nog geen opgeloste kruiswoorden'],
 ca:['Mots encreuats resolts','Sense ajuda','Temps mitjà · últims 30 sense ajuda','Ratxa actual','Millor ratxa','Últims 7 dies','Historial','Encara no hi ha mots encreuats resolts'],
 ro:['Integrame rezolvate','Fără ajutor','Timp mediu · ultimele 30 fără ajutor','Seria actuală','Cea mai lungă serie','Ultimele 7 zile','Istoric','Nicio integramă rezolvată încă'],
 tr:['Çözülen bulmacalar','Yardımsız','Ortalama · son 30 yardımsız çözüm','Mevcut seri','En uzun seri','Son 7 gün','Geçmiş','Henüz çözülen bulmaca yok'],
 pl:['Rozwiązane krzyżówki','Bez pomocy','Średni czas · ostatnie 30 bez pomocy','Obecna seria','Najdłuższa seria','Ostatnie 7 dni','Historia','Brak rozwiązanych krzyżówek'],
 cs:['Vyřešené křížovky','Bez pomoci','Průměr · posledních 30 bez pomoci','Aktuální série','Nejdelší série','Posledních 7 dní','Historie','Zatím žádné vyřešené křížovky'],
 sk:['Vyriešené krížovky','Bez pomoci','Priemer · posledných 30 bez pomoci','Aktuálna séria','Najdlhšia séria','Posledných 7 dní','História','Zatiaľ žiadne vyriešené krížovky'],
 sl:['Rešene križanke','Brez pomoči','Povprečje · zadnjih 30 brez pomoči','Trenutni niz','Najdaljši niz','Zadnjih 7 dni','Zgodovina','Še ni rešenih križank'],
 hr:['Riješene križaljke','Bez pomoći','Prosjek · posljednjih 30 bez pomoći','Trenutni niz','Najdulji niz','Posljednjih 7 dana','Povijest','Još nema riješenih križaljki'],
 hu:['Megoldott keresztrejtvények','Segítség nélkül','Átlagidő · utolsó 30 segítség nélkül','Jelenlegi sorozat','Leghosszabb sorozat','Utolsó 7 nap','Előzmények','Még nincs megoldott keresztrejtvény'],
 pt:['Palavras cruzadas resolvidas','Sem ajuda','Tempo médio · últimas 30 sem ajuda','Sequência atual','Maior sequência','Últimos 7 dias','Histórico','Ainda não há palavras cruzadas resolvidas'],
 'pt-BR':['Palavras cruzadas resolvidas','Sem ajuda','Tempo médio · últimas 30 sem ajuda','Sequência atual','Maior sequência','Últimos 7 dias','Histórico','Ainda não há palavras cruzadas resolvidas'],
 id:['Teka-teki terselesaikan','Tanpa bantuan','Rata-rata · 30 terakhir tanpa bantuan','Runtun saat ini','Runtun terpanjang','7 hari terakhir','Riwayat','Belum ada teka-teki terselesaikan'],
 ms:['Silang kata selesai','Tanpa bantuan','Purata · 30 terakhir tanpa bantuan','Rentetan semasa','Rentetan terpanjang','7 hari terakhir','Sejarah','Belum ada silang kata selesai'],
 vi:['Ô chữ đã giải','Không trợ giúp','Trung bình · 30 lần gần nhất không trợ giúp','Chuỗi hiện tại','Chuỗi dài nhất','7 ngày qua','Lịch sử','Chưa giải ô chữ nào'],
 el:['Λυμένα σταυρόλεξα','Χωρίς βοήθεια','Μέσος χρόνος · 30 τελευταία χωρίς βοήθεια','Τρέχον σερί','Μεγαλύτερο σερί','Τελευταίες 7 ημέρες','Ιστορικό','Δεν υπάρχουν λυμένα σταυρόλεξα'],
 ru:['Решённые кроссворды','Без помощи','Среднее время · последние 30 без помощи','Текущая серия','Лучшая серия','Последние 7 дней','История','Пока нет решённых кроссвордов'],
 uk:['Розв’язані кросворди','Без допомоги','Середній час · останні 30 без допомоги','Поточна серія','Найдовша серія','Останні 7 днів','Історія','Ще немає розв’язаних кросвордів'],
 ja:['解いたクロスワード','ヘルプなし','平均時間 · ヘルプなしの直近30回','現在の連続日数','最長連続日数','過去7日間','履歴','まだ解いたクロスワードはありません'],
 ko:['완성한 십자말풀이','도움 없이','평균 시간 · 도움 없이 최근 30회','현재 연속 일수','최장 연속 일수','최근 7일','기록','아직 완성한 십자말풀이가 없습니다'],
 hi:['हल की गई वर्ग पहेलियाँ','बिना सहायता','औसत समय · अंतिम 30 बिना सहायता','वर्तमान क्रम','सबसे लंबा क्रम','पिछले 7 दिन','इतिहास','अभी कोई वर्ग पहेली हल नहीं हुई'],
 bn:['সমাধান করা শব্দছক','সাহায্য ছাড়া','গড় সময় · সাহায্য ছাড়া শেষ ৩০টি','বর্তমান ধারা','দীর্ঘতম ধারা','গত ৭ দিন','ইতিহাস','এখনও কোনো শব্দছক সমাধান হয়নি'],
 ta:['தீர்த்த குறுக்கெழுத்துகள்','உதவியின்றி','சராசரி நேரம் · உதவியின்றி கடைசி 30','தற்போதைய தொடர்','நீண்ட தொடர்','கடந்த 7 நாட்கள்','வரலாறு','இன்னும் குறுக்கெழுத்து தீர்க்கப்படவில்லை'],
};
export function miniStatsCopy(language: Language) {
 const row=copy[language] ?? copy.en!;
 const [solved,withoutHelp,average,streak,longest,week,history,empty]=row;
 return {solved,withoutHelp,average,streak,longest,week,history,empty};
}
