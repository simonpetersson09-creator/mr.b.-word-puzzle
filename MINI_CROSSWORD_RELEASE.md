# Mr.B. Mini Crossword

## Current scope
- Third game under Mr.B. Word Grid in the existing native-safe game screen; new 6×6 grids and lilac styling. Saved original 5×5 rounds retain their full snapshots.
- One crossword per local game day, using the existing 03.00 boundary; no difficulty selector.
- 32 playable languages, with separate original clue vocabulary and 62 unique frozen grids per language: 13 December 2026–12 February 2027. No silent rotation after the last date.
- Across/down selection, physical keyboard, in-game keyboard with extra accent letters, and native text input for syllabic scripts.
- Hints/checks mark assisted solves; best time uses only unassisted completions. No time limit.
- Preferences/local recovery and existing private Cloud backup/recovery code include full dated puzzle snapshots.
- Shared ad preload on start/resume and saved completion before result exit; no-fill permits results. Restored completions do not replay ads. Mini events have separate private diagnostics.
- Own statistics and language-scoped monthly top 20, reached from the statistics header with the same monthly summary, World/Friends filters and previous-month navigation as the other games. Only completed solves without Hint or Check contribute; lowest raw mean time wins, then more solves. Existing friends' result cards remain unchanged.

## Editorial quality
Vocabulary and clues are original AI-assisted drafts, not material copied from NYT. Structural checks cover every scheduled crossword, grapheme length, numbering/crossing references, all contiguous word runs and connected white cells. These checks do not certify the linguistic accuracy, naturalness or difficulty of clues. Independent native-speaker editorial review is needed for every language before store release. Limited seed vocabulary repeats across different daily grids, although no entire grid repeats in the 62-day schedule.

The 6×6 epoch has a full AI-assisted editorial pass on every retained answer and clue in all 32 languages, with separate frozen language approvals/exclusions. Each language has 62 unique connected grids, at least 24 white cells and no excluded answers. Romanian and Norwegian use additional separately reviewed replacement vocabulary. All grids are prepared before release; there is no runtime generation. Original catalogs remain untouched.

## Verified in this session
- Monthly ranking follow-up: 876 tests pass. Rollback-only Cloud checks cover help/unfinished exclusion, app-only capability checks, first result, language/month filters, accepted friends, exact top-20 limit including ties, hidden players and different-device ranking restoration. Public RPC endpoints reject web requests. RLS blocks direct reads/writes and no test players remain.
- Ranking view tested in Swedish, English, German and Japanese at 320×568, 393×706, 393×852, 844×390 and 1280×1800: World/Friends, month navigation, refresh, back to statistics/game and no horizontal clipping. Preview players are presentation-only fixtures. Fresh native web bundle includes both Mini ranking RPCs and excludes admin; real phones still require a new signed version.

- Full suite: 797 passing tests, including both frozen catalog epochs, independent language approvals/exclusions, 6×6 loading, saved legacy grids and hint/result ad sequencing. Typecheck passes.
- Fresh 6×6 browser start, input, hint, check and persistence on all 32 languages; Swedish completion, statistics, reload and daily lock. License download includes all 32 current catalogs and their attribution.
- Native web bundle compiled outside the project; all 32 current catalog chunks are present and the admin reader is absent. The compiled app passed input, save/reload and layout checks with external requests blocked on 320×568, 393×706, 430×932, 844×390 and 1280×1800, plus Japanese and Bengali input. No horizontal spill or tiles outside the viewport. This does not test actual native keyboard, advertisements or signing.
- Earlier Cloud integration: rollback-only tests passed for older clients, stale completions, different-device recovery and Mini ad diagnostics. Private backups have RLS with no direct read policies. The 6×6 catalog switch changes no Cloud tables or backup format.
- Extended phone-layout review: 18 iPhone/Android viewport profiles, each portrait and landscape (36 cases), touch input, all 12 Swedish clues and simulated safe-area insets. All controls are reachable without horizontal spill, overlapping sections or clipped clues; eight small/short cases use the existing vertical game scroll. Fixed an inherited centered-modal margin shifting fullscreen statistics and landscape Mini spacing ignoring side insets. Word Puzzle/Ordjakt statistics also passed touch/back/bounds checks at 393×852 and 360×640 with safe insets. Eleven targeted component tests and native web compilation pass. These Chromium simulations do not certify real Safari/native keyboard behavior.

## Release blockers
- Native-speaker review of all 32 vocabulary/clue packs and new copy.
- More frozen content before 13 February 2027; append new dates without regenerating assigned dates.
- Fresh synced/signed iOS and Android packages, unused store build numbers, physical-device ad/ATT, input/composition, offline/update/recovery checks.
- A physical-phone check of recovery code transfer including Mini, Word Puzzle and Ordjakt. The existing Ordjakt ownership move is deliberately preserved.

## Repeatable checks
- `bun run test --maxWorkers=2`
- `src/lib/mini/ranking.test.sql`: rollback-only ranking, capability, help, language, month, tie/cutoff, friend visibility and recovery regression.
- `src/lib/mini/backup.test.sql`: rollback-only Cloud backup/old-client/stale-snapshot/recovery/diagnostic regression.
- Browser proof scripts in `/tmp/browser/mini-six` and `/tmp/browser/mini-native-final` for this session only.
- `bun run native:web --outDir /tmp/mini6-native-final` compiles a verification bundle without replacing the shipped native output.
- `scripts/prepare-mini-crosswords.mjs` is an editorial preparation tool. Never regenerate existing committed dates; generate in a temporary destination and append reviewed future dates.
