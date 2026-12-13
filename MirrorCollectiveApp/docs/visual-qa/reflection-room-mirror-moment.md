# Visual QA — Reflection Room Mirror Moment, practice overlay, completion (V1.1 F7 + F8)

**Slug:** `reflection-room-mirror-moment`
**Code:** `src/screens/reflectionRoom/ReflectionRoomMirrorMomentScreen.tsx`, `src/screens/reflectionRoom/ReflectionRoomPracticeCompleteScreen.tsx`, `src/features/reflection-room/components/{MomentActionButton,PracticeOverlay,MomentWave,MomentStateBlock}.tsx`; logic in `src/features/reflection-room/v11/{useMirrorMoment,recommendPractice,practiceCompletion}.ts`
**Device:** iPhone 16 Pro simulator (iOS 18.2) · 402×874pt · app on the rr-1.1 mock client (`six_families` fixture), opened directly on the screen with the QA entry helper

## Source (Dev-Master-File)

| State | Figma link | Reference | App capture | Compare |
| --- | --- | --- | --- | --- |
| unselected | https://www.figma.com/design/xn6MdQV0gGGeedaFtHWWCo/Dev-Master-File?node-id=7128-7808 | ![](reflection-room-mirror-moment/unselected-figma.png) | ![](reflection-room-mirror-moment/unselected-rn.png) | [compare](reflection-room-mirror-moment/unselected-compare.png) |
| selected (Soften Grief) | 7128:7808 (no selected frame) | ![](reflection-room-mirror-moment/selected-figma.png) | ![](reflection-room-mirror-moment/selected-rn.png) | [compare](reflection-room-mirror-moment/selected-compare.png) |
| cooldown (Ease Pressure, `cooldown_active`) | 7128:7808 (no cooldown frame) | ![](reflection-room-mirror-moment/cooldown-figma.png) | ![](reflection-room-mirror-moment/cooldown-rn.png) | [compare](reflection-room-mirror-moment/cooldown-compare.png) |
| overlay (grief practice, re-captured 2026-12-09) | https://www.figma.com/design/xn6MdQV0gGGeedaFtHWWCo/Dev-Master-File?node-id=7128-8861 (card only) | ![](reflection-room-mirror-moment/overlay-figma.png) | ![](reflection-room-mirror-moment/overlay-rn.png) | [compare](reflection-room-mirror-moment/overlay-compare.png) |
| completion | https://www.figma.com/design/xn6MdQV0gGGeedaFtHWWCo/Dev-Master-File?node-id=7128-8153 | ![](reflection-room-mirror-moment/completion-figma.png) | ![](reflection-room-mirror-moment/completion-rn.png) | [compare](reflection-room-mirror-moment/completion-compare.png) |
| loading | https://www.figma.com/design/xn6MdQV0gGGeedaFtHWWCo/Dev-Master-File?node-id=7128-9225 | ![](reflection-room-mirror-moment/loading-figma.png) | ![](reflection-room-mirror-moment/loading-rn.png) | [compare](reflection-room-mirror-moment/loading-compare.png) |
| error (first fetch failed) | https://www.figma.com/design/xn6MdQV0gGGeedaFtHWWCo/Dev-Master-File?node-id=7128-8894 | ![](reflection-room-mirror-moment/error-figma.png) | ![](reflection-room-mirror-moment/error-rn.png) | [compare](reflection-room-mirror-moment/error-compare.png) |
| SE largest accessibility text (AX5, iPhone SE 3rd gen) | no Figma frame | — | ![](reflection-room-mirror-moment/se-xxxl-rn.png) | — |

SE check: at the largest accessibility text size the MIRROR MOMENT title caps its scaling (`MAX_FONT_SIZE_MULTIPLIER`) and wraps by word; body text still scales fully.

Selected and cooldown have no Figma frame, so they are compared against the options frame 7128:7808. 7869:4467 is the same screen without CONTINUE (superseded: the handoff keeps CONTINUE, disabled until a choice). The overlay reference is the card alone (329×268) while the app capture is the full screen, so its 92% mismatch is not meaningful; the card was compared by eye. QA states were opened with `rr_qa_entry.py` (`select:` / `open:` / `fail:cooldown_active:` presets on `useMirrorMoment` and the mock client), all reverted after capture. Architect follow-up (F7): selected and overlay re-captured after the header was moved inside the screen-reader-hidden container (no visual change) and Close gained a dimmed disabled state while a completion saves (transient, no Figma frame; pinned by PracticeOverlay and Mirror Moment screen tests).

