# Swedish word lists

## Swedish expansion (2026-12-24)

`schedule-swedish-v3.json` appends 20 harder, editorially chosen family-friendly answers to the 537 Swedish answers. All 20 already exist in `guesses.json` (same LGPL-3.0 source). The new Swedish rotation starts on 2026-12-24; earlier dates, saved answers and other languages are unchanged.

## Korean expansion (2026-11-20)

`schedule-korean-v3.json` adds exactly 300 Korean dictionary headwords to the existing 56 answers, independently of the immutable v1/v2 schedules. Each addition has five NFC Hangul syllable blocks and an original dictionary URL. They are also accepted as guesses. The new rotation starts on 2026-11-20 (local game day at 03:00); historical assignments and saved answers are unchanged. Other languages retain their schedules.

Source: [spellcheck-ko/hunspell-dict-ko](https://github.com/spellcheck-ko/hunspell-dict-ko), non-legacy `data/entries/*.yaml`, downloaded 2026-11-19. Copyright © 2008–2019 hunspell-dict-ko contributors; © 2017–2019 National Institute of Korean Language. This separately distributed adapted subset is CC BY-SA 4.0, see `CC-BY-SA-4.0.txt`; the combined GPL Hunspell dictionary is not bundled. The snapshot records archive SHA-256, source URLs and selection method. AI editorial screening checked the headwords and definitions for everyday meaning and inappropriate senses; independent native-speaker review is still required, and the blocklist is not a safety certification.

## Expanded validation and international candidate packs

`inflections.json` adds 4,859 Swedish five-letter entries. Together with the 4,443 base entries, the validator now covers all 9,302 lowercase five-letter forms produced by expanding the original Swedish Hunspell dictionary with `unmunch`, including real inflections such as BILAR, HUSET, AGADE, BENAR and BILOR. The expansion was generated on 2026-12-03 from source revision `8cfea406b505e4d7df52d5a19bce525df98c54ab` (dictionary SHA-256 `540ff8d0d9b05aae66dd919625d3a0bd25026d1e157027e6602e5dd11a07b645`, affix SHA-256 `ff8ddb979daa9f128e7489ece5edd666ada7af787933221543b7cecb2b3ed478`). Original entries and frozen daily answers are unchanged.

`packs.json` contains separate frequency-ranked five-grapheme candidate guess lists and frozen 240-entry answer pools for 31 other locales, generated from wordfreq 3.1.1. Norwegian uses nb; Croatian uses sh; both Portuguese locales currently share the pt corpus. Sources, attribution and conditions are in WORDFREQ-NOTICE.md, WORDFREQ-LICENSE.txt and CC-BY-SA-4.0.txt. Derived lists are CC BY-SA 4.0. Frequency alone does not prove dictionary validity: international pools require native-speaker/editorial review before release, including names, loanwords, profanity and script-specific grapheme conventions. Thai, Gujarati, Kannada, Malayalam, Marathi, Odia, Punjabi and Telugu currently have no adequate wordfreq corpus and are disabled for word selection. UI language selection retains all 40 Yatzy locales; untranslated new copy currently falls back to English.

`guesses.json` contains 4,443 unique five-letter lowercase Swedish base entries (normalized to NFC uppercase) extracted from https://github.com/wooorm/dictionaries/blob/main/dictionaries/sv/index.dic on 2026-11-12. Only A–Z and ÅÄÖ entries are included; Hunspell inflection flags and proper-name entries are excluded. This is a base-word list, not every possible inflection.

Source: Göran Andersson's Swedish spell-checking dictionary, copyright © 2003–2019 Göran Andersson. License: LGPL-3.0, see COPYRIGHT, LGPL-3.0.txt and GPL-3.0.txt. Both lists remain separately editable and distributable under LGPL-3.0. The original dictionary source is available at the URL above. The filtering method is `^[a-zåäö]{5}$` on the text before the first `/`, uppercase, unique, sorted.

`answers.ts` is a manually selected subset of familiar words from that dictionary, under the same license. Its immutable v1 order repeats every 72 days starting 2026-11-12 (Europe/Stockholm). Future word-list expansions must start a new dated schedule and retain v1 for its historical dates. A saved round stores its assigned answer.