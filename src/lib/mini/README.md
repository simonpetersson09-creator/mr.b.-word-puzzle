# Mini Crossword frozen 6×6 catalog

`catalogs/*.json` retains the original 5×5 epoch, unchanged. `catalogs-v2/*.json` is the new 6×6 epoch. A started round always uses its saved full puzzle snapshot, including its language, clues and letters; the new epoch never replaces an in-progress or completed puzzle. There is one round per local game day at the existing 03.00 boundary.

The fixed 62-day schedule runs from 13 December 2026 to 12 February 2027 on each of the 32 playable languages. Grids are connected, every white cell belongs to a clued word, every contiguous run of two or more cells is listed, and no grid repeats within a language. Each grid has 24–32 letter cells (at most 12 black cells), using whole Unicode graphemes. Individual words may repeat across days; there is no runtime generation or random rotation. Future content must append reviewed dates instead of rewriting this epoch.

Elapsed time now records foreground, unobscured gameplay only. Native background/foreground, browser visibility, shared dialogs/menus, Mini panels and ad transitions pause/resume a monotonic timer. Partial seconds are flushed on pause, unmount and completion; resume never adds absence. The existing elapsed field and recorded results are preserved, so previously inflated times cannot be reconstructed or rewritten.

## Vocabulary and editorial provenance

Candidate words were selected from **wordfreq 3.1.1** by Robyn Speer, filtered through the existing language-scoped approvals in `../hunt/language-approvals/`, and screened with exact language-scoped editorial exclusions. See `../hunt/README.md` and `../hunt/language-review.json` for the independent spelling sources, source hashes and limitations. Only filtered candidate vocabulary is included, not the reference Hunspell dictionaries. Japanese candidates use kana. Croatian uses the sh corpus and Brazilian Portuguese the pt corpus, with separate original puzzles and clue packs.

Derived vocabulary and catalog data are **CC BY-SA 4.0**, including the newly arranged grids and AI-assisted original clue drafts. They are adaptations, not NYT content. Wordfreq software is Apache 2.0. The original wordfreq attribution, data-source notices and full CC BY-SA 4.0 / Apache 2.0 license texts are bundled in the app's word-license panel and export (`../ord/words/WORDFREQ-NOTICE.md`, `WORDFREQ-LICENSE.txt`, `CC-BY-SA-4.0.txt`).

Editorial checks exclude flagged names, abbreviations, foreign/invalid forms and inappropriate vocabulary before freezing the catalog. Clues aim for indirect but fair wording and the exact answer form. Structural and automated checks do not certify naturalness, cultural suitability or a uniform difficulty across languages. Independent native-speaker review remains required before store release.

The separate `catalog-review-v2.json` records language-scoped editorial answer approvals and exclusions, independent of the selected daily grids. Tests bind every new answer to those sets; gameplay does not load them. All retained answers and clues received a full AI-assisted editorial pass, including unchanged base vocabulary. Romanian and Norwegian needed additional language-verified, separately reviewed candidate words after exclusions made their initial grid pools too small. Rejected answers never return through filler generation.
