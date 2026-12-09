# Reflection Room V1.1: acceptance checklist (handoff §16)

This checklist maps each **§16 required acceptance case** and each **§16 demonstration step** to
either an automated test that covers it or a manual step that a person runs on a device. It is
work package E2 in [PLAN.md](./PLAN.md).

- **Spec:** *Reflection Room Product and Engineering Handoff V1.1*, §16. Sections 5–14 are cited
  where §16 refers to them.
- **Verified on (2026-12-06):** every test named below exists on the branch shown for it. I
  checked backend branches with `git show <branch>:<path>`. App tests are on
  `feat/rr-global-states`, which contains F5, F6 and F7/F8.
- **Status key:** **Auto** means an automated test covers the case. **Manual** means a person
  must run it on a device or a deployed stack. **GAP** means nothing covers it yet; see
  [Gaps](#gaps-to-close-before-ship).

## Where the tests live

| Tag | Repo / branch | PR | Contents |
| --- | --- | --- | --- |
| `api@main` | `mirror_collective_python_api` main | merged | Scorer (B5), content, observation repo (B2), snapshot contract, quiz with 24h motif session (B8, #188) |
| `api@B3` | `feat/rr-extractor` | [api#189](https://github.com/addulaAjay/mirror-collective-python-api/pull/189) | Extractor, validation, eval set |
| `api@B4` | `feat/rr-capture-pipeline` (stacked on B3) | [api#191](https://github.com/addulaAjay/mirror-collective-python-api/pull/191) | SQS capture, consumer, erasure |
| `api@B6` | `feat/rr-snapshot-endpoint` | [api#190](https://github.com/addulaAjay/mirror-collective-python-api/pull/190) | `GET /echo/snapshot` rr-1.1, versioned snapshots, quiz no longer seeds |
| `api@B7` | `feat/rr-practice-v1-1` (stacked on B6) | [api#192](https://github.com/addulaAjay/mirror-collective-python-api/pull/192) | Recommend, complete, feedback rr-1.1 |
| `app@F9` | `feat/rr-global-states` (contains F5 #153, F6 #154, F7/F8 #155) | [app#156](https://github.com/addulaAjay/mirror-collective-app/pull/156) | Screens, store, client, global states |
| `app@E2` | `docs/rr-acceptance` (this branch, on F9) | — | This file and `v11.acceptance.counts.test.tsx` |

App test paths are relative to `MirrorCollectiveApp/src/features/reflection-room/__tests__/`
unless they start with `src/`. Backend paths are relative to `tests/` in the API repo.

### How to run

```bash
# Backend (one branch at a time; B7 contains B6, B4 contains B3)
cd mirror_collective_python_api && git switch <branch>
PYTHONPATH=. .venv/bin/python -m pytest -q -p no:warnings \
  tests/test_pattern_scorer.py tests/test_pattern_snapshot_contract.py tests/test_pattern_content.py \
  tests/test_pattern_observation_repo.py tests/test_reflection_routes.py   # plus the branch's files below

# App
cd mirror_collective_app/MirrorCollectiveApp
npx jest src/features/reflection-room src/context/__tests__/SessionContext.userData.test.tsx
```

---

## A. Required acceptance cases (§16)

### A1 Numeric fixture: §6 gives 0.75 current, 0.50 baseline, +0.25 delta, rising and high

| Check | Where | Test | Status |
| --- | --- | --- | --- |
| Scorer arithmetic | `api@main` | `test_pattern_scorer.py::test_handoff_section6_fixture_rising_high` | Auto |
| Snapshot JSON equals the handoff example | `api@main` | `test_pattern_snapshot_contract.py::test_section6_snapshot_matches_handoff_example` | Auto |
| Same result from stored observations | `api@B6` | `test_pattern_snapshot_service.py::test_section6_worked_example_from_storage` | Auto |
| Route serves the shared fixture | `api@B6` | `test_echo_snapshot_routes.py::test_route_reproduces_fixture[section6_rising_high]` | Auto |
| §6 source text gives the §6 observation | `api@B3` | `test_pattern_extractor.py::TestSuccess::test_section6_maps_onto_observation_record`; `test_pattern_extraction_validation.py::TestLocateSpan::test_section6_span_covers_125_code_points` | Auto |
| App parses and shows it | `app@F9` | `v11.parseSnapshot.test.ts` › "reads the handoff §6 example"; `ReflectionRoomEchoSignatureScreen.test.tsx` › "renders one card for the §6 snapshot with its line, and no practice CTA" | Auto |

### A2 First observation: one level-3 observation gives 0.65, medium and a null trend, with no invented baseline

| Check | Where | Test | Status |
| --- | --- | --- | --- |
| Scorer | `api@main` | `test_pattern_scorer.py::test_first_observation_is_medium_with_null_trend`, `::test_needs_two_days_in_both_windows_for_trend` | Auto |
| Snapshot is "Building history" | `api@main` | `test_pattern_snapshot_contract.py::test_first_observation_is_building_history`, `::test_rejects_null_trend_without_insufficient_history` | Auto |
| First-observed copy and labels | `api@main` | `test_pattern_content.py::test_first_observed_uses_neutral_line_and_family_label`, `::test_first_observed_labels_match_handoff_section7` | Auto |
| App | `app@F9` | `v11.parseSnapshot.test.ts` › "keeps Building history as a null trend"; `ReflectionRoomEchoSignatureScreen.test.tsx` › "shows Building history for a first observation"; `ReflectionRoomEchoMapScreen.test.tsx` › "colours each node and orbit by trend only; Building history is grey and dashed" | Auto |

### A3 Direction and agency: high intensity may be softening; high agency stays positive capacity; constrained agency gets the right pool

| Check | Where | Test | Status |
| --- | --- | --- | --- |
| High intensity with a softening trend | `api@main` | `test_pattern_scorer.py::test_high_intensity_can_still_be_softening` | Auto |
| Capable agency is never tagged `agency_low` | `api@B3` | `test_pattern_extraction_validation.py::TestTags::test_agency_low_dropped_from_capable_agency`, `::test_agency_zero_always_tagged_agency_low`; eval cases `agency_positive_step`, `agency_positive_choice` in `test_pattern_extraction_eval_set.py::test_recorded_output_meets_reviewed_expectation` | Auto |
| Agency softening uses the V1.1 copy correction | `api@main` | `test_pattern_content.py::test_agency_softening_uses_v1_1_correction` | Auto |
| `agency_low` keeps low agency active (latest observation only) | `api@main` | `test_pattern_scorer.py::test_agency_low_tag_keeps_low_agency_active`, `::test_agency_low_only_counts_on_latest_observation` | Auto |
| Constrained agency gets pool A2 | `api@B7` | `test_practice_v11_selector.py::test_agency_low_uses_a2_for_rising_and_steady`, `::test_agency_low_keeps_a2_elsewhere`, `::test_agency_low_ignored_for_other_families`; `test_practice_routes.py::TestRecommend::test_agency_low_recommends_from_a2` | Auto |

### A4 Input quality: quoted third-party text, negation, historical statements, low confidence and absent evidence create no unsupported current loops

| Check | Where | Test | Status |
| --- | --- | --- | --- |
| Deterministic reject rules (quoted speech, about others, past, hypothetical, confidence below 0.70, span not found) | `api@B3` | `test_pattern_extraction_validation.py::TestRejects::test_single_rule_violation` (parametrised), `::test_span_inside_quoted_speech` | Auto |
| Reviewed eval set: quoted ×3, negated ×2, historical ×2, hypothetical ×2, ambiguous ×2, negative ×5, context ×2 | `api@B3` | `test_pattern_extraction_eval_set.py::test_recorded_output_meets_reviewed_expectation[*]`, `::test_eval_set_covers_every_required_category`, `::test_eval_set_exercises_every_rejection_rule` | Auto (**reference responses, see G3**) |
| Absent evidence yields no observation, not a zero | `api@B3` | `test_pattern_extractor.py::TestSuccess::test_empty_list_is_a_complete_source_with_no_observations`, `TestFailures::test_timeout_is_an_error_not_a_zero` | Auto |
| Low confidence ignored by the snapshot | `api@B6` | `test_pattern_snapshot_service.py::test_low_confidence_observations_are_ignored`, `::test_old_low_confidence_evidence_does_not_make_stale` | Auto |
| Only user-authored turns are evidence | `api@B4` | `test_pattern_capture_processor.py::test_assistant_turns_are_never_evidence`; `test_mirrorgpt_chat_capture.py::test_attachment_turn_is_not_enqueued` | Auto |
| Quiz, screen reads, completions and votes never create evidence | `api@B6` / `api@B7` | `test_reflection_routes.py::TestQuizHappyPath::test_quiz_never_seeds_or_resets_patterns`; `test_echo_snapshot_routes.py::test_screen_read_creates_no_observation`; `test_practice_routes.py::TestComplete::test_completion_and_votes_never_change_scores` | Auto |
| Live model behaviour on real language | — | Run `scripts/eval_pattern_extractor.py --record` (`api@B3`) with gpt-4o-mini and review the diff | **Manual / G3** |

### A5 Counts and consistency: 0, 1, 2, 3 and 6 families render correctly; ties keep a stable order; no separate frontend scoring

| Check | Where | Test | Status |
| --- | --- | --- | --- |
| Ranking (intensity, then last_seen, then family) and the cap of six | `api@main` | `test_pattern_scorer.py::test_ranking_intensity_then_last_seen_then_family`, `::test_ranking_caps_at_six`; `test_pattern_snapshot_contract.py::test_loops_are_ranked_and_capped_at_six` | Auto |
| 0/1/2/3/6 families on Signature, Map and Moment together | `app@E2` | `v11.acceptance.counts.test.tsx` › "§16 counts" `%i families: …` (0, 1, 2, 3, 6) | Auto (new) |
| All three screens keep the backend order even when it is not intensity order | `app@E2` | `v11.acceptance.counts.test.tsx` › "Signature, Map and Moment show the same families and trends in the backend order" (a mutation that re-sorts by intensity fails it) | Auto (new) |
| Ties are not re-broken by the app | `app@E2` | `v11.acceptance.counts.test.tsx` › "ties keep the backend order on every screen", "is stable: …" | Auto (new) |
| Per-screen detail | `app@F9` | `v11.signatureView.test.ts` › "takes the first three loops in backend order and never pads"; `v11.mapView.test.ts` › "never pads: four loops give four orbits", "caps a longer list at six"; `v11.mapLayout.test.ts` › "is deterministic", "gives a family the same angle whichever other families are present"; `ReflectionRoomEchoMapScreen.test.tsx` › one/two/three/six orbit tests | Auto |
| No hardcoded labels in the app | `app@F9` | `actionLabel.guard.test.ts` (all) | Auto |
| Visual layout of 1, 3 and 6 families | device | See M-F6 | Manual |

### A6 Content and practices: all 18 pairs plus first-observed resolve; grief rising/steady avoid softening-assumption prompts; the selected family is respected

| Check | Where | Test | Status |
| --- | --- | --- | --- |
| Lines, labels and icons for 18 pairs plus first-observed | `api@main` | `test_pattern_content.py::test_all_18_pairs_resolve`, `::test_handoff_spot_checks`, `::test_icon_keys_match_handoff_section10` | Auto |
| Practice matrix: 18 pairs plus first-observed | `api@B7` | `test_practice_v11_selector.py::test_all_18_pairs_plus_first_observed_resolve`; `test_practice_routes.py::TestRecommend::test_first_observed_uses_building_history_column` | Auto |
| Grief rising/steady | `api@B7` | `test_practice_v11_selector.py::test_grief_rising_steady_avoid_softening_prompt` | Auto |
| Selected family respected | `api@B7` | `test_practice_v11_selector.py::test_selected_family_is_respected`; `test_practice_routes.py::TestRecommend::test_selected_family_is_respected` | Auto |
| App sends the selected family and rejects a mismatch | `app@F9` | `ReflectionRoomMirrorMomentScreen.test.tsx` › "requests the selected family with its trend and the shown snapshot_id"; `v11.recommendPractice.test.ts` › "rejects a recommendation for a different family as an error" | Auto |
| App label set equals backend content | `app@F9` | `actionLabel.guard.test.ts` › "reads the full §10 label set from the backend content"; `node scripts/sync-rr-fixtures.mjs --check` | Auto |
| §12 catalog text | `api@B7` | `test_practice_v11_selector.py::TestConfig::test_catalog_has_all_17_practices_from_section_12`, `::test_section_12_instruction_text_is_exact` | Auto |

### A7 Safety and retries: breath exclusions, cooldowns, duplicate taps, timeouts and late responses behave as §11–§14 specify

| Check | Where | Test | Status |
| --- | --- | --- | --- |
| Breath exclusions | `api@B7` | `test_practice_v11_selector.py::TestConfig::test_breath_tags_are_the_four_named_in_section_11`, `::test_no_breathwork_excludes_breath_practices`, `::test_no_breathwork_excludes_posture_reset`; `test_practice_routes.py::TestRecommend::test_no_breathwork_excludes_breath` | Auto |
| Cooldowns (family, boundary, transition 18h) | `api@B7` | `test_practice_v11_selector.py::TestConfig::test_cooldowns`, `::test_family_cooldown_blocks_with_next_eligible_at`, `::test_cooldown_expires_exactly_at_boundary`, `::test_other_family_completion_does_not_cool_down`, `::test_no_eligible_takes_precedence_over_cooldown`; `test_practice_routes.py::TestRecommend::test_cooldown_active_after_completion`, `::test_cooldown_ends_and_ranking_applies` | Auto |
| Cooldown and no-practice shown in the app | `app@F9` | `ReflectionRoomMirrorMomentScreen.test.tsx` › "shows cooldown with the next eligible local time and keeps the options", "shows the no-eligible-practice message"; `v11.recommendPractice.test.ts` › `formatNextEligible` | Auto |
| Server idempotency (recommend and complete) | `api@B7` | `test_practice_routes.py::TestRecommend::test_replay_returns_original_and_stores_once`, `TestComplete::test_duplicate_returns_original_once`, `::test_event_id_reuse_for_other_completion_conflicts` | Auto |
| Concurrent duplicate completions | `api@B7` | `test_practice_v11_consistency.py::test_complete_race_recovers_through_replay`, `::test_complete_race_with_no_row_is_retryable`, `::test_recommend_race_recovers_through_replay` | Auto |
| Duplicate taps (app) | `app@F9` | `v11.practiceCompletion.test.ts` › "a duplicate tap while the first request is in flight does not submit again"; `ReflectionRoomMirrorMomentScreen.test.tsx` › "a duplicate Done tap submits one completion and navigates once" | Auto |
| Timeouts | `app@F9` | `v11.practiceCompletion.test.ts` › "a timeout rejects, and the retry reuses the same completion_event_id and body"; `ReflectionRoomMirrorMomentScreen.test.tsx` › "a timed-out completion shows no success, and the retry reuses the completion_event_id"; `v11.client.test.ts` › "a request timeout is not reported as offline" | Auto |
| Late responses | `app@F9` | `v11.snapshotStore.test.ts` › "ignores a slower, earlier request that resolves last", "never replaces a snapshot with an older generated_at", "drops a response that was in flight when clear() ran"; `v11.practiceCompletion.test.ts` › "a late success after a timeout is kept, so the retry does not resubmit" | Auto |
| Stale snapshot on recommend | `api@B7` + `app@F9` | `test_practice_routes.py::TestRecommend::test_not_latest_snapshot_is_stale`; `ReflectionRoomMirrorMomentScreen.test.tsx` › "on stale_snapshot refreshes the snapshot, then retries on the new one with a new key" | Auto |
| Extractor retries and timeout | `api@B3` / `api@B4` | `test_pattern_extractor.py::TestFailures::*`; `test_pattern_capture_processor.py::test_extraction_failure_is_recorded_and_retried`; `test_pattern_capture_infra.py::test_queue_dead_letters_after_bounded_retries` | Auto |

### A8 Lifecycle and privacy: expiry changes the motif only; deletion removes derived evidence; stale data is identified; masking and reduced motion work

| Check | Where | Test | Status |
| --- | --- | --- | --- |
| Motif session is a rolling 24h window, reused inside it | `api@main` | `test_reflection_routes.py::TestMotifSessionV11::test_returns_motif_session_with_24h_window`, `::test_reuse_keeps_the_original_window` | Auto |
| Expired motif does not affect patterns | `api@B6` | `test_echo_snapshot_routes.py::test_no_motif_gate_expired_session_still_returns_snapshot`, `::test_quiz_does_not_change_snapshot_identity`; `test_pattern_snapshot_service.py::test_motif_session_and_analysis_status_do_not_change_identity` | Auto |
| Expired motif sends the app back to the quiz | `app@F9` | `v11.motifSession.test.ts` › "returns null once expired (back to the quiz)"; `v11.roomEntry.test.ts` › "shows entry when there is no session or it expired"; `ReflectionRoomEntryFlow.test.tsx` › "shows the entry screen when there is no valid session" | Auto |
| Message or conversation deletion removes evidence | `api@main` / `api@B4` / `api@B6` | `test_pattern_observation_repo.py::test_delete_removes_contribution_and_blocks_resurrection`; `test_pattern_capture_processor.py::test_deleted_message_removes_evidence_and_blocks_late_result`; `test_pattern_capture_erasure.py::test_conversation_deletion_erases_its_turns`; `test_pattern_snapshot_service.py::test_deleted_evidence_invalidates_current_snapshot` | Auto |
| Account deletion erases observations | `api@B4` | `test_pattern_capture_erasure.py::test_account_deletion_erases_pattern_evidence`; `test_pattern_capture_processor.py::test_erased_user_gets_no_new_evidence` | Auto |
| Account deletion erases **published snapshots** | — | none | **GAP G1** |
| App forgets the user on sign-out, deletion and forced logout | `app@F9` | `src/context/__tests__/SessionContext.userData.test.tsx` (all); `ReflectionRoomEchoSignatureScreen.test.tsx` › "after sign-out, the previous account's cards never show (§14)" | Auto |
| Stale data identified | `api@main` / `api@B6` | `test_pattern_scorer.py::test_stale_after_seven_days_without_evidence`; `test_pattern_snapshot_contract.py::test_all_stale`; `test_pattern_snapshot_service.py::test_all_evidence_older_than_window_is_stale_not_empty`, `::test_freshness_expiry_publishes_without_new_observation` | Auto |
| Stale shown in the app | `app@F9` | `v11.signatureView.test.ts` › "stale evidence → stale message with the last-updated (evidence) time"; stale tests in the Signature, Map and Moment screen tests | Auto |
| Masking (Private Mode) | `app@F9` | `v11.prefsHooks.test.tsx` › `usePrivateReveal`, `useRoomPrivacy (fails closed, §14)`; Private Mode tests in the Signature, Map and Moment screen tests | Auto (no in-app toggle yet, see PLAN §9) |
| Reduced motion | `app@F9` | `v11.prefsHooks.test.tsx` › "reduced motion is on when …" (×2); `ReflectionRoomEchoMapScreen.test.tsx` › "10s pulse" (4 tests) | Auto |
| Snapshot and logs carry no source text | `api@B6` / `api@B3` | `test_pattern_snapshot_service.py::test_snapshot_never_contains_source_text_or_ids`; `test_pattern_extractor.py::TestFailures::test_logs_ids_never_text`; `test_pattern_capture_enqueue.py::test_message_round_trip_carries_ids_only` | Auto |
| OS Reduce Motion and VoiceOver on a device | device | See M-A11y | Manual |

---

## B. Demonstration steps (§16 table, steps 1–7)

§16 requires one traceable example through the **running** app: "A mocked snapshot alone does not
satisfy the demonstration." Automated tests prove each step in isolation. The demo itself (E1)
is manual and needs a deployed stack (see [Section C](#c-what-needs-a-real-environment)).

| Step | §16 evidence | Automated stand-in | Manual step (E1) and expected result |
| --- | --- | --- | --- |
| 1 Source | User-authored text, source ID/version, timestamp, chat or reflection | `test_mirrorgpt_chat_capture.py::test_saved_text_turn_is_enqueued_by_id`; `test_pattern_capture_processor.py::test_saved_turn_becomes_an_observation_with_context` | Test account sends the team-authored Maya line in Mirror Chat. Record `conversation_id`, `message_id`, `created_at`. The message row is in the messages table. |
| 2 Extraction | Observation JSON, span, family, raw level, confidence, tags, extractor version; excluded families explained | `test_pattern_extractor.py::TestSuccess::test_section6_maps_onto_observation_record`, `::test_rejected_observations_are_reported_not_stored`; `test_pattern_extraction_validation.py::TestRejects::test_rejections_carry_no_text` | Consumer Lambda logs show accepted and rejected counts with reasons (IDs only). The observation row has `extractor_version=rr-1.1`, family `overwhelm`, raw level 3 and confidence ≥ 0.70. |
| 3 Persistence | Stored record and dedup key; a replay adds nothing | `test_pattern_observation_repo.py::test_replay_of_same_source_version_adds_nothing`; `test_pattern_extractor_integration.py::test_accepted_observation_is_stored_and_replay_adds_nothing`; `test_pattern_capture_processor.py::test_replay_reuses_the_accepted_result` | Redrive the same SQS message (or send the same body again). The row count for that `source_id#version` stays the same. |
| 4 History and calculation | Current/baseline observations, daily buckets, weighted calculation, band, trend; first-use behaviour | `test_pattern_scorer.py` (all); `test_pattern_snapshot_contract.py::test_developer_view_includes_scoring_context` | Needs a developer view of `scoring_context` (**GAP G2**). Until then, run the scorer locally on the exported rows and attach the output. A first message shows 0.65, medium, Building history. |
| 5 Snapshot | Authenticated `/echo/snapshot`: one version, correct timestamps, permitted families, configured text | `test_echo_snapshot_routes.py::test_requires_authentication`, `::test_repeat_reads_return_the_same_immutable_snapshot`, `::test_every_fixture_passes_the_app_parser`, `::test_other_users_evidence_is_not_served` | `curl` with the test user's token. `config_version=rr-1.1`, `observed_through` equals the message time, `reflection_line` and `action_label` match §10. A second read returns the same `snapshot_id`. |
| 6 Visible journey | Signature, Map and Moment show the same family, trend and order; selected-family recommendation incl. a 2nd/3rd option | `v11.acceptance.counts.test.tsx` (all); `ReflectionRoomMirrorMomentScreen.test.tsx` › "requests the selected family with its trend and the shown snapshot_id" | On the device: Signature card, Map orbit and Moment option show the same family and trend. After 2–3 more messages about other families, the order matches the snapshot on all three screens. Selecting the 2nd option gets a practice for that family. |
| 7 Completion | One accepted completion, optional feedback, cooldown, refreshed snapshot; Done alone does not reduce intensity | `test_practice_routes.py::TestComplete::test_records_completion`, `::test_completion_and_votes_never_change_scores`, `TestFeedback::test_does_not_extend_cooldown_or_add_completion`; `ReflectionRoomMirrorMomentScreen.test.tsx` › "Done completes once, refreshes the snapshot and opens the completion screen" | Tap Done (double-tap once) and mark Helpful. One completion row is written. "Practice saved. One small step taken." appears. Re-entering Mirror Moment and choosing the same family shows a cooldown. `intensity_score` in the refreshed snapshot is unchanged. |

---

## C. What needs a real environment

There is **no staging**. Merging backend `main` deploys **production**. The items below cannot be
run by CI or by an agent. A person has to run them against prod with test accounts, or after a
staging stack is set up.

| Item | Why it needs a real environment | Precondition |
| --- | --- | --- |
| **E1** §16 demo (Section B, steps 1–7) | It must run through the real chat → SQS → extractor → DynamoDB → snapshot → app path. A mock does not count (§16). | B3, B4, B6 and B7 merged and deployed. Capture mode on for testers: SSM `/mirror-collective/<stage>/reflection-room/capture-mode` = `testers` (it ships `off`, `test_pattern_capture_infra.py::test_capture_ships_off_on_every_stage`). Test account marked as a tester. App build that includes F5–F9 with `REFLECTION_ROOM_USE_MOCK=false`. |
| **B9** staging deploy, migration, developer view | No staging exists, so B9 as written ("§16 steps 1–5 on staging") cannot be done. | Product decision: either set up staging, or run E1 on prod with tester-only capture. The developer view (G2) must exist first. |
| Live extractor accuracy (G3) | Needs OpenAI with the prod key | `scripts/eval_pattern_extractor.py --record`, then a human reviews and signs off on the eval set |
| DLQ alarm, Lambda partial-batch failures, real SQS redrive | Infra behaviour | Deployed stack; see `test_pattern_capture_infra.py` for what is asserted statically |
| Device checks (M-*) | Simulator or phone | Section D |
| Release evidence (§16): build ID, extractor/config versions, record locations | Produced only by a real build and deploy | Attach to the E1 recording |

---

## D. Manual device checklist

Run on the iPhone 16 Pro simulator **and** one physical device. Use a build with
`REFLECTION_ROOM_USE_MOCK=false` against the deployed backend. For visual-only checks, the mock
scenarios through `rr_qa_entry.py` are enough.

| ID | Steps | Expected |
| --- | --- | --- |
| M-F5 | Open Echo Signature with 1, 3 and 6 families, first observation, no evidence, stale | 1/3/3 cards. No practice button. "- Building history" in grey. Empty state offers Open Mirror Chat. Stale shows the last-updated time. Matches `docs/visual-qa/` captures. |
| M-F6 | Echo Map with 1, 3 and 6 families | Stronger family closer to YOU. Colours: rising, steady, softening, grey for Building history. Text legend visible. No overlapping nodes. |
| M-F7 | Mirror Moment: no selection → select → Continue → Done → Helpful | Continue disabled until a choice is made. One completion. Completion copy matches. Back to Reflection Room / Home work. |
| M-Offline | Airplane mode after one load, then on cold start | Keeps the last patterns with "You're offline…". Cold start shows the offline error with TRY AGAIN. |
| M-Pending | Send a chat message, then open Signature at once | "Still processing" notice, then cards update within about 35 s (5/10/20 s polling). |
| M-Expiry | Change the device clock (or wait) 24h past the quiz | Entering the room opens the quiz. After the quiz, the same patterns show (only the motif changed). |
| M-Recal | Recalibrate inside 24h | Quiz opens. The new motif replaces the old one. Patterns unchanged. |
| M-Private | `PUT /me/preferences/flags {private_mode:true}`, sign in again | Signature, Map and Moment masked until Reveal. Re-masked after backgrounding. |
| M-A11y | iOS Reduce Motion on; VoiceOver through Signature → Map → Moment | No Map pulse. Every card, orbit and option is announced with family, trend and band. Practice overlay is modal for VoiceOver. |
| M-Delete | Delete the test account after E1 | Observation rows are gone. (Snapshot rows: see G1.) A new account does not see the old patterns. |
| M-Signout | Sign out and sign in as another user | No cards from the previous user flash on screen. |

---

## Gaps to close before ship

| # | Gap | Owner | Suggested fix |
| --- | --- | --- | --- |
| G1 | **Account deletion leaves published snapshots.** B4 wires `erase_user_evidence` (observations) into `auth_controller.delete_account`. B6 adds `PatternSnapshotRepo.delete_for_user`, but nothing calls it on account deletion. The current-pointer row has no TTL, so derived family, intensity and trend data outlives the account (§14 "deletion removes derived evidence"). B4 and B6 are separate branches, so this falls between them. | Backend (B4/B6 integration) | After both merge: call the snapshot repo's `delete_for_user` from the erasure path. Add `test_account_deletion_erases_published_snapshots`. |
| G2 | **No developer view of scoring.** The contract supports `scoring_context` (`test_developer_view_includes_scoring_context`), but no route exposes it. Demo step 4 needs it (B9 "restricted developer view"). | Backend (B9) | An admin-only flag on `GET /echo/snapshot`, or a local script that reads one user's observations and prints the scorer trace. |
| G3 | **Classifier accuracy is unproven.** All 31 eval-set responses are `reference-hand-authored`. The set's `review_status` is "draft … awaiting human reviewer sign-off". §16: "numerical fixture tests do not establish classifier accuracy". | Ajay (review) + Backend | Run `scripts/eval_pattern_extractor.py --record` against gpt-4o-mini, review the failures, sign off on the set, and commit the recordings. |
| G4 | **E1 and B9 cannot run without a deployed stack** (Section C). | Product / Release | Decide: prod with tester-only capture, or set up staging first. |
| G5 | **Pending fixture cannot be replayed through the route.** `test_echo_snapshot_routes.py` excludes `analysis_pending` because B6 has no pending marker; B4 adds it. | Backend (after B4 + B6 merge) | Add `analysis_pending` to `REPLAYABLE` once both are on main. |
| G6 | **No in-app Private Mode toggle** (PLAN §9). Masking is tested, but a user cannot turn it on. | Product / App | Out of scope for V1.1 tests. Use M-Private through the API. |

Release gating (PLAN §9): no TestFlight or store build may include F7/F8 until B7 is deployed.
Older app builds' **V1** Reflection Room screens will break against the rr-1.1 backend. This is
acceptable because Reflection Room has no real users yet.
