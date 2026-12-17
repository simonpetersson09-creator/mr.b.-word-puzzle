import type { Language } from '@/lib/i18n/languages';
import type { MiniCopy } from './catalog';
import translations from './copy.json';

// The game counter counts entries, not completed crosswords.
export const miniSolvedWordsCopy: Record<Language, string> = {
 sv:'Lösta ord', en:'Words solved', no:'Løste ord', da:'Løste ord', fi:'Ratkaistut sanat',
 es:'Palabras resueltas', fr:'Mots résolus', it:'Parole risolte', de:'Gelöste Wörter', nl:'Opgeloste woorden',
 ca:'Paraules resoltes', ro:'Cuvinte rezolvate', tr:'Çözülen kelimeler', pl:'Rozwiązane słowa', cs:'Vyřešená slova',
 sk:'Vyriešené slová', sl:'Rešene besede', hr:'Riješene riječi', hu:'Megoldott szavak', pt:'Palavras resolvidas', 'pt-BR':'Palavras resolvidas',
 id:'Kata terpecahkan', ms:'Perkataan diselesaikan', vi:'Từ đã giải', el:'Λυμένες λέξεις', ru:'Разгаданные слова', uk:'Розгадані слова',
 ja:'解けた単語', ko:'완성한 단어', th:'คำที่แก้ได้', hi:'हल किए गए शब्द', bn:'সমাধান করা শব্দ', gu:'ઉકેલાયેલા શબ્દો',
 kn:'ಬಿಡಿಸಿದ ಪದಗಳು', ml:'പൂരിപ്പിച്ച വാക്കുകൾ', mr:'सोडवलेले शब्द', or:'ସମାଧାନ ହୋଇଥିବା ଶବ୍ଦ', pa:'ਹੱਲ ਕੀਤੇ ਸ਼ਬਦ', ta:'தீர்க்கப்பட்ட சொற்கள்', te:'పరిష్కరించిన పదాలు',
};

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