## Behavior

From handoff V1.1 §9–§14, §16 and `docs/reflection-room-v1_1/PLAN.md` §2. The handoff wins where Figma differs.

- **Data:** the shared rr-1.1 snapshot store (`useRRSnapshot({ refreshOnMount: true })`), state rules from `snapshotView(state, 3)`, so the options are the same top three families, in the same order, as Echo Signature. One or two families render one or two options (no placeholders). Each label is the snapshot's `action_label` (§10).
- **Select, then Continue:** options are radios; CONTINUE is disabled until one is chosen and while a request runs. Continue sends `recommendPractice({ snapshot_id, loop_family, trend_state, source_screen: 'mirror_moment' })` for the snapshot the user saw.
- **Idempotency (recommend):** one key per attempt (`RecommendAttemptKeys`): a retry of the same snapshot + family reuses it; another family, a new snapshot, Close or a finished practice starts a new attempt.
- **Unavailable reasons (§11, §14):** `cooldown_active` → "This practice is resting until {today/tomorrow/weekday} at {h:mm AM/PM}. You can choose another shift." in device local time; `no_eligible_practice` → "There's no practice for this pattern right now…"; `stale_snapshot` → refreshes the shared snapshot, keeps the selection if that family is still shown, "Your patterns just updated. Choose again, then tap Continue."; anything else → "We couldn't load that practice. Tap Continue to try again." The options stay visible in every case; choosing another option clears the message. A recommendation for a different family is rejected (never substitute a family).
- **Practice overlay (§9, §12):** an in-screen modal (Close and Android back return to Mirror Moment with the selection kept, no completion). Shows "YOUR PRACTICE", the practice title, an estimate ("About 90 seconds"), every step, optional "Was this helpful?" Yes / Not really (tap again to clear), DONE. No countdown or timed wait; Done is voluntary.
- **Completion (§13, §14):** one `completion_event_id` per practice run (`PracticeCompletion`), created when the practice opens. The request body is frozen on the first Done, so retries are identical. A second tap while saving joins the in-flight request; after acceptance taps send nothing. 15s timeout → "We couldn't save your practice. Tap Done to try again."; the retry reuses the same event id, and a late success after the timeout is kept so the retry sends nothing. Success is shown only after the server accepted it.
- **After acceptance:** the shared snapshot is refreshed (a failed refresh keeps the last snapshot and never resubmits; the app never changes a score), then Practice Complete opens: "Practice saved. One small step taken.", BACK TO REFLECTION ROOM → `ReflectionRoomCore`, BACK HOME → `TalkToMirror` (same as the header Home). The old "View Updated Echo Map" CTA and "You shifted it" copy are gone (§14: no improvement claims).
- **Empty / stale / no active / pending / errors:** same rules and copy as Signature and Map (no calm claims, Open Mirror Chat, pending re-polled, refresh failure keeps the options with "We couldn't refresh your Mirror Moment.").
- **Accessibility:** options announce label + selected; while the practice or info overlay is open the screen content is hidden from VoiceOver/TalkBack and the overlay is `accessibilityViewIsModal`.

## Spec (acceptance test)

