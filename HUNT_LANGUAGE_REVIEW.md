# Ordjakt – språkgranskning 11 december 2026

## Genomförd granskning

- Alla **32 spelspråk**: 1 350 805 språkvisa ordposter kontrollerade för dubletter, NFC-normalisering, bokstavstecken och 3–9 grafemkluster. Inga fel hittades i dessa strukturella kontroller.
- Riktad språklig kontroll: 1 280 stickprovsord (40 per språk) och 522 särskilt utvalda ord/språk-kandidater. Detta är inte en manuell granskning av varje ord.
- **228 ytterligare belagda olämpliga ord** utesluts exakt och språkvis. Totalt utesluts nu 587 poster; 1 350 218 återstår. Svenska: 76 uteslutna, 35 705 kvar.
- Råordlistor, tidigare tilldelade brädbokstäver, sparade ord och bonuspoäng är oförändrade. Samma filter används för nya gissningar, möjliga ord och missade ord.
- Tidigare säkerhetsuteslutningar behålls. Homografer, exempelvis svenska FAN, återinförs inte enbart för att de också kan ha en oskyldig betydelse.

## Fristående stavningsjämförelse

25 språk jämfördes mot Hunspell-grundposter i wooorm/dictionaries, revision `8cfea406b505e4d7df52d5a19bce525df98c54ab`. **395 613 poster matchade exakt**. Resultat och källor per språk finns i `src/lib/hunt/spelling-review.json`.

Böjningsregler expanderades inte. Ett ord utan träff är därför **inte bevisat felstavat** och raderas inte automatiskt. En träff är inte heller bevis på att ordet är vanligt eller familjevänligt. Ingen full jämförelse gjordes för finska, indonesiska, malajiska, japanska, hindi, bengaliska och tamil.

## Översättningar

53 textfält finns på samtliga **40 visningsspråk** (2 120 textvärden): spelsida, start, ge upp-bekräftelse, felmeddelanden, statistik, topplista, omspelning i förhandsvisningen, spelregler och sidomeny. Visningsspråk och de 32 spelbara ordspråken är separata; inga ordlistor ersätts med ett annat språk.

Namnet är alltid Mr.B. Ordjakt. Reglerna behåller två minuter, minst tre bokstäver, obligatorisk orange bokstav, tio bonuspoäng och ny speldag 03.00 lokal tid. Reglerna förklarar också diagonalval och att varje ruta bara får användas en gång per ord.

Översättningarna är AI-översatta och AI-granskade, **inte oberoende godkända av modersmålstalare**. Originalets ordlistor bygger på frekvensdata, inte certifierade stavningsordböcker; lånord, namn och ovanliga former kan finnas kvar. Brasiliansk portugisiska delar portugisisk korpus, kroatiska använder sh-korpusen.

## Återstående inför release

- Oberoende modersmålsgranskare för ordval, böjningar, regionala skillnader och översättningarnas naturlighet på varje språk. Denna granskning kan inte certifieras genom automatiska tester eller AI-stickprov.
- Telefonprov på stödda iOS-/Android-versioner: grafem, teckensnitt, annonser, samtycke och återställning. Förhandsvisningen ersätter inte fysisk telefonkontroll.

## Upprepningsbara kontroller

- `bun scripts/review-hunt-words.ts` uppdaterar strukturell granskning, uteslutningsantal och råfilernas hashvärden utan att ändra ordlistorna.
- `python3 scripts/review-hunt-spelling.py` uppdaterar grundpostsjämförelsen. Valfri första parameter väljer resultatfil, exempelvis under `/tmp` vid bakgrundskörning.
- Befintliga Ordjakttester skyddar språkparitet, historiska bräden, sparade poäng och säkerhetsuteslutningar; nya regressioner kontrollerar samtliga 228 tillägg.