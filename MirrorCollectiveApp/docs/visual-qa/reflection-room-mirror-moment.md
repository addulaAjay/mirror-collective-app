# Visual QA — Reflection Room Mirror Moment, practice overlay, completion (V1.1 F7 + F8)

**Slug:** `reflection-room-mirror-moment`
**Code:** `src/screens/reflectionRoom/ReflectionRoomMirrorMomentScreen.tsx`, `src/screens/reflectionRoom/ReflectionRoomPracticeCompleteScreen.tsx`, `src/features/reflection-room/components/{MomentActionButton,PracticeOverlay,MomentWave,MomentStateBlock}.tsx`; logic in `src/features/reflection-room/v11/{useMirrorMoment,recommendPractice,practiceCompletion}.ts`
**Device:** iPhone 16 Pro simulator (iOS 18.2) · 402×874pt · app on the rr-1.1 mock client (`six_families` fixture), opened directly on the screen with the QA entry helper

## Source (Dev-Master-File)

| State | Figma link | Reference | App capture | Compare |
| --- | --- | --- | --- | --- |
| unselected (A2: no CONTINUE) | https://www.figma.com/design/xn6MdQV0gGGeedaFtHWWCo/Dev-Master-File?node-id=7869-4467 | ![](reflection-room-mirror-moment/unselected-figma.png) | ![](reflection-room-mirror-moment/unselected-rn.png) | [compare](reflection-room-mirror-moment/unselected-compare.png) |
| selected (Ease Pressure, A2) | https://www.figma.com/design/xn6MdQV0gGGeedaFtHWWCo/Dev-Master-File?node-id=7128-7808 (CONTINUE shown; no option drawn selected) | ![](reflection-room-mirror-moment/selected-figma.png) | ![](reflection-room-mirror-moment/selected-rn.png) | [compare](reflection-room-mirror-moment/selected-compare.png) |
| cooldown (Ease Pressure, `cooldown_active`) | 7128:7808 (no cooldown frame) | ![](reflection-room-mirror-moment/cooldown-figma.png) | ![](reflection-room-mirror-moment/cooldown-rn.png) | [compare](reflection-room-mirror-moment/cooldown-compare.png) |
| overlay, 4-6 breath (Ease Pressure, A2) | https://www.figma.com/design/xn6MdQV0gGGeedaFtHWWCo/Dev-Master-File?node-id=7128-8861 (card only) | ![](reflection-room-mirror-moment/overlay-figma.png) | ![](reflection-room-mirror-moment/overlay-rn.png) | [compare](reflection-room-mirror-moment/overlay-compare.png) |
| overlay, box breath (Ease Overwhelm, A2) | https://www.figma.com/design/xn6MdQV0gGGeedaFtHWWCo/Dev-Master-File?node-id=7128-8871 (card only) | ![](reflection-room-mirror-moment/overlay-box-figma.png) | ![](reflection-room-mirror-moment/overlay-box-rn.png) | [compare](reflection-room-mirror-moment/overlay-box-compare.png) |
| completion | https://www.figma.com/design/xn6MdQV0gGGeedaFtHWWCo/Dev-Master-File?node-id=7128-8153 | ![](reflection-room-mirror-moment/completion-figma.png) | ![](reflection-room-mirror-moment/completion-rn.png) | [compare](reflection-room-mirror-moment/completion-compare.png) |
| loading | https://www.figma.com/design/xn6MdQV0gGGeedaFtHWWCo/Dev-Master-File?node-id=7128-9225 | ![](reflection-room-mirror-moment/loading-figma.png) | ![](reflection-room-mirror-moment/loading-rn.png) | [compare](reflection-room-mirror-moment/loading-compare.png) |
| error (first fetch failed) | https://www.figma.com/design/xn6MdQV0gGGeedaFtHWWCo/Dev-Master-File?node-id=7128-8894 | ![](reflection-room-mirror-moment/error-figma.png) | ![](reflection-room-mirror-moment/error-rn.png) | [compare](reflection-room-mirror-moment/error-compare.png) |
| SE largest accessibility text (AX5, iPhone SE 3rd gen) | no Figma frame | — | ![](reflection-room-mirror-moment/se-xxxl-rn.png) | — |
| stale (`stale`, A3a, unframed) | no Figma frame (error layout of 7128:8894) | — | ![](reflection-room-mirror-moment/stale-rn.png) | — |
| SE loading (A3a) | https://www.figma.com/design/xn6MdQV0gGGeedaFtHWWCo/Dev-Master-File?node-id=7128-9225 | ![](reflection-room-mirror-moment/loading-figma.png) | ![](reflection-room-mirror-moment/se-loading-rn.png) | — (different device width) |
| SE error (A3a) | https://www.figma.com/design/xn6MdQV0gGGeedaFtHWWCo/Dev-Master-File?node-id=7128-8894 | ![](reflection-room-mirror-moment/error-figma.png) | ![](reflection-room-mirror-moment/se-error-rn.png) | — (different device width) |
| SE stale (A3a, unframed) | no Figma frame | — | ![](reflection-room-mirror-moment/se-stale-rn.png) | — |

