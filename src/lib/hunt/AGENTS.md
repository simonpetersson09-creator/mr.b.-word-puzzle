# Ordjakt architecture
- Keep shared panels and ad exits; use monthly ranking styles, first result per day and union-based hunt backups.
- Saved bonus values feed every score view; language-scoped rankings compare like with like.
- Keep raw dictionaries immutable for dated board generation and legacy bonus recovery; filter playable guesses and solutions separately so safety edits cannot reroll boards or erase saved scores.
- Keep language parity with Word Puzzle's playable locales, not UI-only locales. New languages use a separate generation epoch and whole grapheme tiles; retain original eleven schedules and bundle source provenance/licenses offline.
- Bundle script-specific fonts where system fallback loses glyphs; reject numeric or standalone-mark tokens from new dictionary snapshots so every tile has a visible base letter.
- Keep Ordjakt UI copy in one complete, typed offline locale catalog shared by game, rules, menus and ranking; this prevents mixed-language screens without importing game logic into menus.