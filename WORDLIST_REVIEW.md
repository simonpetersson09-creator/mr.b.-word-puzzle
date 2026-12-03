# Granskning av internationella ordlistor – 3 december 2026

## Slutsats

Alla 31 andra spelspråk har kontrollerats för inmatning och svarskompatibilitet. **Listorna är inte kompletta ordlistor.** Det finns verifierade avvisningar av riktiga ord, och vissa godkända accentord kan inte matas in på appens fasta tangentbord. Ingen ordlista, inget svarsschema och inget sparat resultat har ändrats i denna granskning.

## Kontroller som passerar

- Samtliga 176 864 befintliga internationella gissningsposter godkänns även när de skrivs med gemener och dekomponerade Unicode-accenter; kontrollen går genom spelmotorn utan undantag för dagens svar.
- Alla befintliga poster uppfyller fem-grafemregeln i den granskade JavaScript-miljön.
- Alla frysta schemalagda svar på samtliga 32 spelspråk finns i respektive gissningslista, även utan sparat-svar-undantaget.
- 20 riktade tester passerar. Ett nytt beständigt test kontrollerar hela den internationella gissningsmängden.

## Konkreta problem

1. **Ord saknas:** engelska ABASH, AITCH och CAULK finns i den jämförda stavningsordboken men inte i spelets lista och avvisas som okända.
2. **Accentåtkomst:** franska BOÎTE, PLAÎT, DÎNER och COÛTE accepteras av spelet men tangentbordet saknar Î/Û. 91 franska listposter innehåller otillgängliga tecken. Turkiska har 72 sådana poster, bland annat MİLLÎ och DÂHİL; engelska har 32, bland annat NAÏVE och CAFÉS. Dessa antal omfattar även namn och låneord, inte bara vanliga ord.
3. **Tyskt ß:** größe, grüße och heiße blir sex grafem efter nuvarande omvandling till GRÖSSE/GRÜSSE/HEISSE och avvisas som fel längd. GRÖẞE/GRÜẞE/HEIẞE saknas också i gissningslistan. Detta kräver en konsekvent regel för ß/ẞ före eventuell komplettering.
4. **Blandade korpusar:** båda portugisiska varianterna delar samma frekvenskälla; kroatiska bygger på sh. Grekiska/ryska/ukrainska listor innehåller dessutom främmande latinska ord. Att frekvensdata innehåller en post bevisar inte att den är ett riktigt ord på valt språk.

## Jämförelse per språk

24 språk jämfördes med separata Hunspell-källor från wooorm/dictionaries, revision `8cfea406b505e4d7df52d5a19bce525df98c54ab`. Tabellen visar **kandidater som saknas**, inte godkända tillägg och inte fullständig täckning: endast grundposter jämfördes, böjningsregler expanderades inte. Poster som behöver affix, bara får användas i sammansättningar eller uttryckligen är förbjudna filtrerades enligt källans flaggor; vanliga versalinitiala poster uteslöts utom i tyskan. Ytterligare redaktionell kontroll behövs.

| Språk | Befintliga gissningar* | Saknade grundpostkandidater | Jämförelsekälla |
|---|---:|---:|---|
| Engelska | 7 000 | 660 | en |
| Norska (bokmål) | 7 000 | 3732 | nb |
| Danska | 3 655 | 2872 | da |
| Finska | 7 000 | Ej jämfört | Ingen lexikografisk jämförelse i denna genomgång |
| Spanska | 7 000 | 1486 | es |
| Franska | 7 000 | 1329 | fr |
| Italienska | 7 000 | 689 | it |
| Tyska | 7 000 | 245 | de |
| Nederländska | 7 000 | 1871 | nl |
| Katalanska | 7 000 | 4154 | ca |
| Rumänska | 4 653 | 4800 | ro |
| Turkiska | 6 170 | 5269 | tr |
| Polska | 7 000 | 4951 | pl |
| Tjeckiska | 7 000 | 3683 | cs |
| Slovakiska | 6 474 | 6969 | sk |
| Slovenska | 5 847 | 5881 | sl |
| Kroatiska | 6 132 | 1951 | hr |
| Ungerska | 4 737 | 3029 | hu |
| Portugisiska (Portugal) | 7 000 | 722 | pt-PT |
| Portugisiska (Brasilien) | 7 000 | 6063 | pt |
| Indonesiska | 4 466 | Ej jämfört | Ingen lexikografisk jämförelse i denna genomgång |
| Malajiska | 4 569 | Ej jämfört | Ingen lexikografisk jämförelse i denna genomgång |
| Vietnamesiska | 1 595 | 292 | vi |
| Grekiska | 4 433 | 6084 | el |
| Ryska | 7 000 | 2933 | ru |
| Ukrainska | 7 000 | 3639 | uk |
| Japanska | 7 000 | Ej jämfört | Ingen lexikografisk jämförelse i denna genomgång |
| Koreanska | 1 037 | 7401 | ko |
| Hindi | 1 430 | Ej jämfört | Ingen lexikografisk jämförelse i denna genomgång |
| Bengaliska | 2 958 | Ej jämfört | Ingen lexikografisk jämförelse i denna genomgång |
| Tamil | 7 000 | Ej jämfört | Ingen lexikografisk jämförelse i denna genomgång |

*Koreanska inkluderar här de 300 separata tilläggen utöver grundlistans 745 poster.

Totalt hittades 80 705 saknade grundpostkandidater i de 24 jämförelserna. Detta är **inte** 80 705 verifierade spelord och får inte importeras blint.

Finska, indonesiska, malajiska, japanska, hindi, bengaliska och tamil har fått full inmatnings-/svarskontroll men **ingen motsvarande full lexikografisk jämförelse** i denna genomgång. Möjliga vidare källor är Voikko (finska), LibreOffice-ordböcker (indonesiska/hindi/bengaliska), JMdict (japanska), Thamizha (tamil) och Hunspell-MS (malajiska). Varje källas licens och kvalitet måste verifieras före import.

## Rekommenderad fortsättning

- Komplettera endast gissningslistorna med reproducerbart genererade, stavningsverifierade ord och böjningar; granska licens och dokumentera exakt källa/hash/filter.
- Behåll alla frysta svarsscheman, godkännandelistor, epoker och sparade svar oförändrade.
- Ge åtkomst till nödvändiga accentbokstäver utan att överbelasta små skärmar eller ta bort accenter.
- Hantera tysk ß/ẞ konsekvent och testa fem-grafemregeln med de exemplen.
- Granska återstående språk mot lämpliga språkvisa källor och låt modersmålstalare kontrollera tveksamma poster.
- Verifiera Unicode-segmentering på minsta stödda iOS/Android-version före garanti för alla inhemska skriftsystem.

## Testbegränsning

Den första breda körningen gav 278 godkända av 279 tester: en befintlig iOS-samtyckeskontroll misslyckades, men alla dess 7 tester passerade vid separat omkörning och den slutliga hela omkörningen gav **279 av 279 godkända tester**. Ingen annonskod har ändrats; detta är inte en bekräftad annonsfix.

## Källor

- https://github.com/wooorm/dictionaries/ – varje ordbok har egen licens; samlingsprojektets MIT-licens gäller inte automatiskt data.
- https://github.com/wooorm/dictionaries/tree/8cfea406b505e4d7df52d5a19bce525df98c54ab/dictionaries
- Befintlig proveniens: `src/lib/ord/words/README.md`, `WORDFREQ-NOTICE.md`, `schedule-korean-v3.json`.
