import type { Language } from '@/lib/i18n/languages';
import type { MiniCopy } from './catalog';
import translations from './copy.json';

// Check describes only filled cells, not a completed crossword.
export const miniCheckClearCopy: Record<Language, string> = {
 sv:'Inga fel hittades', en:'No errors found', no:'Ingen feil funnet', da:'Ingen fejl fundet', fi:'Virheitä ei löytynyt',
 es:'No se encontraron errores', fr:'Aucune erreur trouvée', it:'Nessun errore trovato', de:'Keine Fehler gefunden',
 nl:'Geen fouten gevonden', ca:"No s’han trobat errors", ro:'Nu s-au găsit greșeli', tr:'Hata bulunamadı',
 pl:'Nie znaleziono błędów', cs:'Nebyly nalezeny žádné chyby', sk:'Nenašli sa žiadne chyby', sl:'Ni najdenih napak', hr:'Nisu pronađene pogreške',
 hu:'Nem találtunk hibát', pt:'Nenhum erro encontrado', 'pt-BR':'Nenhum erro encontrado',
 id:'Tidak ditemukan kesalahan', ms:'Tiada ralat ditemui', vi:'Không tìm thấy lỗi', el:'Δεν βρέθηκαν λάθη',
 ru:'Ошибок не найдено', uk:'Помилок не знайдено', ja:'間違いは見つかりませんでした', ko:'오류가 발견되지 않았어요', th:'ไม่พบข้อผิดพลาด',
 hi:'कोई गलती नहीं मिली', bn:'কোনো ভুল পাওয়া যায়নি', gu:'કોઈ ભૂલ મળી નથી', kn:'ಯಾವುದೇ ತಪ್ಪುಗಳು ಕಂಡುಬಂದಿಲ್ಲ',
 ml:'പിശകുകളൊന്നും കണ്ടെത്തിയില്ല', mr:'कोणतीही चूक आढळली नाही', or:'କୌଣସି ଭୁଲ ମିଳିଲା ନାହିଁ', pa:'ਕੋਈ ਗਲਤੀ ਨਹੀਂ ਮਿਲੀ',
 ta:'பிழைகள் எதுவும் இல்லை', te:'ఎలాంటి తప్పులు కనుగొనబడలేదు',
};

// UI copy never loads or selects a puzzle; unsupported UI locales use English.
export function miniCopy(language: Language): MiniCopy {
 const copy: Partial<Record<Language, MiniCopy>> = translations;
 return copy[language] ?? translations.en;
}
