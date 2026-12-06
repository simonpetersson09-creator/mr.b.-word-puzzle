# Mr.B. Word Puzzle – releasegranskning

## Genomgång 6 december 2026
- Samtliga 293 befintliga tester godkända vid full omkörning. Ett iOS-integritetstest misslyckades i första fullkörningen men passerade separat och vid nästa fullkörning; inget reproducerbart appfel påvisat.
- Databaskontroll av riktiga appresultat: inga dubbla dagsord, inga dagar över tre ord, inga ogiltiga poäng/ordplatser och inga dubbla aktiva normaliserade spelarnamn. Kontrollen ändrade inga data.
- Aktiv SQL för världen och accepterade vänner räknar avslutade ord inom vald månad och dagens antal från begärt speldatum; endast iOS/Android ingår. Medelpoäng och delade placeringar kontrollerade mot riktiga decemberresultat.
- Tre ord spelade genom gränssnittet på 393×706: tre, två och två försök ger −1, −2, −2 och snitt −1,67; statistik visar 3 spelade ord, 100 % vinster och 1 dag i svit. Ofärdigt ord återupptaget efter omladdning; alla tre resultat och båda HCP-värdena bevarade efter ytterligare omladdning. Ingen Nästa ord-knapp efter tredje ordet och inga webbläsarkörfel.
- Kortet, filter/laddknapp och månadsraden har samma kanter och bredd, 353 px på 393 px-skärmen. Världen, vänner och november/december kontrollerade; dagens kolumn döljs i november och visas i december. Listans visuella kontroll använder uttryckligen förhandsvisningens exempeldata, inte verklig native-överföring.
- Ett kompletterande regressionstest jämför sparade blandade vinst-/förlustresultat, dagsantal, all-time/glidande HCP och månadsöverföringens poäng efter omstart. Slutlig fullkörning: 294 tester i 53 testfiler godkända.
- Ingen poängregel, databas eller spelarhistorik ändrad. Riktiga annonser, UMP/ATT, native-sparning och uppdatering av installerad app kräver fortfarande kontroll på fysisk iPhone/Android; språkgranskningens tidigare begränsningar kvarstår.

## Ursprunglig genomgång 12 november 2026

## Genomfört och verifierat
- Annonsförsök efter vart och ett av dagens tre ord med separata nycklar; nästa ord väntar på annonsens stängning. Återupptagna ofärdiga ord kan förladdas igen. Verifierat med testadapter, inte riktiga annonser.
- Tydlig gul tangentmarkering vid beröring och kort efter tryck, inklusive fysisk tangentbordsinmatning och Radera. Placering oförändrad.
- 40 automatiska tester godkända. iOS-källunderlagskontrollen godkänd med uttryckliga begränsningar.
- Telefonflöde: tre olika svenska ord lösta, omstart låser dagen, statistik 3 spelade/100 % vinster/1 dag i svit. Tom gissning förbrukar inget försök. Inga pageerrors vid kontrollen.
- Kvadratiska rutor och tangentbord inom skärmkanterna på 320×568, 393×706, 393×852 och 1280×1800.
- Alla 32 ordpaket: fem grafem och alla svar finns bland godkända gissningar. Detta intygar inte språklig korrekthet.

## Rättat efter granskningen
1. **Grekiska svar:** versalkonverteringen behåller accenter och inmatning bevarar exakt sparad stavning för Unicode-ekvivalenta svar. Alla 240 svar kan vinnas i regressionstest, och alla deras grafem finns på tangentbordet. Ett accentuerat svar löst via telefonens skärmtangenter och resultat/statistik återlästa efter omstart. Ordens språkliga kvalitet återstår att granska.
2. **Sparningsfel:** aktiva spelvyn prenumererar på fel från asynkrona native-skrivningar. Båda kopiorna försöks oberoende, och fel förblir observerbara vid flush. Återhämtade resultat behålls i minnet även när omsparning misslyckas.
3. **Backup:** native och lokal primär-/backup läses oberoende. Regressioner verifierar återhämtning av vinst och inställningar när primärläsning kastar.
4. **Välkomst:** tre avslutade ord krävs för klartexten; ett avslutat ord och en ofärdig dag ger inte längre fel besked. Ren tillståndsfunktion testad och telefonens återöppning kontrollerad.
5. **Återöppning över 03.00:** datumreferens jämförs innan välkomsten öppnas och oskickade bokstäver töms vid dagsbyte. Telefonflödet verifierat över 03.00 lokal tid.
6. **Licensleverans:** inställningarna öppnar en offline-läsbar licensdialog med attribution och fullständiga licenser. Samma klientkod används av native-skalet; orddata och licenser kan hämtas som JSON i webbläsaren. Nedladdning via iOS WebView och juridiska distributionskrav är fortfarande overifierade.

