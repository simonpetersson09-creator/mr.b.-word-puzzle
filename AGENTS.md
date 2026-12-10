<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project architecture
- Record native interstitial Showed callbacks in a serialized Preferences/local recovery queue, deduplicate by dated round and send through a capability-checked RPC; admin aggregates test and production separately without exposing device IDs, and telemetry never blocks gameplay.
- Keep admin credentials only in transient page memory and verify the configured secret server-side before privileged reads; aggregate app-only daily results in SQL without exposing device identifiers.
- Hub admin uses exp.hex HMAC-SHA256 via Web Crypto verification on every admin request; keep tokens in page memory and remove them from the URL, never cookies/storage, so cross-domain iframes work without changing password access or statistics.
- Keep daily-game logic and licensed dictionaries separate from presentation; pure tests protect scoring and calendar rules.
- Store daily rounds in a versioned local snapshot with native mirrors and a serialized, capability-checked server backup that both start-up and the server merge by union; a private recovery code restores them on reinstall without accounts or blocking play.
- Retain immutable dated answer schedules and saved answers; app updates must not change already assigned puzzles.
- Freeze schedules apart from dictionaries; changes need a new epoch to preserve assignments.
- Use a language-scoped frozen expansion snapshot with dictionary provenance for later additions; its own epoch preserves every other language and historical rotation while the same entries extend guess validation and offline license export.
- Use tested native Share/Clipboard adapters; cancellation is harmless and answers stay private.
- Use native Vietnamese composition and bounded large keyboards; normalize after composition ends.
- Retain failed commits in memory; reconcile native copies before retrying writes.
- Require device-held capabilities for ranking writes; legacy RPC is read-only and local scores lack anti-cheat verification.
- Keep the normal TanStack Start bootstrap; native packaging substitutes a game-only route tree and client-only root so web admin/server functions cannot enter offline bundles. Local assets and word lists allow offline mobile play.
- Share Android IDs via JSON; explicit release uses production, otherwise tests. UMP gates requests; missing ads never block play.
- Compute game-day keys from the device timezone's wall-clock parts; this preserves the daily boundary across daylight-saving transitions.
- Derive countdown deadlines from the next actual gameDate transition and refresh against wall-clock time; this keeps local releases correct across DST, timezone changes and suspended apps.
- Use a frozen seeded answer shuffle from the new schedule epoch while retaining existing saved answers; offline restarts must not reroll puzzles.
- Keep interstitial policy in a dated-round adapter; consent precedes preload, and result/board next actions share an exit awaiting ad dismissal before unlocking the next word to avoid inventory races; unavailable ads never block play.
- Keep iOS default; explicit Capacitor CLI targets override inherited platform env, and reject untargeted platform commands to avoid cross-app identity writes. SDK 36/Java 21 and complete source/offline-asset sync receipts guard Android releases. Signing stays external.
- Run Android preparation through platform-scoped Capacitor sync hooks and local Node CLIs, not Bun; every bundle prepares its release snapshot first. Guard both Gradle variants with matching snapshots and reject release flags for test APKs. Check JDK 21/SDK 36 before compilation and pin text-patched plugins so clean installs cannot silently invalidate native patches.
- Use Yatzy's language registry, native device-language detection and bundled translations; fallback copy is English until each locale is fully reviewed.
- Store the chosen word language on each dated round and lock it after the first valid guess; switching languages must never grant another daily game or lose statistics.
- Key daily words by date and bounded slot, retaining the original date-only key for the first word; unlock subsequent slots only after completion and keep streaks based on winning days rather than word count.
- Segment words into Unicode grapheme clusters; use the native text keyboard for scripts that cannot fit a fixed alphabet keyboard.
- Bundle frequency-derived candidate dictionaries separately under their data license; languages without adequate offline word data remain unavailable rather than silently using another language's words.
- Show a state-aware welcome dialog on cold launch and native foreground entry; visibility changes cover the browser preview without replaying on focus alone.
- Preserve Greek tonos during input casing rather than altering frozen dictionaries or saved answers; accented scheduled words must remain winnable.
- Read and write recovery copies independently and notify subscribed UI on persistence errors; a broken primary must not prevent backup recovery or hide a native write failure.
- Bundle attribution, license texts and redistributable word data into the shared client UI; legal notices must remain readable offline in the native shell.
- Read saved ad choices from native UMP purpose bits using the reference apps' reproducible install patch; display only known purposes, never infer acceptance, and invalidate prepared inventory when consent changes.
- Block recovery writes on failed native reads or unsupported payloads and retain an older valid generation; ledger recovery unions valid slots independently from gameplay unlock rules to avoid erasing statistics.
- Keep per-key press pulses independent and submit pointer input on press-down; concurrent touch events must not overwrite each other's visible feedback or duplicate click input.
- Show a reduced-motion-aware word-win celebration before result exit; it must never run on restored results or move advertisement presentation into gameplay.
- Keep guess flips transient and cancelable, persist before animation, and lock input until the left-to-right reveal finishes; this avoids duplicate guesses, replayed flips and premature result/ad exits. Memoize dictionary-derived keyboard layouts to keep key presses responsive.
- Prepare iOS via the patched local-bundle → Capacitor sync → verified shared Release scheme → archive/export pipeline; Debug signs automatically, Release uses the supplied distribution profile; source checks guard identity/team/profile against cross-app signing. Never change save keys when configuring a new store identity.
- Country percentile uses a device capability and locale region via a private-table RPC; cache its last valid result locally and in native Preferences, retaining it until a successful refresh.
- Keep the legacy sound field in saved snapshots for compatibility, but never initialize audio; route vibration through the guarded native haptics adapter so unavailable device feedback cannot block play.
- Reconcile save mirrors by compatible guess prefixes, preserving witnessed wins on conflict and using deterministic ties with an error notification; normal commits must retain the saved answer, language and guess prefix.
- Patch the installed iOS interstitial executor reproducibly with native inventory generations and presentation deadlines; never treat a timeout as dismissal of a visible ad, and suppress foreground welcome during fullscreen ad/consent transitions.
- Screen unsaved legacy answers through frozen approvals; preserve saved answers and schedules. New approvals require editorial/native-speaker review.
- Generate ATT variant resources from the 40-language registry; iOS asks ATT on first launch regardless of UMP (App Review); preserve UMP REQUIRED on unknown refresh status.
- Register iOS/Android devices as hidden monthly_players on any leaderboard RPC contact (enabled=false until join) and log board calls in word_board_calls; admin "new devices" must not depend on the client sending join.
- Place-drop notices compare world boards to a persisted per-month baseline; never notify on first sight.
- Ordjakt: second game mode in the game route (native-safe) sharing header, panels and ad exit; lazy word lists, date+language seeded board.