| Element | Property | Figma | Token / component | App | Pass |
| --- | --- | --- | --- | --- | --- |
| Header | menu · logo · home | 7128:8134 | `LogoHeader showHomeButton` | matches | ✓ |
| Title row | back 24 · Heading M 28/32 glow | 7128:8137 | `fontSize['2xl']` · `lineHeight.xl` · `textShadow.glow` | matches | ✓ |
| Info + wave | info 24 right, wave 345×161, 2 gap | 7128:8140 | `RRInfoIcon` · `MomentWave` | matches; wave stroke is solid gold (Figma gradient), pre-existing art | ✓ accepted |
| Wave dot | 15, 1pt #c59d5f, gold glow 34 | 7128:8144 | `palette.gold.dark` · `gold.subtle` | matches; glow softer (iOS shadow) | ✓ accepted |
| Subhead | Body S 16/24 paragraph-2 | 7128:8145 | `fontSize.s` · `lineHeight.m` | matches | ✓ |
| Option | 240×52, r16, 0.5 Border/Subtle, translucent gradient, glow 16 @25%, Heading S 24/28 | 7128:8148 | `MomentActionButton` · `glassGradient.echoPrimary` | matches | ✓ |
| Option selected | — | none | 1pt `gold.DEFAULT` border, `gold.glow` 60% | distinct from unselected | designer list |
| Divider | 227, 0.5 white | 7128:8151 | `scale(227)` · hairline `gold.subtlest` | matches | ✓ |
| CONTINUE | Component 5, Heading S 24/28 | 7128:8152 | `Button primary L` | matches; 50% when disabled | ✓ |
| Outcome line | — | none | Body XS 14/18 paragraph-2 | shown under the options | designer list |
| Overlay frame | 329, Surface-Overlay + blur 60, 1pt #c59d5f, r16, 12 pad, 16 gap | 7128:8861 | `modalColors.card` · `gold.dark` · `radius.m` | matches; opaque fill stands in for the blur | ✓ accepted |
| Overlay card | gold gradient #f0d4a8→#e2ae5a, r13, 16 pad, 8 gap, glow 15 @30% | 7128:8862 | `gold.glow` → `gold.amber` | matches | ✓ |
| Overlay type | Heading S 24/28 navy ×2 · steps Body S Italic 16/24 navy | 7128:8863–8866 | `navy.DEFAULT` · `bodyItalic` + italic | matches | ✓ |
| Overlay icon | family icon at 10% | 7128:8867 | `loopIconXml` · 0.1 | matches | ✓ |
| DONE | Component 5 98×52 | 7128:8870 | `Button primary L` | matches | ✓ |
| Close / Helpful | — | none | gold ×, Body XS chips | shown | designer list |
| Completion title | arrow + Heading M one line | 7128:8483 | `adjustsFontSizeToFit` | matches | ✓ |
| Completion body | Body S 16/24 | 7128:8489 | handoff copy | handoff copy (Figma has old copy) | ✓ by design |
| Completion CTA | Component 9 full width, Heading S 24 | 7128:8490 | `Button primary L` stretch, label 20 | handoff label is longer than Figma's, so 20pt to fit one line | ✓ accepted |
| Back Home | — | none | `Button link L` | shown | designer list |
| Loading | header, tuning icons, "Please wait." | 7128:9225 | `MomentLoadingBlock` · `TuningIcons` | matches (title row kept) | ✓ |
| Error | RESULTS NOT AVAILABLE / body / TRY AGAIN | 7128:8894 | `MomentStateBlock` · `Button` | matches | ✓ |

**Accepted platform difference:** Figma frames use the Android status bar, so on iOS everything sits ~25–40pt lower. That explains most of the 3.5–9% compare mismatch.

## Live production data (signed-in owner account, 2026-12-08)

Captured against PROD after six real chat reflections produced observations in all six families (all `Building history`: first observations). The options are the snapshot's first-observed `action_label`s, so they are longer than Figma's sample text.

