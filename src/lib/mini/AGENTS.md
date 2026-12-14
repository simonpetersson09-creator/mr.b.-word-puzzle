# Mini Crossword
- Keep original catalogs immutable and append new content under a separate frozen epoch; saved full puzzle snapshots always take precedence so updates never reroll started grids.
- Keep the frozen editorial approval sets separate from puzzle catalogs and validate each answer against its own language; independent sets catch accidental foreign or excluded answers without loading review data into gameplay.
- Use whole Unicode grapheme cells and lock the language on the first start so switching languages cannot grant another daily result.
- Store one round per local game day, with native Preferences/local mirrors and private union-preserving Cloud backup; failed reads must not overwrite native copies.
- Record hints/checks separately, exclude assisted solves from best time, and persist completion before shared ad exit; restored completions never replay an ad.
- Derive completed-only statistics in statistics.ts using dated calendar keys; assistance stays in solve counts/streaks but not best or latest-30 unassisted averages, so UI and history agree without changing saved rounds.
- Keep lightweight UI translations independent of puzzle catalogs; app language controls labels/statistics while saved puzzle language controls clues and keyboard, preventing menu changes from rerolling games.

- Upload only completed unassisted saves through capability-checked app-only RPCs; rank each language/month by raw mean time then solve count, retain the first dated result, and transfer ownership with backup restoration so retries never rerank old solves.
- Reuse monthly leaderboard classes and UI-language labels with the saved puzzle language as the pool; preview players stay display-only and never enter live ranking.
- Measure only foreground, unobscured Mini gameplay with a monotonic clock; flush on pause/exit/completion and reset the interval on resume so absence cannot inflate saved times. Keep previous recorded times unchanged.
- Derive green cells from whole solved entries; reveal only newly solved cells with transient, reduced-motion-aware flips, never replay on restored saves or persist animation state.

- Resolve entry selection through unfinishedMiniEntry for cells, direction controls and navigation so solved clues do not trap players.

- Keep the three direction/hint controls equally wide in one compact row; retain saved legacy checks as assistance so removing the Check control never rewrites history.
- Select completion ad inventory from actual unsolved entries near completion, reuse ready hint inventory, and refresh after hint consumption; progress restoration uses the same policy without replaying completed ads.
- Keep completed friend summaries (including assisted solves) in private capability-written rows separate from unassisted ranking; expose only date/time/help status to accepted friends and transfer them with backup ownership.