SE check: at the largest accessibility text size the MIRROR MOMENT title caps its scaling (`MAX_FONT_SIZE_MULTIPLIER`) and wraps by word; body text still scales fully.

Selected and cooldown have no Figma frame, so they are compared against the options frame 7128:7808. 7869:4467 is the same screen without CONTINUE (superseded: the handoff keeps CONTINUE, disabled until a choice). The overlay reference is the card alone (329×268) while the app capture is the full screen, so its 92% mismatch is not meaningful; the card was compared by eye. QA states were opened with `rr_qa_entry.py` (`select:` / `open:` / `fail:cooldown_active:` presets on `useMirrorMoment` and the mock client), all reverted after capture. Architect follow-up (F7): selected and overlay re-captured after the header was moved inside the screen-reader-hidden container (no visual change) and Close gained a dimmed disabled state while a completion saves (transient, no Figma frame; pinned by PracticeOverlay and Mirror Moment screen tests).

## Behavior

From handoff V1.1 §9–§14, §16 and `docs/reflection-room-v1_1/PLAN.md` §2. The handoff wins where Figma differs.

- **Data:** the shared rr-1.1 snapshot store (`useRRSnapshot({ refreshOnMount: true })`), state rules from `snapshotView(state, 3)`, so the options are the same top three families, in the same order, as Echo Signature. One or two families render one or two options (no placeholders). Each label is the snapshot's `action_label` (§10).
- **Tap opens the practice (since A1 feedback, 2026-12-17):** each option is a button; tapping it sends `recommendPractice({ snapshot_id, loop_family, trend_state, source_screen: 'mirror_moment' })` for the snapshot the user saw and opens the practice. Options are dimmed while a request runs. DONE records the completion, closes the practice and stays on Mirror Moment. Practices repeat without limit (same or another option, any number of times). CONTINUE (with the divider above it, 7128:7808) is hidden until at least one practice was completed this visit (7869:4467), then opens Practice Complete with the latest completion. If it appears below the fold (iPhone SE) the screen scrolls just far enough to show it. Leaving a practice without DONE records nothing and does not show CONTINUE.
- **Idempotency (recommend):** one key per attempt (`RecommendAttemptKeys`): a retry (tapping the same option again after a failure) on the same snapshot reuses it; another family, a new snapshot, Close or a finished practice starts a new attempt.
- **Unavailable reasons (§11, §14):** `cooldown_active` → "This practice is resting until {today/tomorrow/weekday} at {h:mm AM/PM}. You can choose another shift." in device local time; `no_eligible_practice` → "There's no practice for this pattern right now…"; `stale_snapshot` → refreshes the shared snapshot, "Your patterns just updated. Choose again."; anything else → "We couldn't load that practice. Tap it to try again." The tapped option stays marked while its message shows; the options stay visible in every case; tapping an option clears the message. `cooldown_active` is still handled for older backends (B1 removes the cooldown). A recommendation for a different family is rejected (never substitute a family).
- **Practice overlay (Figma 7128:8861, since A2):** an in-screen modal. Shows "TWO MINUTE PRACTICE", the chosen option's action label in title case (underlined, as in 7128:8861 / 8871), every step verbatim (screen readers hear "--" as a comma), and DONE, the only visible control. No duration line, no ×, no helpful question. Leaving without completing is invisible: a tap on the scrim outside the card, the VoiceOver escape gesture, or Android back; each returns to Mirror Moment with nothing completed, and all are blocked while a completion saves. The overlay covers the header, so Home is not reachable while it is open. No countdown or timed wait; Done is voluntary.
- **Completion (§13, §14):** `helpful` is always null (no helpful question; the app no longer PATCHes feedback). One `completion_event_id` per practice run (`PracticeCompletion`), created when the practice opens. The request body is frozen on the first Done, so retries are identical. A second tap while saving joins the in-flight request; after acceptance taps send nothing. 15s timeout → "We couldn't save your practice. Tap Done to try again."; the retry reuses the same event id, and a late success after the timeout is kept so the retry sends nothing. Success is shown only after the server accepted it.
- **After acceptance:** the practice closes and the shared snapshot is refreshed (a failed refresh keeps the last snapshot and never resubmits; the app never changes a score). CONTINUE then opens Practice Complete (Figma 7128:8153, since A2): "Nice. You noticed it. You shifted it." / "The more you notice, the easier it gets to choose differently." and one GO TO REFLECTION ROOM → `ReflectionRoomCore`. Home stays in the header; the BACK HOME link is gone.
- **Empty / stale / no active / pending / errors:** same rules and copy as Signature and Map (no calm claims, Open Mirror Chat, pending re-polled, refresh failure keeps the options with "We couldn't refresh your Mirror Moment.").
- **Accessibility:** options are buttons (label, hint "Opens the practice", selected while their outcome shows); while the practice or info overlay is open the screen content is hidden from VoiceOver/TalkBack and the overlay is `accessibilityViewIsModal`.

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
| CONTINUE | Component 5, Heading S 24/28; absent before a completed practice | 7128:8152 / 7869:4467 | `Button primary L` | hidden until a practice was completed this visit, then enabled (2026-12-17) | ✓ |
| Outcome line | — | none | Body XS 14/18 paragraph-2 | shown under the options | designer list |
| Overlay frame | 329, Surface-Overlay + blur 60, 1pt #c59d5f, r16, 12 pad, 16 gap | 7128:8861 | `modalColors.card` · `gold.dark` · `radius.m` | matches; opaque fill stands in for the blur | ✓ accepted |
| Overlay card | gold gradient #f0d4a8→#e2ae5a, r13, 16 pad, 8 gap, glow 15 @30% | 7128:8862 | `gold.glow` → `gold.amber` | matches | ✓ |
| Overlay type | "TWO MINUTE PRACTICE" + action label, Heading S 24/28 navy (label underlined) · steps Body S Italic 16/24 navy | 7128:8863–8866, 8873–8876 | `navy.DEFAULT` · `bodyItalic` + italic | matches (A2); on SE the header auto-fits to one line (min 0.85) | ✓ |
| Overlay icon | family icon at 10% | 7128:8867 | `loopIconXml` · 0.1 | matches | ✓ |
| DONE | Component 5 98×52 | 7128:8870 | `Button primary L` | matches | ✓ |
| Close / Helpful | none | 7128:8861 | — | removed (A2); invisible cancels only | ✓ |
| Completion title | arrow + Heading M one line | 7128:8483 | `adjustsFontSizeToFit` | matches | ✓ |
| Completion body | Body S 16/24, two lines of copy | 7128:8489 | `MIRROR_MOMENT.completeBody` | Figma copy verbatim (A2) | ✓ |
| Completion CTA | Component 9 332 wide (hugs), Heading S 24 | 7128:8490 | `Button primary L`, centred, label 24 | matches (A2); one line on SE too | ✓ |
| Back Home | none | 7128:8153 | — | removed (A2); Home in the header | ✓ |
| Loading | header 180 below the header frame, tuning icons, "Please wait.", no title row | 7128:9225 · 7128:9529 (gap 180) | `MomentLoadingBlock` · `TuningIcons` · `RR_STATE_TOP_GAP` | A3a: rowless, heading where Figma puts it; header role + polite live region kept. The 70pt tuning icons stand in for Figma's 10pt export (as on Signature) | ✓ |
| Error | RESULTS NOT AVAILABLE / body / TRY AGAIN, 180 below the header, no title row | 7128:8894 · 7128:9198 (gap 180) | `MomentStateBlock` · `Button` · `RR_STATE_TOP_GAP` | A3a: rowless, matches; TRY AGAIN above the fold on the SE | ✓ |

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
- **Practice overlay title underline:** 7128:8861 and 8871 underline the action label; 7128:8880 does not. The app follows the main frame (underlined). Design: confirm.
- **Save failed** line in the overlay: no frame.

