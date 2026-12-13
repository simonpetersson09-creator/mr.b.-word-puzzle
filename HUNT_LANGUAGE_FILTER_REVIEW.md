# Ordjakt language separation

Rule: a playable word must belong to the round's language; foreign-language fallback must not affect guesses, possible-word counts or missed words. Settled results are preserved.

## Paths inspected

- Game language: `src/routes/index.tsx` passes the active Word Puzzle language; `useHuntBoard` locks to an already saved hunt language. Phone language remains the default, while explicit player choices and saved rounds are retained.
- Dictionary loading: `loadHuntWords` loads the selected locale's approval snapshot before exposing raw schedule data. Failed loading produces the existing unavailable state, never another locale or unfiltered vocabulary.
- Guess validation, count, bonus and missed list: `word-policy.ts` and `playable-board.ts` share the same lexical approval gate and safety exclusions. Raw schedules remain unchanged.
- Found-word display, score, statistics and recovery: saved found words/bonuses are retained. `savedHuntScore` reads raw historical schedule data independently from current approvals.
- Background upload and friend cards: `syncHuntResults` sends the filtered total saved by new games, with the historical raw total as fallback only for existing saves. Cloud backup/restore union retains those saved fields and results.
- World/Friends leaderboard: the UI no longer substitutes English for unsupported languages; caches are keyed by language. SQL migration definitions for `hunt_language_monthly_board` restrict the pool to `r.language=p_language`. `hunt_submit` stores language and counts rather than word strings, and preserves the first settled result. No SQL, permissions or settled server rows changed in this request.
- Offline attribution/export: source attribution and the approval snapshots/provenance are included. Raw source dictionaries remain available as frozen schedule inputs, not permitted guesses.
- Other games: Word Puzzle's validator reads the selected language's own pack; Mini Crossword's catalog loader reads the exact requested language and returns unavailable rather than loading another catalog. Their answer schedules, catalogs and saved records were not changed.

## Limitations

All 32 locales now have independent lexical checks, but a spelling dictionary can contain native loanwords and names. This is not a guarantee of editorial perfection. No subtraction of other languages' vocabularies is used, because it would reject genuine homographs such as Swedish AND and DOG. Historical boards can have fewer approved solutions after filtering; board rerolling and artificial filler are not used. New signed phone packages and physical-phone checks remain outstanding.