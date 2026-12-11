import type { Language } from '@/lib/i18n/languages';
import reviewedExclusions from './reviewed-exclusions.json';

const reviewed: Partial<Record<Language, readonly string[]>> = reviewedExclusions;

/** Exact exclusions: innocent words containing a substring must remain playable. */
const excluded: Partial<Record<Language, string>> = {
  sv: 'FAN FANS FANEN FANET HELVETE HELVETES JÄVEL JÄVELN JÄVLAR JÄVLARNA JÄVLA JÄVLIG JÄVLIGT JÄVLIGA DJÄVEL DJÄVELN DJÄVLAR DJÄVLA SATAN SATANS SKIT SKITEN SKITIG SKITIGT SKITIGA SKITA SKITER SKITSTÖVEL KUK KUKEN KUKENS KUKAR KUKARNA FITTA FITTAN FITTANS FITTOR FITTORNA KNULL KNULLA KNULLAR KNULLADE KNULLAT KNULLAS KNULLANDE RÖV RÖVEN RÖVAR RÖVARNA HORA HORAN HORANS HOROR HORORNA HORUNGE HORUNGAR BÖGJÄVEL NEGER NEGERN NEGRER NEGRERNA BLATTE BLATTAR SLAMPA SLAMPAN SLAMPOR SLAMPORNA SPERMA SPERMAN PORR PORREN PORRIG PORRIGA PORRFILM PORRFILMER PORRSTJÄRNA PORRSIDOR ONANI ONANERA ONANERAR ORGASM ORGASMER DILDO DILDON DILDOS AVSUGNING RUNKA RUNKAR RUNKADE RUNKAT RUNKARE VÅLDTÄKT VÅLDTÄKTER VÅLDTA VÅLDTAR VÅLDTAGEN',
};
const international: Partial<Record<Language, string>> = {
  en: 'FUCK FUCKS FUCKED FUCKING FUCKER SHIT SHITS SHITTY BULLSHIT ASSHOLE BITCH BITCHES CUNT CUNTS WHORE WHORES SLUT SLUTS NIGGER NIGGERS FAGGOT FAGGOTS PORN PORNO BLOWJOB HANDJOB DILDO',
  no: 'FAEN JÆVEL JÆVLA JÆVLIG HELVETE KUK KUKEN FITTE FITTA KNULL KNULLER HORE HORER RASSHØL NEGER NEGRE PORNO RUNKE',
  da: 'FANDEN FANDME HELVEDE PIK PIKKEN KUSSE KUSSEN KNEPPE KNEPPER LUDER LUDERE RØVHUL NEGER NEGRE PORNO',
  fi: 'VITTU VITUN VITTUA SAATANA PERKELE HELVETTI PASKA PASKAA KUSIPÄÄ MULKKU KYRPÄ HUORA NEEKERI PORNO',
  de: 'SCHEISSE SCHEIßE ARSCH ARSCHLOCH FICKEN FICKER HURE HUREN HURENSOHN SCHLAMPE WICHSEN WICHSER FOTZE NEGER PORNO',
  fr: 'PUTAIN PUTAINS PUTE PUTES SALOPE SALAUD ENCULÉ ENCULER MERDE CONNARD CONNASSE NÈGRE NÈGRES PORNO',
  es: 'MIERDA PUTA PUTAS PUTO PUTOS CABRÓN COÑO JODER JODIDO FOLLAR POLLA GILIPOLLAS MARICÓN PORNO',
  it: 'CAZZO CAZZI CAZZATA VAFFANCULO FANCULO STRONZO STRONZA TROIA PUTTANA MERDA FOTTERE FOTTUTO POMPINO PORNO',
  nl: 'KUT KUTTEN KUTJE LUL LULLEN KLOOTZAK HOER HOEREN NEUK NEUKEN GODVERDOMME KANKERLIJER NIKKER PORNO',
  pt: 'CARALHO FODA FODER FODIDO PUTA PUTAS PUTARIA PORRA BUCETA CONA CABRÃO PUNHETA PUNHETEIRO PORNO PORNÔ',
  ca: 'MERDA PUTA PUTES CABRÓ CABRONS COLLONS FOLLAR PORNO',
  ro: 'PULA PULĂ PULE PIZDA PIZDĂ CURVĂ CURVA CURVE FUT FUTUT RAHAT PORNO',
  tr: 'SİK SİKMEK SİKTİR SİKİŞ OROSPU PİÇ YARRAK GÖT PORNO',
  pl: 'KURWA KURWY KURWIE CHUJ CHUJA CHUJE PIZDA PIZDY PIERDOLIĆ JEBANY JEBANA PORNO',
  cs: 'KURVA KURVY PÍČA PÍČU PÍČE ČURÁK ČURÁCI PRDEL HOVNO MRDAT PORNO',
  sk: 'KURVA KURVY PIČA PIČE KOKOT KOKOTI JEBAT JEBÁŤ HOVNO PORNO',
  sl: 'KURBA KURBE PIČKA PIČKE KURAC JEBATI PORNO',
  hr: 'KURVA KURVE PIČKA PIČKE KURAC KURCA JEBATI JEBEN PORNO',
  hu: 'BAZDMEG KURVA KURVÁK FASZ FASZOK PINA PINÁK BASZNI PORNÓ',
  id: 'NGENTOT KONTOL MEMEK BANGSAT BAJINGAN PORNO',
  ms: 'PUKIMAK PUKI BUTOH KIMAK SIAL BANGSAT PORNO',
  vi: 'ĐỤ ĐỊT LỒN CẶC ĐÉO',
  el: 'ΜΑΛΆΚΑΣ ΜΑΛΑΚΑΣ ΜΑΛΑΚΊΑ ΜΑΛΑΚΙΑ ΠΟΎΤΣΑ ΠΟΥΤΣΑ ΜΟΥΝΊ ΜΟΥΝΙ ΓΑΜΏ ΓΑΜΩ ΠΟΡΝΌ',
  ru: 'ХУЙ ХУЯ ХУЕМ ХУИ ПИЗДА ПИЗДЫ БЛЯДЬ БЛЯДИ ЕБАТЬ ЕБАЛ ЕБАНЫЙ СУКА СУКИ ПОРНО',
  uk: 'ХУЙ ХУЯ ПІЗДА ПІЗДИ БЛЯДЬ ЇБАТИ ЄБАТИ СУКА ПОРНО',
  ja: 'ちんこ まんこ ちんぽ オナニー ポルノ セックス',
  ko: '씨발 시발새끼 개새끼 좆같은 섹스 포르노 자위행위',
  hi: 'चूतिया भोसड़ी मादरचोद बहनचोद गांड लंड पोर्न',
  bn: 'চোদা চুদা চুদতে মাগী মাগি খানকি পর্ন',
  ta: 'புண்டை சுன்னி ஓத்தா தேவடியா ஆபாசம்',
};
const denied = new Map<Language, Set<string>>();

export function allowedHuntWord(word: string, language: Language): boolean {
  let words = denied.get(language);
  if (!words) {
    const original = (excluded[language] ?? international[language === 'pt-BR' ? 'pt' : language] ?? '').split(' ').filter(Boolean);
    words = new Set([...original, ...(reviewed[language] ?? [])].map(word => word.normalize('NFC').toUpperCase().normalize('NFC')));
    denied.set(language, words);
  }
  return !words.has(word.normalize('NFC').toUpperCase().normalize('NFC'));
}

export function playableHuntWords(words: Set<string>, language: Language): Set<string> {
  return new Set([...words].filter(word => allowedHuntWord(word, language)));
}