## Known gaps / reviewer notes (for the PR body)

- **Older app builds lose the V1 Mirror Moment / practice route** (`ReflectionRoomPracticeOverlay` screen removed; the overlay is now in-screen). Acceptable: Reflection Room has no real users yet.
- **Copy needing Product sign-off:** the four outcome messages. Risks of following Figma (A2): "TWO MINUTE PRACTICE" on 45–90s practices; "You shifted it" though patterns change only from chat; no visible way out of a practice except DONE; no helpful votes, so practice ranking stops personalising. Info pages 1 and 3 follow Figma since A1 (Product, 2026-12-13). Risk for sign-off: page 3 says a Mirror Moment "updates your Reflection Room", but patterns still change only from chat.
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

Superseded in A3a (2026-12-13): loading/error used to keep the Back · MIRROR MOMENT · info row; they now drop it as Figma does (see the A3a section). (Practice Complete followed the handoff copy until A2; it now follows Figma, see the A2 section.)
SE (3rd gen) default text: options, completion title (one line) and hub fit.


## iPhone SE pass (3rd gen, text size Large, 2026-12-09)

Background rows: **Figma outdated — owner decision: flat dark like Login.**

| State | Capture | Result |
| --- | --- | --- |
| options (A2 re-capture) | ![](reflection-room-mirror-moment/se-unselected-rn.png) | 3 options fit; no CONTINUE until a choice |
| options, scrolled (before A2) | ![](reflection-room-mirror-moment/se-continue-rn.png) | superseded: CONTINUE no longer shows disabled |
| selected (A2 re-capture) | ![](reflection-room-mirror-moment/se-selected-rn.png) | CONTINUE enabled and scrolled into view |
| practice overlay (A2 re-capture) | ![](reflection-room-mirror-moment/se-overlay-rn.png) | card and DONE on screen; header one line; no clipping |
| Practice Complete (A2 re-capture) | ![](reflection-room-mirror-moment/se-completion-rn.png) | title one line, GO TO REFLECTION ROOM one line at 24pt |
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