| State | Figma link | Reference | App capture | Compare |
| --- | --- | --- | --- | --- |
| unselected (Find Your Next Step / Find Your Voice / Ease Overwhelm) | https://www.figma.com/design/xn6MdQV0gGGeedaFtHWWCo/Dev-Master-File?node-id=7128-7808 | ![](reflection-room-mirror-moment/live-unselected-figma.png) | ![](reflection-room-mirror-moment/live-unselected-rn.png) | [compare](reflection-room-mirror-moment/live-unselected-compare.png) |
| selected (Find Your Next Step) | https://www.figma.com/design/xn6MdQV0gGGeedaFtHWWCo/Dev-Master-File?node-id=7128-7808 | ![](reflection-room-mirror-moment/live-selected-figma.png) | ![](reflection-room-mirror-moment/live-selected-rn.png) | [compare](reflection-room-mirror-moment/live-selected-compare.png) |
| cooldown after a completed practice | https://www.figma.com/design/xn6MdQV0gGGeedaFtHWWCo/Dev-Master-File?node-id=7128-7808 | ![](reflection-room-mirror-moment/live-cooldown-figma.png) | ![](reflection-room-mirror-moment/live-cooldown-rn.png) | [compare](reflection-room-mirror-moment/live-cooldown-compare.png) |
| practice overlay, Helpful = Yes (self_silencing) | https://www.figma.com/design/xn6MdQV0gGGeedaFtHWWCo/Dev-Master-File?node-id=7128-8861 | ![](reflection-room-mirror-moment/live-overlay-figma.png) | ![](reflection-room-mirror-moment/live-overlay-rn.png) | [compare](reflection-room-mirror-moment/live-overlay-compare.png) |
| completion (server accepted) | https://www.figma.com/design/xn6MdQV0gGGeedaFtHWWCo/Dev-Master-File?node-id=7128-8153 | ![](reflection-room-mirror-moment/live-completion-figma.png) | ![](reflection-room-mirror-moment/live-completion-rn.png) | [compare](reflection-room-mirror-moment/live-completion-compare.png) |

**Bug fixed (live data):** each option was a fixed 240pt with `adjustsFontSizeToFit`, so "FIND YOUR NEXT STEP" shrank on its own while "FIND YOUR VOICE" stayed at 24pt: one list showed different type sizes. The options now sit in a shrink-wrapped column (`rr-moment-options`: centred, `alignItems: stretch`, `maxWidth: 100%`) and each option has a 240pt minimum, so every option takes the width of the widest label and all labels share Heading S 24/28. With Figma's short labels the column is still 240 wide (no visual change); auto-fit remains only as a last resort for a label wider than the screen. Pinned by `MomentActionButton.test.tsx` and the Mirror Moment screen test.

The completion overlay/practice were driven end to end on PROD: recommend 200, `POST /api/practice/complete` 200, "Practice saved. One small step taken." Re-opening the same family then shows the cooldown line in local time.

## Info overlay — Mirror Moment (`moment-info1`, `moment-info2`, `moment-info3`)

Shared `InfoOverlay` card, verified on the iPhone 16 Pro simulator against PROD data (2026-12-08, Maestro). Accepted differences: card fill is the app's GlassCard navy, not Figma's grey blur; iOS status bar offset.

| Element | Figma | Node | Code | RN result | Status |
| --- | --- | --- | --- | --- | --- |
| Card | 329 wide, 24 pad, 16 radius, hairline, gold glow | 7128:8835 / 8843 / 8853 | `InfoOverlay` default | matches | ✓ |
| Star | on all three pages | 7128:8840 / 8848 / 8858 | `star` | matches | ✓ |
| Page 1 | header, star, body 16/24 | 7128:8839 / 8841 | `body` | Figma copy verbatim since A1 (2026-12-13), line separators kept as line breaks | ✓ |
| Page 2 ("WHEN SHOULD I / USE IT?", found in Dev-Master page 7128:1706) | tight bulleted list, hanging indent, no leads; back + forward 24 apart | 7128:8843 / 8849 / 8850 | `headerDisplay` · `list` + `listMarkers` + `compactList` | matches | ✓ |
| Page 3 | header, star, body | 7128:8857 / 8859 | `body` | Figma copy verbatim since A1 (2026-12-13) | ✓ |
| Clipping | — | — | — | no clipped text | ✓ |
| Scrim | dims the whole screen, like the landing overlay | — | `InfoOverlay` rendered after the `SafeAreaView`, as the last child of `BackgroundWrapper` | status bar and home-indicator strips now dimmed (`moment-info1/2/3` re-captured 2026-12-08, architect follow-up) | ✓ |
| Screen readers | only the card is reachable while open | — | header + content wrapper sets `accessibilityElementsHidden` / `importantForAccessibility="no-hide-descendants"` (TalkBack ignores `accessibilityViewIsModal`) | pinned by the screen's unit test | ✓ |

## Component reuse

