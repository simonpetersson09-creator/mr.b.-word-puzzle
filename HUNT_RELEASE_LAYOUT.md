# Ordjakt – annons och mobilkontroll 11 december 2026

## Annonsflöde
- Startknappen initierar samtyckeskontroller och förladdar annonsen för `hunt:<speldatum>` direkt, utan att invänta ett hittat ord. Återupptaget ofärdigt spel förladdar också; befintligt skydd hindrar dubbla laddningar.
- Avslut sparas först. Resultatet och resultatsidan hålls tillbaka tills annonsförsöket är klart; en synlig annons måste stängas. Statistik, inställningar, meny, vännotiser och Android Back får inte gå förbi utgången.
- Utebliven annons, ej tillålig annonsbegäran eller laddningsfel får fortfarande inte blockera sparade resultat. AdMob-leverans kan inte garanteras.
- Component tests check immediate preload, retained found words, persistence before presentation, withheld result until dismissal and no-fill recovery. The native Android adapter test confirms one Showed callback on finished hunt exit, never during play or twice.
- Alla 725 tester passerar med två arbetare och 15 sekunders gräns för långsamma tester. Detta är inte ett fysiskt iOS-/Android-annonsprov.

## Skärmändringar
- Startdialogen ligger i den gemensamma dialoglösningen, med avgränsad höjd och läsbar scroll för långa språktexter, inte ovanpå brädets knappar.
- Liggande telefoner har ett separat Ordjaktupplägg: brädet till vänster, tid/poäng/ord och knappar/hittade ord till höger. Word Puzzles liggande upplägg ändras inte.
- Färdigspelat läge är en egen centrerad sammanfattning, utan en ruta som överlappar Vrid/Ge upp.
- Långa knappar, rubriker och hittade ord får brytas. Den lilla datumraden under namnet håller sig inom rubrikens utrymme.

## Kontrollerat i webbläsare
- Start → giltigt dragord → Ge upp-bekräftelse/fortsätt → tidsavslut → statistik → Världen/Vänner → återgång till färdigspelat läge.
- 320×568, 360×640, 393×706, 394×852, 430×932, 360×740, 412×915, 852×393, 568×320, 768×1024 och 1280×1800.
- Alla 40 visningsspråk på 394×852 samt fjorton extra storleks-/språkfall utan textspill, överlapp, element utanför skärmen eller sidfel. Tyska/tamil även på de minsta stående och liggande skärmarna; bilder av start, spel, bekräftelse, statistik, ranking och sammanfattning inspekterade.
- Storleksbyte mitt under spel mellan 394×852, 852×393 och 320×568 håller brädet och knapparna tillgängliga utan överlapp eller textspill.

## Kvar på telefon
- Synka och bygg nya apppaket. Verifiera faktisk AdMob/UMP/ATT-visning och annonsstängning på fysisk iPhone/Android.
- Webbläsarstorlekar är inte en garanti för alla telefonmodeller, förstorat systemtypsnitt eller native-skyddszoner.