## Figma practice flow (A2, feat/rr-figma-practice-flow, 2026-12-13)

Product ruled that Figma takes precedence (FIGMA_VS_HANDOFF #9, #11, #12, #13, #14). Captured on the iPhone 16 Pro (iOS 18.2) and iPhone SE 3rd gen (default text) with the rr-1.1 mock client (`six_families`), opened with the QA-TEMP entry presets (`select:` / `open:`), all reverted before commit. New Figma renders: `unselected-figma` (now 7869:4467) and `overlay-box-figma` (7128:8871).

| State | Figma | 16 Pro | SE | Result |
| --- | --- | --- | --- | --- |
| nothing selected | 7869:4467 | ![](reflection-room-mirror-moment/unselected-rn.png) | ![](reflection-room-mirror-moment/se-unselected-rn.png) | no divider or CONTINUE; options as before. 6.5% mismatch = status bar offset + data-driven option order |
| selected | 7128:7808 | ![](reflection-room-mirror-moment/selected-rn.png) | ![](reflection-room-mirror-moment/se-selected-rn.png) | divider + CONTINUE enabled. On the 16 Pro it fits without scrolling; on the SE it would land below the fold, so the screen scrolls it into view (title row scrolls off, CONTINUE fully visible) |
| overlay, 4-6 breath | 7128:8861 | ![](reflection-room-mirror-moment/overlay-rn.png) | ![](reflection-room-mirror-moment/se-overlay-rn.png) | TWO MINUTE PRACTICE / Ease Pressure (underlined) / three steps / DONE; no ×, no helpful row, no duration. The SE first wrapped the header to two lines; fixed with a bounded one-line auto-fit (min scale 0.85) |
| overlay, box breath | 7128:8871 | ![](reflection-room-mirror-moment/overlay-box-rn.png) | ![](reflection-room-mirror-moment/se-overlay-box-rn.png) | Ease Overwhelm; "Inhale 4 -- Hold 4 / Exhale 4 -- Hold 4 / Repeat twice" verbatim |
| Practice Complete | 7128:8153 | ![](reflection-room-mirror-moment/completion-rn.png) | ![](reflection-room-mirror-moment/se-completion-rn.png) | Figma body; one GO TO REFLECTION ROOM at 24pt, one line on both devices; no BACK HOME |

The overlay compare % (~93%) is not meaningful: the reference is the 341×274 card crop and the capture is the full screen; the card was compared by eye. The invisible cancels (scrim tap, VoiceOver escape, Android back, all blocked while saving) are not visible in a capture; they are pinned by `PracticeOverlay.test.tsx` and `ReflectionRoomMirrorMomentScreen.test.tsx`. CONTINUE scroll-into-view is pinned by the screen test (scrolls on an SE-sized viewport, not on a 16 Pro-sized one).

## State layouts (A3a, feat/rr-figma-state-layouts, 2026-12-13)

Product ruled that Figma takes precedence (FIGMA_VS_HANDOFF #17). The Back · MIRROR MOMENT row and the info icon now appear with the options only.

- **Loading (7128:9225) and error (7128:8894):** no title row; the heading starts 180 below the header frame (`RR_STATE_TOP_GAP`, shared with Signature, Map and the Today's Motif error in `components/layout.ts`). `MomentLoadingBlock` keeps its header role and polite live region; `MomentStateBlock` keeps its header role.
- **Unframed states (deliberate exception):** no evidence, stale, no active, pending analysis and offline share these blocks, so they are rowless at 180 too. No active keeps the handoff line and OPEN MIRROR CHAT (no Figma frame).
- **Risk for sign-off:** Back and the info icon are not reachable on these states; Home (header) and swipe-back remain.

Captured with the mock client (temporary QA entry edits, reverted before commit). iPhone 16 Pro: `loading`, `error`, `stale`, `empty`. iPhone SE (3rd gen, text size Large): `se-loading`, `se-error`, `se-stale`. `npm run qa:compare -- reflection-room-mirror-moment`: loading 4.4%, error 4.1%. Checked by eye: headings, copy, 40pt gaps and the 180 drop match, offset about 25pt down by the iOS status bar (P5). On the SE, TRY AGAIN and OPEN MIRROR CHAT (with the "Last updated" line) are above the fold.


## Tap opens the practice (feat/rr-mirror-moment-tap-practice, 2026-12-17)

Product feedback: tapping a moment opens its practice; DONE stays on the page; CONTINUE goes on to Practice Complete; practices repeat without limit. Driven end to end with Maestro on the rr-1.1 mock client (`six_families`), opened with the QA-TEMP entry helper (mock client + initial route only, reverted before commit): tap EASE PRESSURE → practice → DONE → CONTINUE shown → tap EASE PRESSURE again → DONE → CONTINUE → Practice Complete.

| State | Figma | 16 Pro | SE | Result |
| --- | --- | --- | --- | --- |
| options (no practice done) | 7869:4467 | ![](reflection-room-mirror-moment/unselected-rn.png) | ![](reflection-room-mirror-moment/se-unselected-rn.png) | no divider or CONTINUE; 6.5% = status bar offset + data-driven order + flat background |
| practice opened by a tap | 7128:8861 | ![](reflection-room-mirror-moment/tap-overlay-rn.png) | ![](reflection-room-mirror-moment/se-tap-overlay-rn.png) | opens straight from the option; card compared by eye (reference is the card crop, 93% not meaningful) |
| after DONE | 7128:7808 | ![](reflection-room-mirror-moment/after-done-rn.png) ([compare](reflection-room-mirror-moment/after-done-compare.png)) | ![](reflection-room-mirror-moment/se-after-done-rn.png) | practice closed, still on Mirror Moment; divider + CONTINUE, no option drawn selected (as in 7128:7808); 7.3%. SE scrolls CONTINUE into view |
| CONTINUE after a repeated practice | 7128:8153 | ![](reflection-room-mirror-moment/continue-complete-rn.png) ([compare](reflection-room-mirror-moment/continue-complete-compare.png)) | — | Practice Complete opens with the latest completion; 7.0% |

The `selected` / `se-selected` captures above (CONTINUE right after choosing) are superseded: there is no select-then-Continue step any more. Repeat-without-limit, the latest completion id, the closed-without-DONE case and the retry key reuse are pinned by `ReflectionRoomMirrorMomentScreen.test.tsx`.