| Figma instance | RN component | Code Connect | Notes |
| --- | --- | --- | --- |
| Component 5 (CONTINUE, DONE, TRY AGAIN) | `Button` primary L | `Button.figma.tsx` | |
| Component 9 (option) | `MomentActionButton` | — | Hand-built: `Button` has no radio role or selected state for screen readers (§14). One dynamic Moment button (§9). |
| Header | `LogoHeader showHomeButton` | — | |
| Practice card (7128:8861) | `PracticeOverlay` (rewritten for rr-1.1) | — | The one shared practice overlay (§9) |
| Wave + dot | `MomentWave` | — | Shared by Moment and Practice Complete (was duplicated) |
| Loop icons | `loopIconXml` | — | Same art as Signature/Map |
| Notice | `SignatureNoticeBanner` | — | `refreshFailedMessage` = Mirror Moment copy |
| Info pages | `InfoOverlay` | — | Copy updated (see below) |

## Token gaps

- **Overlay card radius 13** (Figma 13, no token; `radius.s` is 12). Literal in `PracticeOverlay.tsx`.
- **Section gap 34** (Figma 7128:8135/8478, no spacing token). Literal in both screens.
- **Selected option glow** (`gold.glow` @ 60%, radius 18): no Figma variable or frame.
- **Icon opacity 10%** (Figma group opacity); no opacity tokens.

## Designer list (Figma gaps)

- **Selected option** and **Continue disabled** states: no frames.
- **Cooldown, no eligible practice, stale snapshot, recommend failed** messages: no frames; the app shows one Body XS line under the options.
- **Practice overlay:** Close (×) and the optional **Helpful** control have no frame; the header changed from "TWO MINUTE PRACTICE" to "YOUR PRACTICE" (§12: durations are estimates) and the second line is the practice title, not the action label; an "About N seconds" estimate line was added.
- **Completion:** copy "Practice saved. One small step taken." and two CTAs (BACK TO REFLECTION ROOM, BACK HOME) instead of "GO TO REFLECTION ROOM" with the old copy.
- **Save failed** line in the overlay: no frame.

## Known gaps / reviewer notes (for the PR body)

- **Older app builds lose the V1 Mirror Moment / practice route** (`ReflectionRoomPracticeOverlay` screen removed; the overlay is now in-screen). Acceptable: Reflection Room has no real users yet.
- **Copy needing Product sign-off:** overlay header "YOUR PRACTICE", the four outcome messages, Helpful wording. Info pages 1 and 3 follow Figma since A1 (Product, 2026-12-13). Risk for sign-off: page 3 says a Mirror Moment "updates your Reflection Room", but patterns still change only from chat.
- **§14 Private Mode** is not applicable / deferred (no Private Mode in the app; PLAN §9). The V1 overlay's never-enabled Reveal gate was removed with it.
- **Backend dependency:** recommend/complete are exercised against the mock client; the real B7 endpoints must return `cooldown_active` with `next_eligible_at`, `no_eligible_practice`, `stale_snapshot` in the error envelope the client already parses.

## Pitfalls checked (references/pitfalls.md)

- **P1:** gradients are background-only `absoluteFill` layers in `MomentActionButton` and `PracticeOverlay`; borders/padding on the Pressable/View.
- **P2:** `Button`, `LogoHeader`, loop icons, notice banner and `InfoOverlay` reused; the hand-built option has a written reason above.
- **P5:** full 393×852 frames for options, completion, loading and error.
- **P6:** step text and the duration line set `fontStyle: 'italic'`.
- **P7:** every state relaunched and captured ~15s after launch; each `-rn.png` checked by eye.

## Figma parity pass (fix/rr-figma-parity, 2026-12-09)

**Device:** iPhone 16 Pro simulator (iOS 18.2), rr-1.1 mock client (`six_families`, `error`, a hanging snapshot for loading, `insufficient_evidence`), QA-TEMP route helper (all reverted). Re-captured: unselected, selected (Soften Grief), overlay (grief practice), completion, loading, error, empty, moment-info1. Not re-captured (prod-only or multi-step states, captured before this pass on the flat background): cooldown, live-*, moment-info2/3, se-xxxl.

