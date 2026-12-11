# Annonsloggning och jämförelse med Yatzy

## Utökad diagnostik 11 december 2026
- Separat privat logg för Word Puzzle och Ordjakt: laddning påbörjad, laddad, laddningsfel, visning begärd, bekräftat visad, visningsfel, utebliven visning och stängd annons. Den tidigare visningsräknaren ändras inte.
- Orsaker skiljer mellan inget annonsutbud, nätverksfel, tidsgräns, pågående laddning, inte färdigladdad, för gammal annons, fel ordomgång och ändrade/otillgängliga samtyckesförutsättningar. Okänd orsak förblir okänd; ej tillåtlig annonsbegäran är inte bevis för nekat samtycke.
- SDK-laddningskoder klassificeras separat för iOS/Android. Visningsfel använder inte laddningskodernas betydelser. Inga råa felmeddelanden, ord, gissningar eller namn skickas.
- Upp till 1 000 väntande händelser bevaras i lokal/native återhämtningskö i högst 30 dagar. Kön återförsöker vid start, online och synlig app; servern deduplicerar per enhet, daterad omgång och händelse. Loggning väntas aldrig in av spelutgången.
- Servern kräver enhetens privata behörighet, avvisar webb och fel behörighet och lämnar inga direkt läsbara spelarloggar. Serverprov återläste två exakta testposter för båda spelen; dubletter avvisades som nya poster och testenheten togs bort.
- Matchande `project.ad_diagnostic` registreras i besöksanalysen utan identifierare. Native-serverloggen är den beständiga källan; det inbyggda analysverktyget behöver inte finnas i telefonpaketet.
- 115 native-tester samt fyra spel-/samtyckesflödestester godkända. I en samtidig fullkörning passerade 718 tester medan ett samtyckestest nådde sin femsekundersgräns; samma test passerade separat.
- Nya iOS-/Android-paket och fysisk telefonkontroll krävs. Äldre appversioner kan inte ge dessa orsaker retroaktivt. Inga nya adminvyer har lagts till.
- Måttet avslutade ordrundor per dag räknas av befintliga `monthly_rounds`, inte av annonsdiagnostiken.

## Vad som registreras
- Den ursprungliga visningsräknaren räknar endast native-bryggans bekräftade `Showed`-händelse för mellanannonser, inte förladdning, försök, utebliven annons eller intäkt; den nya diagnostiken ovan är separat.
- iPhone/Android, test/produktion, daterad ordslot och visningstid. Inga ord, gissningar eller spelarnamn.
- Admin visar antal, plattformsuppdelning och testannonser separat; visningsdagen följer svensk tid. Äldre appversioner skickar inte denna loggning.
- Lokal/native kö återförsöker vid start, online och synlig app. Upp till 90 händelser bevaras högst 30 dagar. Misslyckad native-läsning får inte ersätta kön.
- Enhetsbehörighet skyddar inskickning och samma ordslot kan inte registreras två gånger. Det är appdiagnostik, inte verifierad AdMob-fakturering eller en fullständig anti-fusk-lösning.

## Jämförelse med Yatzy
Referens: skrivskyddad Mr.B. Yatzy, version `856d49d7`. Ingen referensapp har ändrats.

| Inställning | Word Puzzle och Yatzy |
| --- | --- |
| Samtycke före annonsbegäran | Google UMP, native `canRequestAds` avgör tillåtlighet |
| Misslyckad samtyckeshämtning | Native UMP-reserv, aldrig antagande om godkännande |
| ATT | Endast iOS; fråga endast vid `notDetermined` |
| Sparade annonsval | Native UMP-purpose-bitar, okända värden visas inte som godkända |
| Ändrade annonsval | Googles integritetsruta, förberedda annonser ogiltigförklaras |
| Utveckling | Testannonser; Android produktion endast uttryckligt releasebygge |
| Produktions-ID:n | Varje app behåller sina egna, inga ID:n kopieras från Yatzy |
| Annonsfel | Får inte blockera sparat spel eller fortsättning |

Skillnader som behålls avsiktligt: Word Puzzle har bara mellanannonser vid resultatutgång, efter första giltiga gissningens förladdning. Yatzys banners, belöningsannonser och appöppningsannonser ska inte kopieras. Word Puzzle använder AdMob-plugin ^8.3.0; referensen ^8.2.1. Det är inte en identisk kopia av Yatzys större annonsmotor eller all diagnostik.

## Verifierat
- 191 tester godkända; samtycke, Android test/release-ID:n, alla tre ordslotars annonsflöde, dublettskydd, failed/no-fill utan loggning och offlineåterhämtning.
- Bekräftad testhändelse genom presentationsbryggan till verklig RPC och inloggad admin. Fel enhetsbehörighet och webbplattform avvisades. Testuppgifter borttagna efter kontrollen.
- Admininloggning, kolumner, datum, avläsning och utloggning fungerar utan observerade körfel. Senaste automatiska byggkontroll: OK.

## Återstår
- Publicera webben för adminändringen; bygg/synka och släpp nya iOS-/Android-versioner för loggningen. Inget publicerades i denna ändring.
- Fysisk telefonkontroll av verklig annonsvisning och samtyckesrutor.
- AdMob-kontots publicerade samtyckesmeddelanden, geografiska inställningar och leveransstatus kan inte verifieras från appkoden.