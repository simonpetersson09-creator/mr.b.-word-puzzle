# Mini Crossword
- Keep original catalogs immutable and append new content under a separate frozen epoch; saved full puzzle snapshots always take precedence so updates never reroll started grids.
- Use whole Unicode grapheme cells and lock the language on the first start so switching languages cannot grant another daily result.
- Store one round per local game day, with native Preferences/local mirrors and private union-preserving Cloud backup; failed reads must not overwrite native copies.
- Record hints/checks separately, exclude assisted solves from best time, and persist completion before shared ad exit; restored completions never replay an ad.
- Derive completed-only statistics in statistics.ts using dated calendar keys; assistance stays in solve counts/streaks but not best or latest-30 unassisted averages, so UI and history agree without changing saved rounds.
