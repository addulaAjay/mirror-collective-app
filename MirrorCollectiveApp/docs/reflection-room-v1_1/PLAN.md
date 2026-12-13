# Reflection Room V1.1 — test-ready plan

**Goal:** a tester can do Maya's journey end to end on the staging build, and every number, label and
practice on screen traces back to their own words in Mirror Chat.

**Spec:** *Reflection Room Product and Engineering Handoff V1.1* (28 Sep 2026), "the handoff" below,
with *Maya's User Journey* as the walkthrough and *The Human Pattern Stack* as background.
**Design:** Dev-Master `xn6MdQV0gGGeedaFtHWWCo`, page *Reflection Room V1* (`7128:1706`).
**Repos:** `mirror_collective_python_api` (FastAPI on Lambda, DynamoDB, OpenAI) and this app.

---

## 1. Where we are

Both repos already have a working **V1** Reflection Room. V1.1 changes **where the patterns come
from**. Today they are seeded from quiz answers and nudged by helpful votes. In V1.1 they come only
from the user's own words, and the quiz only picks the motif.

| Handoff stage | Backend today | Frontend today | Verdict |
| --- | --- | --- | --- |
| 1 Capture (chat turn saved) | Saved to `messages`; only an in-process `asyncio.create_task` hook (not durable on Lambda) | — | Needs connection |
| 2 Extract (LLM → observations) | Nothing. `archetype_engine` is keyword regex over other motifs | — | **Build** |
| 3 Score (7d windows, trend) | Nothing. `tone_state` is assigned, not computed; quiz seeding + −0.10 per vote write it | — | **Build** (and remove the old writers) |
| 4 Publish `GET /echo/snapshot` | Exists, old shape (`loop_id`, `tone_state`), no `snapshot_id`, fails when the quiz session expires | Calls it; types match the old shape | Migrate contract |
| Quiz → motif | Exists: weights, 11 motifs, idempotency. Expiry is local midnight; manual tie override | Works; no idempotency key; no 24h reuse; no Recalibrate | Adjust |
| Signature | — | Exists, but still has the practice CTA; no "Building history" | Rework |
| Map | — | Fixed slots per family (distance ignores intensity); no grey, legend or pulse | Rework |
| Moment → practice → complete | Recommender, 17-practice catalog, cooldowns, personalization exist; request shape differs | Tap goes straight to the practice (no select → Continue); no Helpful; old completion copy; no idempotency | Migrate contract and rework |
| States (empty, stale, pending, offline, cooldown) | Partial | Mostly missing | **Build** |

Backend test suite: about 350 tests. Frontend Reflection Room: 22 files, about 137 tests.

## 2. Decisions (handoff defaults unless you say otherwise)

