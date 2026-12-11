# Ordjakt dictionaries

## 32-language expansion

Ordjakt supports the same 32 playable languages as Word Puzzle (Swedish plus the 31 keys in its candidate packs). The original 11 dictionary files and their dated schedules remain unchanged. New language snapshots have their own `hunt-expansion-v1` generation epoch and use whole Unicode grapheme clusters per tile, including vowel marks and Hangul syllables.

The 21 added snapshots were generated from **wordfreq 3.1.1** using `scripts/prepare-hunt-words.py`. This is frequency-derived candidate vocabulary, not a certified spelling dictionary. The script retains 3–9 grapheme words in the language's native script, normalizes NFC/casing, deduplicates and sorts the first 100,000 frequency entries. Croatian uses the sh corpus; Brazilian Portuguese uses the pt corpus but has a separate language-scoped board and ranking. `words-expansion-v1.json` records corpus IDs, counts and SHA-256 hashes.

Japanese, Korean, Hindi, Bengali and Tamil use sixteen immutable verified board seeds per language from `syllabic-boards-v1.json`, prepared by `scripts/prepare-hunt-boards.ts`. Dated transforms and bounded mutations provide variety while retaining at least 30 possible words. Some syllabic boards have no seven-grapheme bonus word; no artificial word or substitute-language bonus is inserted. Dictionary hashes guard the prepared seeds. Existing game copy continues to use the reviewed Swedish/English copy with English fallback for other UI languages.

Derived word data is **CC BY-SA 4.0**. Source attribution, original data-source notices and license texts are bundled in the app's word-license panel and downloadable with all Ordjakt dictionaries for offline use. See `../ord/words/WORDFREQ-NOTICE.md`, `WORDFREQ-LICENSE.txt` and `CC-BY-SA-4.0.txt`. Names, loanwords, profanity and uncommon forms still require editorial/native-speaker review; these snapshots are not release certification.

Tamil game letters use bundled Noto Sans Tamil under the SIL Open Font License 1.1; see `NOTO-TAMIL-OFL.txt`. New word snapshots exclude numeric characters and standalone combining marks.

The bundled `words/*.txt` files are immutable schedule inputs. Do not edit them to clean playable vocabulary: their frequencies and candidate counts assign dated boards, and legacy score recovery uses the original bonus.

`word-policy.ts` contains exact, language-scoped exclusions. `playable-board.ts` filters the original board's solution list and selects a permitted bonus for new games. The game uses the same filtered dictionary for guesses, so exclusions also disappear from possible-word counts and missed-word lists. Saved found words and saved bonuses remain intact.

This is a targeted profanity/explicit-content cleanup, not a complete spelling or native-speaker review. Exact matching deliberately avoids substring filters and retains ambiguous ordinary words such as Swedish SEX (six). Add reviewed exclusions and regression tests here; broader dictionary revisions require a new schedule epoch.