## Saknas eller är ännu overifierat
- Egna AdMob app-/mellanannons-ID:n, slutligt UMP-meddelande, nätverkslista och verklig samtyckes-/annonsvisning efter alla tre ord. Annonser är fortfarande avstängda. Annonsnätverket kan neka leverans; tre faktiskt visade annonser går inte att garantera utan att blockera spel.
- Full native sync/pluginintegration, signerat Xcode-arkiv, slutlig ikon/startbild och fysisk iPhone-testning av offline, uppdatering, OS-avslut, sparning, skyddszoner, ljud/haptik, delning och tillgänglighet.
- Åtta ordlistor: thailändska, gujarati, kannada, malayalam, marathi, odia, punjabi, telugu.
- Fullständig språkgranskning av apptexter/ord. Engelska reservtexter förekommer; vissa svar är egennamn eller svordomar. Kandidatdata är inte en språkgranskad ordbok.
- Lokaliserade iOS-tillståndstexter.
- Egna publicerade support-/integritetssidor, kontaktuppgifter, App Store-skärmbilder, beskrivningar, åldersklassning och slutliga integritetsdeklarationer.

## Rekommenderad ordning
### Jämförelse med Yatzy och Ludo 2026-11-13
- Appnamnet är ändrat i app, delning, samtliga språk och iPhone-metadata. Sparnycklar och paketidentitet behålls för att skydda historik vid uppdatering.
- Språkval visar samma representativa landsflaggor som Ludo; listorna ligger framför dialoger och inom skärmkanterna.
- Samtyckesinställningar har utfällbar sammanfattning, verkliga kända ändamålsval från UMP, möjlighet att ändra dem där Google kräver det, samt laddnings-/felhantering. Inga val fabriceras när data saknas. Annonser är fortsatt avstängda; iPhone-kompilering och verklig samtyckesruta är overifierade.
- Saknas jämfört med referensapparna: egna publicerade integritets-/supportuppgifter och fullt verifierad native samtyckesintegration. Notiser, profil, kontodata-radering och köp är referensapparnas funktioner och har inte lagts till eftersom detta är ett lokalt ordspel.
- 50 tester godkända, inklusive blandade vinst-/förlustresultat, 67 % vinstandel, försöksfördelning, återläsning och samtyckesbyte. Tre ord spelade genom gränssnittet och statistik 3/100 %/1/1 bevarad efter omstart på 320×568, 394×852 och 1280×1800.
- Ordlistorna behövs för offline-ordkontroll. Nuvarande licensvillkor kräver attribution, licenstexter och tillgänglig redistribuerbar orddata; det kan hållas under inställningar. Enklare licenskrav skulle kräva andra, kompatibelt licensierade eller egna data och juridisk kontroll, inte att licenserna tas bort.

1. De tekniska rättningarna ovan är genomförda; verifiera native felvarningar och återöppning på fysisk iPhone.
2. Redigera svarspoolerna språkligt, välj ett granskat releasespråkurval och leverera licensunderlaget i appen.
3. Slutför iPhone-paket och butiksmaterial; prova hela flödet på fysisk iPhone.
4. Aktivera annonser först efter egna ID:n och godkända samtyckes-/visningstester.

## Viktiga begränsningar
Historik lagras på enheten, inte i ett konto; avinstallation/datarensning kan ta bort den. Manipulerad klocka kan inte säkert hindras utan betrodd extern tid. Sparade svar skyddas mot ändringar, men framtida schemas oföränderlighet över faktiska släppta appversioner har inte verifierats mot tidigare releasepaket.

Granskningen täcker källkod, tester och webbläsarflöde. Den är inte ett godkännande av ett signerat iPhone-paket eller en juridisk licensbedömning.