// [Explanation, affirmative action, dismissal], always in the menu language.
export const miniHintConfirmationCopy: Record<Language, readonly [string,string,string]> = {
 sv:['Se en annons och få 1 bokstav i en olöst ruta. Det räknas som hjälp.','Se annons för ledtråd','Stäng'],
 en:['Watch an ad to reveal 1 letter in an unsolved cell. This counts as assistance.','Watch ad for hint','Close'],
 no:['Se en annonse og få 1 bokstav i en uløst rute. Dette regnes som hjelp.','Se annonse for hint','Lukk'],
 da:['Se en annonce og få 1 bogstav i et uløst felt. Det tæller som hjælp.','Se annonce for tip','Luk'],
 fi:['Katso mainos ja paljasta 1 kirjain ratkaisemattomassa ruudussa. Tämä lasketaan avuksi.','Katso mainos vihjettä varten','Sulje'],
 es:['Mira un anuncio para revelar 1 letra en una casilla sin resolver. Cuenta como ayuda.','Ver anuncio para una pista','Cerrar'],
 fr:['Regardez une publicité pour révéler 1 lettre dans une case non résolue. Cela compte comme une aide.','Voir une publicité pour un indice','Fermer'],
 it:['Guarda un annuncio per rivelare 1 lettera in una casella non risolta. Conta come aiuto.','Guarda annuncio per un indizio','Chiudi'],
 de:['Sieh dir eine Werbung an, um 1 Buchstaben in einem ungelösten Feld aufzudecken. Das zählt als Hilfe.','Werbung für einen Hinweis ansehen','Schließen'],
 nl:['Bekijk een advertentie om 1 letter in een onopgelost vakje te onthullen. Dit telt als hulp.','Bekijk advertentie voor hint','Sluiten'],
 ca:['Mira un anunci per revelar 1 lletra en una casella sense resoldre. Compta com a ajuda.','Veure anunci per a una pista','Tanca'],
 ro:['Urmărește o reclamă pentru a dezvălui 1 literă într-o căsuță nerezolvată. Se consideră ajutor.','Vezi reclamă pentru indiciu','Închide'],
 tr:['Çözülmemiş bir karede 1 harfi açmak için reklam izle. Bu, yardım sayılır.','İpucu için reklam izle','Kapat'],
 pl:['Obejrzyj reklamę, aby odkryć 1 literę w nierozwiązanej kratce. Liczy się to jako pomoc.','Obejrzyj reklamę za podpowiedź','Zamknij'],
 cs:['Zhlédni reklamu a odkryj 1 písmeno v nevyřešeném políčku. Počítá se to jako nápověda.','Zhlédnout reklamu pro nápovědu','Zavřít'],
 sk:['Pozri si reklamu a odhaľ 1 písmeno v nevyriešenom políčku. Počíta sa to ako pomoc.','Pozrieť reklamu pre nápovedu','Zavrieť'],
 sl:['Oglej si oglas in razkrij 1 črko v nerešenem polju. To šteje kot pomoč.','Oglej si oglas za namig','Zapri'],
 hr:['Pogledaj oglas i otkrij 1 slovo u neriješenom polju. To se računa kao pomoć.','Pogledaj oglas za pomoć','Zatvori'],
 hu:['Nézz meg egy hirdetést, és fedj fel 1 betűt egy megoldatlan mezőben. Ez segítségnek számít.','Hirdetés megtekintése segítségért','Bezárás'],
 pt:['Vê um anúncio para revelar 1 letra numa casa por resolver. Conta como ajuda.','Ver anúncio para uma dica','Fechar'],
 'pt-BR':['Assista a um anúncio para revelar 1 letra em uma casa não resolvida. Isso conta como ajuda.','Ver anúncio para uma dica','Fechar'],
 id:['Tonton iklan untuk mengungkap 1 huruf di kotak yang belum terpecahkan. Ini dihitung sebagai bantuan.','Tonton iklan untuk petunjuk','Tutup'],
 ms:['Tonton iklan untuk mendedahkan 1 huruf dalam petak yang belum selesai. Ini dikira sebagai bantuan.','Tonton iklan untuk petunjuk','Tutup'],
 vi:['Xem quảng cáo để mở 1 chữ cái trong ô chưa giải. Đây được tính là trợ giúp.','Xem quảng cáo để nhận gợi ý','Đóng'],
 el:['Δες μια διαφήμιση για να αποκαλύψεις 1 γράμμα σε ένα άλυτο κελί. Αυτό μετρά ως βοήθεια.','Δες διαφήμιση για βοήθεια','Κλείσιμο'],
 ru:['Посмотрите рекламу, чтобы открыть 1 букву в нерешённой клетке. Это считается помощью.','Посмотреть рекламу для подсказки','Закрыть'],
 uk:['Перегляньте рекламу, щоб відкрити 1 літеру в нерозв’язаній клітинці. Це вважається допомогою.','Переглянути рекламу для підказки','Закрити'],
 ja:['広告を見ると、未解答のマスに1文字が表示されます。ヒントの使用として記録されます。','広告を見てヒントをもらう','閉じる'],
 ko:['광고를 보면 아직 풀지 않은 칸의 글자 1개가 공개됩니다. 도움 사용으로 기록됩니다.','광고 보고 힌트 받기','닫기'],
 th:['ดูโฆษณาเพื่อเปิดเผยตัวอักษร 1 ตัวในช่องที่ยังแก้ไม่สำเร็จ โดยจะนับว่าใช้ตัวช่วย','ดูโฆษณาเพื่อรับคำใบ้','ปิด'],
 hi:['विज्ञापन देखकर अनसुलझे खाने में 1 अक्षर पाएँ। इसे सहायता माना जाएगा।','संकेत के लिए विज्ञापन देखें','बंद करें'],
 bn:['বিজ্ঞাপন দেখে অসমাধান করা ঘরে 1টি অক্ষর প্রকাশ করুন। এটি সাহায্য হিসেবে গণনা হবে।','ইঙ্গিতের জন্য বিজ্ঞাপন দেখুন','বন্ধ করুন'],
 gu:['જાહેરાત જોઈને વણઉકેલાયેલા ખાનામાં 1 અક્ષર મેળવો. આ મદદ તરીકે ગણાશે.','સંકેત માટે જાહેરાત જુઓ','બંધ કરો'],
 kn:['ಜಾಹೀರಾತು ನೋಡಿ ಪರಿಹರಿಸದ ಚೌಕದಲ್ಲಿ 1 ಅಕ್ಷರ ಪಡೆಯಿರಿ. ಇದನ್ನು ಸಹಾಯವೆಂದು ಪರಿಗಣಿಸಲಾಗುತ್ತದೆ.','ಸುಳಿವಿಗಾಗಿ ಜಾಹೀರಾತು ನೋಡಿ','ಮುಚ್ಚಿ'],
 ml:['പരസ്യം കണ്ട് പരിഹരിക്കാത്ത കളത്തിൽ 1 അക്ഷരം നേടൂ. ഇത് സഹായമായി കണക്കാക്കും.','സൂചനയ്ക്കായി പരസ്യം കാണുക','അടയ്ക്കുക'],
 mr:['जाहिरात पाहून न सुटलेल्या चौकटीत 1 अक्षर मिळवा. हे मदत म्हणून मोजले जाईल.','संकेतासाठी जाहिरात पाहा','बंद करा'],
 or:['ବିଜ୍ଞାପନ ଦେଖି ଅସମାଧାନ ଘରେ 1 ଅକ୍ଷର ପାଆନ୍ତୁ। ଏହା ସହାୟତା ଭାବେ ଗଣାଯିବ।','ସଙ୍କେତ ପାଇଁ ବିଜ୍ଞାପନ ଦେଖନ୍ତୁ','ବନ୍ଦ କରନ୍ତୁ'],
 pa:['ਇਸ਼ਤਿਹਾਰ ਦੇਖ ਕੇ ਅਣਸੁਲਝੇ ਖਾਨੇ ਵਿੱਚ 1 ਅੱਖਰ ਪਾਓ। ਇਹ ਮਦਦ ਵਜੋਂ ਗਿਣਿਆ ਜਾਵੇਗਾ।','ਸੰਕੇਤ ਲਈ ਇਸ਼ਤਿਹਾਰ ਦੇਖੋ','ਬੰਦ ਕਰੋ'],
 ta:['விளம்பரம் பார்த்து தீர்க்கப்படாத கட்டத்தில் 1 எழுத்தைப் பெறுங்கள். இது உதவியாகக் கணக்கிடப்படும்.','குறிப்புக்கு விளம்பரம் பார்க்கவும்','மூடு'],
 te:['ప్రకటన చూసి పరిష్కరించని గడిలో 1 అక్షరాన్ని పొందండి. ఇది సహాయంగా లెక్కించబడుతుంది.','సూచన కోసం ప్రకటన చూడండి','మూసివేయి'],
};
