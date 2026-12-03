import type { Language } from './languages';
const accepted: Record<Language,string> = {
  sv:'Har accepterat din vänförfrågan', en:'Accepted your friend request', no:'Har godtatt venneforespørselen din', da:'Har accepteret din venneanmodning', fi:'Hyväksyi kaveripyyntösi',
  es:'Ha aceptado tu solicitud de amistad', fr:'A accepté votre demande d’amitié', it:'Ha accettato la tua richiesta di amicizia', de:'Hat deine Freundschaftsanfrage angenommen', nl:'Heeft je vriendschapsverzoek geaccepteerd',
  ca:'Ha acceptat la teva sol·licitud d’amistat', tr:'Arkadaşlık isteğini kabul etti', pl:'Zaakceptowano twoje zaproszenie do znajomych', cs:'Přijal(a) tvou žádost o přátelství', sk:'Prijal(a) tvoju žiadosť o priateľstvo',
  hu:'Elfogadta az ismerősnek jelölésedet', ro:'A acceptat cererea ta de prietenie', pt:'Aceitou o teu pedido de amizade', 'pt-BR':'Aceitou seu pedido de amizade', el:'Αποδέχτηκε το αίτημα φιλίας σου',
  ru:'Принял(а) ваш запрос в друзья', uk:'Прийняв(-ла) ваш запит у друзі', hr:'Prihvatio/la je tvoj zahtjev za prijateljstvo', sl:'Sprejel(a) je tvojo prošnjo za prijateljstvo', ms:'Menerima permintaan persahabatan anda',
  gu:'તમારી મિત્રતાની વિનંતી સ્વીકારી', kn:'ನಿಮ್ಮ ಸ್ನೇಹ ವಿನಂತಿಯನ್ನು ಸ್ವೀಕರಿಸಿದ್ದಾರೆ', ml:'നിങ്ങളുടെ സൗഹൃദ അഭ്യർത്ഥന സ്വീകരിച്ചു', mr:'तुमची मैत्री विनंती स्वीकारली', or:'ଆପଣଙ୍କ ବନ୍ଧୁତ୍ୱ ଅନୁରୋଧ ଗ୍ରହଣ କରିଛନ୍ତି', pa:'ਤੁਹਾਡੀ ਦੋਸਤੀ ਦੀ ਬੇਨਤੀ ਸਵੀਕਾਰ ਕੀਤੀ',
  hi:'आपका मित्र अनुरोध स्वीकार किया', bn:'আপনার বন্ধুত্বের অনুরোধ গ্রহণ করেছেন', ta:'உங்கள் நட்பு கோரிக்கையை ஏற்றார்', te:'మీ స్నేహ అభ్యర్థనను అంగీకరించారు',
  th:'ยอมรับคำขอเป็นเพื่อนของคุณแล้ว', vi:'Đã chấp nhận lời mời kết bạn của bạn', id:'Menerima permintaan pertemananmu', ja:'友達リクエストを承認しました', ko:'친구 요청을 수락했습니다',
};
export function friendAcceptedCopy(language: Language) { return accepted[language]; }