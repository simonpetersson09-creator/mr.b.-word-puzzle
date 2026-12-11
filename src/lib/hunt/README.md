# Ordjakt dictionaries

The bundled `words/*.txt` files are immutable schedule inputs. Do not edit them to clean playable vocabulary: their frequencies and candidate counts assign dated boards, and legacy score recovery uses the original bonus.

`word-policy.ts` contains exact, language-scoped exclusions. `playable-board.ts` filters the original board's solution list and selects a permitted bonus for new games. The game uses the same filtered dictionary for guesses, so exclusions also disappear from possible-word counts and missed-word lists. Saved found words and saved bonuses remain intact.

This is a targeted profanity/explicit-content cleanup, not a complete spelling or native-speaker review. Exact matching deliberately avoids substring filters and retains ambiguous ordinary words such as Swedish SEX (six). Add reviewed exclusions and regression tests here; broader dictionary revisions require a new schedule epoch.