| Finding | Figma | Fix | Verified |
| --- | --- | --- | --- |
| Background on Mirror Moment, its states and Practice Complete | 7128:7808, 7128:8894, 7128:9225, 7128:8153 (gradient + stars) | Figma outdated — owner decision: flat dark like Login: default `BackgroundWrapper` (#0c0f1a); starfield variant removed | unselected, selected, overlay, completion, empty, error, moment-info1 re-captured flat on the 16 Pro (2026-12-09); loading not re-captured (needs a hanging snapshot) — same wrapper |
| Content ~12pt low | 7128:8133 / 7128:8478 | `RR_HEADER_GAP` on `scroll` and `stateScroll` | title +22, options +19, divider +18 vs header +24 |
| Divider 15 below the last option vs 28 | 7128:8147 / 7128:8151 | `divider.marginTop: spacing.s` | last option → divider 54 vs Figma 53 |
| Thin 20pt info glyph | 7128:8142 | Shared `RRInfoIcon` (same art as Landing / Motif); `MOMENT_INFO_ICON_SVG` removed from use | unselected, empty |
| Loading spinner | 7128:9225 + 7128:9561 | `MomentLoadingBlock` uses the shared `TuningIcons` (reduced-motion aware) | loading |
| PRACTICE COMPLETE title collapsed to ~5pt after the top-pad change | 7128:8483 | `RR_HEADER_GAP` rounded; `minimumFontScale` 0.7 on the auto-fit title (pitfall P9) | completion (16 Pro and SE) |

Kept (accepted difference, recorded before): loading/error keep the Back · MIRROR MOMENT · info row so every state has Back; Figma has no title row there. Practice Complete body/CTA follow the handoff (§14 no improvement claims): Figma still shows "You noticed it. You shifted it." and "GO TO REFLECTION ROOM".
SE (3rd gen) default text: options, completion title (one line) and hub fit.


## iPhone SE pass (3rd gen, text size Large, 2026-12-09)

Background rows: **Figma outdated — owner decision: flat dark like Login.**

| State | Capture | Result |
| --- | --- | --- |
| options | ![](reflection-room-mirror-moment/se-unselected-rn.png) | 3 options fit; CONTINUE below the fold |
| options, scrolled | ![](reflection-room-mirror-moment/se-continue-rn.png) | CONTINUE (disabled) reachable |
| selected | ![](reflection-room-mirror-moment/se-selected-rn.png) | CONTINUE enabled, reachable |
| practice overlay | ![](reflection-room-mirror-moment/se-overlay-rn.png) | card, helpful row and DONE all on screen; no clipping |
| Practice Complete | ![](reflection-room-mirror-moment/se-completion-rn.png) | title one line, both buttons on screen |
| info 1 (A1) | ![](reflection-room-mirror-moment/se-moment-info1-rn.png) | Figma copy and line breaks fit the card, no clipping |
| info 3 (A1) | ![](reflection-room-mirror-moment/se-moment-info3-rn.png) | fits, back arrow visible |

## Checklist

- [x] Every state in scope has a Dev-Master link, `-figma.png` and `-rn.png` (states without a frame are compared to the nearest frame and listed above)
- [x] Every Spec row marked pass (or accepted platform/design difference / designer list noted)
- [x] Compare images reviewed by eye for each state
- [x] Existing components reused; Code Connect present for each (`Button`)
- [x] `npx eslint` clean on touched files
- [x] Behavior section confirmed with design/product (handoff V1.1 + PLAN.md §2 decisions; copy sign-off listed above)

## Figma copy pass (A1, feat/rr-figma-copy, 2026-12-13)

Product ruled that Figma takes precedence (a-3, a-4). `MIRROR_MOMENT.infoOverlay1` / `infoOverlay3` now carry the 7128:8835 / 7128:8853 copy verbatim. `moment-info1` / `moment-info3` were re-captured on the iPhone 16 Pro and `se-moment-info1` / `se-moment-info3` on the SE, using the mock client. The text and line breaks match the Figma renders line for line. The compare % is high only because the Figma reference is a card crop and the capture is the full screen. The other differences were already accepted: the GlassCard fill, and a 16pt paragraph gap. The practice overlay and Practice Complete copy is unchanged here and moves to Figma in A2.