| # | Decision | Recommendation |
| --- | --- | --- |
| D1 | Quiz no longer seeds patterns; votes no longer change strength | Yes, per handoff §5 and §8. Remove `loop_seeder` writes and the −0.10 vote rule. |
| D2 | Expiry behaviour | **Motif expired (24h) → entry + quiz** (handoff §9; Maya's return visit). The app checks the motif session on entering the room; a visit already in progress may finish. **Pattern stale** (no evidence for 7 days) → hidden from current screens, history kept, "Share a new reflection to refresh your map." The snapshot API itself doesn't error on an expired motif; it reports `motif_session` and the app routes. |
| D3 | Motif session lifetime | **Confirmed:** rolling 24h from assignment, replacing local midnight. Recalibrate retakes early. |
| D4 | Quiz ties | Q3 tag among the tied, then alphabetical. Drop the manual override UI. |
| D5 | Motif IDs | **Confirmed:** rename to the handoff's `burst`, `tear`, `brick` in both repos (no users yet). |
| D6 | Extraction trigger | Required: without it every user sees only the empty state (handoff §1, §14). SQS queue written after the chat turn saves, consumed by a separate Lambda (retries, DLQ). Not `create_task`. |
| D7 | Extractor model | Existing OpenAI `gpt-4o-mini` with strict JSON-schema output, run at temperature 0. Upgrade later if the eval set says so. |
| D8 | Existing V1 loop rows | Delete them on cutover (they are quiz-seeded, not evidence). Staging only; production has no real V1.1 users yet. |
| D9 | Figma | The handoff wins where they differ: Signature has no practice; Moment uses patterns, not the motif. The designer updates those frames and adds the missing states (list in §6). |

## 3. Shared contract first (unblocks both sides)

One versioned contract, `rr-1.1`, committed in the backend and mirrored as TypeScript types and
fixtures in the app:

- `GET /echo/snapshot` exactly per handoff §7: `snapshot_id`, `config_version`, `generated_at`,
  `observed_through`, `status` (`ready | insufficient_evidence | stale`), `analysis_status`
  (`complete | pending | error`), `motif_session`, and `loops[]` with `loop_family`,
  `trend_state | null`, `trend_status`, `intensity_score`, `intensity_label`, `last_seen`,
  `recently_changed`, `icon_key`, `reflection_line`, `action_label`, `pattern_tags`.
- `POST /reflection/quiz`, `POST /echo/recommend-practice`, `POST /practice/complete`, and
  `PATCH /practice/completions/{id}/feedback`, per §13, with idempotency keys and typed errors
  `stale_snapshot`, `cooldown_active` (+`next_eligible_at`), `no_eligible_practice`.
- JSON fixtures: the §6 numeric case, first observation, 0/1/2/3/6 families, every empty/error
  state. Backend contract tests and frontend mock/tests use the **same files**.

The old `PATCH /practice/complete/{id}/helpful` stays as an alias until the app ships.

## 4. Work packages

Sizes are rough engineering days for one developer with this tooling.

### Backend

| WP | Work | Done when | Size |
| --- | --- | --- | --- |
| B1 | Contract + config: `rr-1.1` config files (family rubric, scoring settings, tone library with the agency-softening fix, first-observed lines/labels, practice matrix incl. pools A2/G2 and transition cooldown 18h) | Loaders validated by tests | 1 |
| B2 | `rr_observations` table (owner, source id/version, family, raw_level, confidence, span, tags, extractor/config version, superseded/deleted) + repo; idempotent upsert (one per family per source version) | Replaying an event adds nothing | 1.5 |
| B3 | Extractor: prompt + JSON schema from §3–4, validation (enums, ranges, spans), confidence ≥ 0.70 gate, negation/quoted/historical rules; reviewed example set (positive, negative, quoted, negated, ambiguous) as regression tests | Eval set passes; failures logged, not stored as zero | 3 |
| B4 | Capture pipeline: SQS enqueue after the chat turn saves → consumer Lambda → extractor → store observations. **Ends at storing observations**: no rescore or publish (B6 rebuilds on read). Edit/delete supersedes and invalidates. DLQ + alarms | A chat turn produces stored observations for its source version; the next snapshot read (B6) reflects them | 2 |
| B5 | Scorer: pure function for §5 (UTC buckets, latest per day, recency weight, F factor, windows, ±0.10, bands, active/fresh, ranking) | §6 fixture exact (0.75 / 0.50 / +0.25 / rising / high) and first-observation 0.65 / medium / null | 1.5 |
| B6 | Snapshot service v1.1: **rebuild-on-read** (`GET /echo/snapshot` rescores the observation window, publishes a new immutable versioned snapshot when evidence changed), statuses, first-observed copy, stale handling, no session gate; owns `analysis_status` **pending/error** and the **recovery** path (time out stuck extractions, re-queue on Retry); remove quiz seeding and the vote-delta writer | Contract tests on all fixtures; pending → complete/error and recovery covered | 2 |
| B7 | Practice v1.1: recommend by `snapshot_id` + selected family, stale_snapshot, full matrix, agency_low → A2, breath exclusions, family cooldowns, ranking (time-of-day off, 7-day −1), typed unavailable reasons; completion idempotent on `completion_event_id`; feedback PATCH | Acceptance cases in §16 "Content and practices" and "Safety and retries" | 2 |
| B8 | Quiz: rolling 24h, deterministic tie fallback, remove override, reuse within the window, remove `quiz_to_loop_seeding`, rename motif IDs | Existing quiz tests updated plus new expiry/tie tests | 0.5 — **done** (backend #188, app bridge removed) except removing `quiz_to_loop_seeding`, which moves to B5: the V1 `/echo/snapshot` reads it until the rr-1.1 snapshot replaces it |
| B9 | Deploy to staging, run migrations (drop V1 loop rows), restricted developer view of scores for the demo | Section 16 steps 1–5 shown on staging | 1 |

### Frontend (each screen through the `figma-to-rn` skill: Dev-Master states, simulator captures, report)

| WP | Work | Done when | Size |
| --- | --- | --- | --- |
| F1 | Types + client for `rr-1.1`; mock client rebuilt on the shared fixtures; idempotency keys; typed errors | Unit tests on every fixture | 1 |
| F2 | Snapshot store: one store, ignores out-of-order responses, keeps the last good snapshot with its timestamp, refresh after completion; persisted motif session (24h reuse) | Store tests incl. late responses | 1 |
| F3 | Landing + entry: reuse a valid session (skip the quiz), Recalibrate retake, fail state | Captures for each state | 1 |
| F4 | Motif room: one-liner, View Echo Signature | Captures | 0.5 |
| F5 | Echo Signature: remove practice CTA; Building history (grey, neutral line); 1–3 cards; empty/stale/pending | Captures for 1, 3, building, empty | 1.5 |
| F6 | Echo Map: radius from intensity, stable angles + collision handling, trend colours incl. grey (tokens), text legend, detail overlay, 10s pulse off with reduced motion | Captures for 1, 3, 6 families and building history | 2.5 |
| F7 | Mirror Moment: select → Continue (disabled until chosen), recommend by snapshot, cooldown/no-practice messages | Captures for unselected, selected, cooldown | 1.5 |
| F8 | Practice overlay + completion: Done/Close, optional Helpful, "Practice saved. One small step taken.", Back to Reflection Room / Home, retry without double-submitting | Duplicate-tap and timeout tests | 1 |
| F9 | Global states: no evidence + Open Mirror Chat, stale banner, analysis pending/retry, offline; real reduced-motion and private-mode prefs | Captures for each | 1.5 |

### Together

| WP | Work | Done when | Size |
| --- | --- | --- | --- |
| E1 | Section 16 demo on staging with a team-authored Maya script: source → extraction JSON → stored record → calculation → snapshot → three screens → completion → refresh unchanged | Recording + redacted outputs attached | 1 |
| E2 | All §16 acceptance cases as automated tests where possible (backend pytest + app jest) plus a manual checklist for the rest | Checklist all ticked | 1 |

**Total:** about 32 developer-days.

## 5. Sequence

1. **Week 1:** D1–D9 confirmed → B1 + F1 (shared contract and fixtures) → B5 scorer (pure, fast to
   prove) and B2 table, in parallel with F2 store and F3/F4.
2. **Week 2:** B3 extractor + eval set, B4 pipeline, B6 snapshot. Frontend F5–F7 against the
   fixture-backed mock.
3. **Week 3:** B7 practice, B8 quiz, B9 staging deploy (no staging yet as of 2026-12-06: every merge to backend main ships to prod, so test on prod accounts or set staging up first). F8–F9, then switch the app to staging.
4. **Week 4:** E1 demo, E2 acceptance, bug fixes, TestFlight build for testers.

The frontend never waits on the backend because both build against the same fixtures. The first
real end-to-end test on staging is at the start of week 3.

## 6. Design work needed (designer)

Missing or conflicting with the handoff in Dev-Master:

- Echo Signature without practice cards; **Building history** card (neutral grey).
- Echo Map: grey orbit, **text legend**, orbit radius by intensity; 1-, 3- and 6-family layouts.
- Mirror Moment: unselected / selected / Continue disabled; cooldown and no-practice messages.
- Practice overlay: optional **Helpful** control. Completion: "Practice saved. One small step taken."
- States: no evidence ("Your map is taking shape…" + Open Mirror Chat), stale, analysis pending/error, offline.
- Landing: returning user with a valid motif (skip quiz) and **Recalibrate**.
- Welcome card mismatches already found (copy, close button, glow, arrow).

Until frames exist, the app follows the handoff's copy and existing components, and the visual-QA
report lists each state as "no Figma frame yet".

## 7. Risks

| Risk | Mitigation |
| --- | --- |
| Extractor quality (false patterns from quoted or past text) | Reviewed eval set as regression tests; confidence gate; deterministic temperature 0; versioned prompt |
| Privacy: chat text sent to the extractor and stored spans | Only user-authored turns; evidence text stays in the protected source store; snapshots and logs carry IDs only; deletion cascades |
| Lambda background work lost | SQS + DLQ, idempotent consumer |
| Cost/latency per chat turn | `gpt-4o-mini`, one call per turn, async (chat response is not delayed) |
| Two writers on loop state during cutover | Remove seeding and the vote-delta writer in the same release as the scorer |
| App and backend ship different assumptions | One `rr-1.1` contract + shared fixtures; contract tests on both sides |

## 8. Definition of test-ready

- All §16 acceptance cases pass (automated or checklist) on the staging build.
- E1 demo recorded with the build ID and extractor/config versions.
- Every Reflection Room screen has a visual-QA report with simulator captures for each state.
- TestFlight build pointing at staging, with a short tester script (Maya's journey, plus a no-chat
  user and a returning user).

## 9. Follow-ups found in review

| Item | Owner | Notes |
| --- | --- | --- |
| `analysis_error` recovery | Backend (B4/B6) | The app's Retry only re-reads `GET /echo/snapshot`. Unless the backend re-queues failed extractions itself (DLQ redrive or retry on the next turn), the snapshot stays `analysis_error`. Either re-queue automatically or add a re-extract endpoint the app can call. |
| Trend colour variables | Design | Steady #b18df3 and Softening #55d2de have no Figma variable; the app uses code-defined `palette.trend.lavender` / `palette.trend.aqua`. Add Trend/Steady and Trend/Softening variables so they move into `design/figma-tokens/tokens.json` before F6 reuses them. |
| §14 Private Mode ("Mask specifics until Reveal") | Product / App | **F9:** the app now honours the stored `private_mode` flag from `GET /me/preferences` (Signature cards, Map orbits, Moment options and an open practice are masked until Reveal; reveal clears on blur/background). There is still **no in-app control to turn it on** (only `PUT /me/preferences/flags`). **Fails closed** (F9 review): while the flags load, and when reading them fails, Signature/Map/Moment stay masked as if Private Mode were on; once the flags say it is off the specifics appear. After a failed read, Reveal shows the screen and retries the read (no telemetry beacon, since it is not a Private Mode reveal). The flags are **cached for the session**: a change made elsewhere reaches the screens after the next sign-in; when the toggle is built it must update `PreferencesStore` locally (optimistic set) or call `clear()` + `load()`. Re-masking on 'inactive' (Control Center, notification shade, Face ID sheet) hides an open practice; the practice and the helpful answer live in `moment.phase`, so Reveal resumes the same practice (pinned by a Moment screen test) — only the overlay's scroll position is lost. Product: decide where the toggle lives (Settings?) and confirm the inactive re-mask UX. |
| Other user-scoped caches on sign-out | App | `resetReflectionRoomV11()` (called from `SessionContext` on every session end) clears the rr-1.1 snapshot, the preference flags (F9), the motif session and, through `onReflectionRoomReset`, `JourneyContext`'s in-memory `motif` (F9 review). On forced logout the tokens are cleared before the user data. After `clear()` the SnapshotStore stays **closed** (no fetch) until a screen of the next session mounts, so a screen left over from the ended session can neither refetch with the old token nor loop on a "no token" 401. Later: move the hub and Today's Motif onto the rr-1.1 motif session and drop `JourneyContext.motif`. |
| Idle store after `clear()` | App | **Fixed in F9:** `useRRSnapshot({ refreshOnMount: true })` refetches when the store goes idle-empty while the screen stays mounted. |
| Echo Map info overlay copy | Product | **Figma takes precedence (Product, 2026-12-13).** A1 (`feat/rr-figma-copy`) replaced the F6 handoff rewrite with the Figma 7128:2361 / 7128:2369 copy verbatim ("Distance = influence", Near YOU / Middle orbit / Outer orbit), along with Mirror Moment info 1 and 3, the Today's Motif Spiral paragraph and the Signature loading paragraph. Pinned by `copy.test.ts` and the Echo Map screen test. Open risks Product should sign off are listed in `FIGMA_VS_HANDOFF.md`. |
| Echo Map: Figma vs handoff encoding | Design (Aneesha, radius bounds per §9) | Figma 7128:2411 uses fixed node slots with Border/Subtle node borders and three coloured rings at fixed radii that belong to no family, so neither per-family intensity (§9: distance from YOU) nor trend (§9: colour) shows. The app keeps Figma's structure (YOU, six thin rings, 100pt nodes in Figma's slots) and adds the encoding: each family has its own ring at `outer − intensity × (outer − inner)` over Figma's 56–88pt coloured band, in its trend colour, joined to its node by a short connector (§9 "tangential label placement"); node borders and halos use the trend colour. **Needs design sign-off** on the ring band, connector style and node border colour. |
| Echo Map loading icon slots | Design | Figma's loading frame 7128:3134 orders the family icons differently from the map 7128:2411 (feather upper-left, spiral top, flame upper-right, trend arrow lower-left, droplet bottom, candle lower-right). The app uses the 2411 slots in both states so a family keeps its position. Update 7128:3134 to match, and confirm whether loading icons are dimmed. |
| Echo Map equal-intensity rings | Design | Two families with the same intensity share a ring radius, so their trend rings overlap and only one colour shows on the ring (connectors, node borders and halos keep their own colour). Design may prefer arcs per family. |
| Mirror Moment / practice copy | Product | **Figma takes precedence (Product, 2026-12-13).** A2 (`feat/rr-figma-practice-flow`) replaced the F7/F8 handoff copy: CONTINUE hidden until a choice, overlay "TWO MINUTE PRACTICE" + the chosen action label, DONE only (× and "Was this helpful?" removed, invisible cancels added, `helpful: null`), Practice Complete Figma copy + GO TO REFLECTION ROOM. Still app-authored and needing sign-off: the cooldown / no-practice / stale / failed-recommendation lines and the save-failed line. Risks in `FIGMA_VS_HANDOFF.md` (#11, #13, #14). |
| Practice error envelope | Backend (B7) | The app reads `cooldown_active` + `next_eligible_at`, `no_eligible_practice` and `stale_snapshot` from the backend error envelope (`v11/client.ts`): the code from `errorCode` (BaseAPIException), `error.code` or a bare `error`; `next_eligible_at` from the top level, `error` or `details`. B7 must return exactly these, or Mirror Moment shows the generic "couldn't load that practice" line. |
| Practice contract fixtures | Backend (B7) | **Done.** B7 ships the practice wire shapes as `contracts/rr-1.1/fixtures/practice/*.json` (`{ status, body }`, bare bodies, errors as top-level `{ error, message, next_eligible_at }`). `node scripts/sync-rr-fixtures.mjs` copies them into `v11/__fixtures__/practice` (`--check` also flags app-only fixtures); `MockRRClientV11` serves them and `v11.practiceFixtures.test.ts` pins the client and the mock against them (byte-compares with the backend when `MC_BACKEND_REPO` or the sibling checkout has them). The app handles every B7 error code (`v11/practiceErrors.ts`). |
| `/practice/complete` concurrent duplicates | Backend (B7) | After the app's 15 s timeout the retry sends a second `POST /practice/complete` with the same `completion_event_id` while the first may still be running. Today's V1 handler looks the key up first and records the response at the end, so two concurrent requests can both pass and record two completions / extend the cooldown twice (breaks §13 "record once"). B7 must claim the key first with a conditional write (`attribute_not_exists` on user + `completion_event_id`); a concurrent duplicate returns the original outcome or a retryable "in progress" error. Add a concurrency test. |
| Release gating for F7/F8 | App / Release | Prod `POST /echo/recommend-practice` is still the V1 route (`session_id` / `selected_loop`, `FALLBACK_ON_COOLDOWN` / `NO_ACTIVE_LOOPS`), and nothing on backend main returns the rr-1.1 practice contract yet. `REFLECTION_ROOM_USE_MOCK` defaults to false, so **no TestFlight or store build may include F7/F8 until B7 is merged and deployed**; before then every Continue shows "couldn't load that practice". |
| E2E: Mirror Moment against deployed B7 | QA | After B7 deploys: run Mirror Moment on a prod test account and check (1) the `{success, data}` recommendation and completion envelopes render a practice and reach Practice Complete; (2) cooldown shows the local next eligible time from `next_eligible_at`; (3) `no_eligible_practice` and `stale_snapshot` show their lines; (4) a retried Done records one completion. |
| Completion accepted after a timeout | App / Backend | If `/practice/complete` times out (15s) and the user then closes the overlay, the server may still record the completion (cooldown starts) without the user seeing "Practice saved". Retrying with the same `completion_event_id` before closing is safe. Consider a feedback/"recently completed" hint later. |
| Offline detection | App | **F9:** BaseApiService reports an unreachable server as `status: 'NetworkError'`; the rr-1.1 client used to map that to `unknown`, so offline looked like any refresh failure. It is now `network_error`, and the screens say "You're offline…" (kept snapshot) or show an offline error (no snapshot). A timeout stays a generic failure. There is no NetInfo dependency, so offline is known only after a request fails. |
| F9 V1 cleanup | App | Removed (nothing in production imported them): `api/client.ts`, `api/index.ts` (`getReflectionRoomClient`), `api/mockClient.ts` (V1 mock), `api/realClient.ts`, `api/telemetry.ts`, `utils/labelFor.ts`, `utils/intensity.ts`, their tests, the V1 types in `api/types.ts` (snapshot, recommend, complete, room override, error envelope), `PRACTICE_SURFACES`, the `JourneyContext` snapshot cache and the unused `PRACTICE_HELPFUL` / `ROOM_OVERRIDE` / `TELEMETRY_EVENT` endpoints. The `labelFor` guard test now reads the full §10 label set (18 trend + 6 first-observed, 22 distinct) from a verbatim copy of the backend's `content.rr-1.1.yaml` (`v11/__content__/`, synced and `--check`ed by `scripts/sync-rr-fixtures.mjs`). Kept: `api/types.ts` quiz answer types and `MotifPayload` (quiz + entry screens), `JourneyContext` (welcome flag + motif). Every Reflection Room screen uses the rr-1.1 client from `v11/index.ts`; `REFLECTION_ROOM_USE_MOCK` defaults to false (no babel env plugin, so it is false in every build). Older app builds' V1 screens will break against the rr-1.1 backend; acceptable (no real Reflection Room users). |
| Private Mode / offline / last-updated copy | Product | F9 added copy with no Figma or handoff wording: "You're offline. Showing your last saved patterns.", "You're offline. Check your connection and try again.", "Last updated …", and the PRIVATE MODE mask ("Your patterns are hidden while Private Mode is on." / REVEAL). **Needs Product sign-off.** |
