# Visual QA — Reflection Room Echo Signature (V1.1 F5)

**Slug:** `reflection-room-echo-signature`
**Code:** `src/screens/reflectionRoom/ReflectionRoomEchoSignatureScreen.tsx`, `src/features/reflection-room/components/EchoSignatureCard.tsx`, `src/features/reflection-room/components/SignatureNoticeBanner.tsx`
**Device:** iPhone 16 Pro simulator · 393×852pt · app on the rr-1.1 mock client (fixture scenarios), opened directly on the screen with the QA entry helper

## Source (Dev-Master-File)

| State | Figma link | Reference | App capture | Compare |
| --- | --- | --- | --- | --- |
| three-cards (`four_mixed`) | https://www.figma.com/design/xn6MdQV0gGGeedaFtHWWCo/Dev-Master-File?node-id=7128-6439 | ![](reflection-room-echo-signature/three-cards-figma.png) | ![](reflection-room-echo-signature/three-cards-rn.png) | [compare](reflection-room-echo-signature/three-cards-compare.png) |
| empty (`insufficient_evidence`) | https://www.figma.com/design/xn6MdQV0gGGeedaFtHWWCo/Dev-Master-File?node-id=7128-7137 (layout; copy from handoff) | ![](reflection-room-echo-signature/empty-figma.png) | ![](reflection-room-echo-signature/empty-rn.png) | [compare](reflection-room-echo-signature/empty-compare.png) |
| error (first fetch failed) | https://www.figma.com/design/xn6MdQV0gGGeedaFtHWWCo/Dev-Master-File?node-id=7128-6806 | ![](reflection-room-echo-signature/error-figma.png) | ![](reflection-room-echo-signature/error-rn.png) | [compare](reflection-room-echo-signature/error-compare.png) |
| loading | https://www.figma.com/design/xn6MdQV0gGGeedaFtHWWCo/Dev-Master-File?node-id=7128-7468 | ![](reflection-room-echo-signature/loading-figma.png) | ![](reflection-room-echo-signature/loading-rn.png) | [compare](reflection-room-echo-signature/loading-compare.png) |
| none-found (`no_active`, A3a) | https://www.figma.com/design/xn6MdQV0gGGeedaFtHWWCo/Dev-Master-File?node-id=7128-7137 | ![](reflection-room-echo-signature/none-found-figma.png) | ![](reflection-room-echo-signature/none-found-rn.png) | [compare](reflection-room-echo-signature/none-found-compare.png) |
| one-card (`section6_rising_high`) | no Figma frame yet (uses the three-cards spec) | — | ![](reflection-room-echo-signature/one-card-rn.png) | — |
| transition-card (`four_mixed`, Transition moved first by a QA-TEMP patch, 2026-12-09) | Transition glyph: https://www.figma.com/design/xn6MdQV0gGGeedaFtHWWCo/Dev-Master-File?node-id=7128-2792 (no Transition card frame) | — | ![](reflection-room-echo-signature/transition-card-rn.png) | — |
| building-history (`first_observation`) | no Figma frame yet | — | ![](reflection-room-echo-signature/building-history-rn.png) | — |
| agency-building-history (`agency_low`) | no Figma frame yet (no agency card in Figma) | — | ![](reflection-room-echo-signature/agency-building-history-rn.png) | — |
| stale (`stale`) | no Figma frame yet (message layout of 7128:7137) | — | ![](reflection-room-echo-signature/stale-rn.png) | — |
| analysis-pending (`analysis_pending`) | no Figma frame yet | — | ![](reflection-room-echo-signature/analysis-pending-rn.png) | — |
| analysis-pending-empty (no loops, `analysis_status: pending`) | https://www.figma.com/design/xn6MdQV0gGGeedaFtHWWCo/Dev-Master-File?node-id=7128-7468 (loading layout; processing copy from handoff) | ![](reflection-room-echo-signature/loading-figma.png) | ![](reflection-room-echo-signature/analysis-pending-empty-rn.png) | — |
| analysis-error-empty (no loops, `analysis_status: error`) | https://www.figma.com/design/xn6MdQV0gGGeedaFtHWWCo/Dev-Master-File?node-id=7128-6806 (error layout; copy from handoff) | ![](reflection-room-echo-signature/error-figma.png) | ![](reflection-room-echo-signature/analysis-error-empty-rn.png) | — |
| SE bottom (`four_mixed`, iPhone SE 3rd gen, 375×667, text size Large, scrolled) | https://www.figma.com/design/xn6MdQV0gGGeedaFtHWWCo/Dev-Master-File?node-id=7128-6439 | ![](reflection-room-echo-signature/three-cards-figma.png) | ![](reflection-room-echo-signature/se-bottom-rn.png) | — (different device width) |
| SE largest accessibility text (AX5, iPhone SE) | no Figma frame | — | ![](reflection-room-echo-signature/se-xxxl-rn.png) | — |
| SE none-found (A3a) | https://www.figma.com/design/xn6MdQV0gGGeedaFtHWWCo/Dev-Master-File?node-id=7128-7137 | ![](reflection-room-echo-signature/none-found-figma.png) | ![](reflection-room-echo-signature/se-none-found-rn.png) | — (different device width) |
| SE stale (A3a, unframed) | no Figma frame (message layout of 7128:7137) | — | ![](reflection-room-echo-signature/se-stale-rn.png) | — |

SE checks (iPhone SE 3rd gen, signed out, mock client): with three cards OPEN ECHO MAP sits below the fold and is reached by scrolling (`se-bottom`, re-captured 2026-12-09 on the current layout); Maestro `scroll` / `scrollUntilVisible` reach it and tapping it opens the Echo Map. Raw coordinate `swipe` steps (50%,80% → 50%,25%, also with 1000/1500ms) did not move the ScrollView on the SE simulator, which is a Maestro gesture quirk, not an app bug: the label matches and the list scrolls by hand and with `scroll`. On the iPhone 16 Pro the button is on screen without scrolling. At the largest accessibility text size the title caps its scaling (`MAX_FONT_SIZE_MULTIPLIER`), so "ECHO SIGNATURE" wraps by word instead of breaking mid-word (`se-xxxl`, re-captured 2026-12-09; OPEN ECHO MAP is still reached by scrolling at AX5).

The analysis-pending, analysis-pending-empty and analysis-error-empty captures were retaken after the architect-review fixes (Retry on the pending notice; no empty-result copy while analysis is pending or failed). The error capture forces a failed first fetch (the QA helper points the mock at an unknown scenario, so `parseSnapshot` rejects it). The loading capture uses 120s of mock latency.

## Behavior

From handoff V1.1 §7, §9, §14 and `docs/reflection-room-v1_1/PLAN.md` §2 (decisions confirmed by the product owner on 2026-12-06). The handoff wins where Figma differs.

- **Data:** the screen reads the shared rr-1.1 snapshot store (`useRRSnapshot({ refreshOnMount: true })`), so Signature, Map and Moment show the same snapshot. A held snapshot stays on screen while the refresh runs. State selection is the pure function `signatureView` (unit-tested for every fixture).
- **Cards:** the first three `snapshot.loops` in the backend's ranking order. The app does not re-sort, and it never pads 1 or 2 loops with placeholders. Each card shows the icon, family, trend label (or **Building history** when `trend_state` is null) and the snapshot's `reflection_line`. The action label belongs to Mirror Moment, so the card does not show it.
- **No practice CTA** (§9, July correction): the card is not a button. **OPEN ECHO MAP** continues to the Map.
- **No evidence** (`insufficient_evidence`): "Your map is taking shape. Share a reflection to begin noticing patterns." and OPEN MIRROR CHAT, which opens chat without sending anything.
- **Stale:** "Share a new reflection to refresh your map." and OPEN MIRROR CHAT. History is kept on the server, and the screen does not label lack of use as improvement.
- **Ready, no loops:** "No strong patterns to show from your recent reflections." and OPEN MIRROR CHAT. The old "All quiet for now." was a claim of calm, so it is removed (§14).
- **Analysis pending:** keeps the last snapshot and adds the note "We're still reading your latest reflection." with a spinner, "Showing patterns as of <time>" and **Retry**. While the snapshot is pending and the screen is focused, it is re-fetched after 5s, 10s and 20s, then polling stops (blur or unmount cancels it); Retry covers the time after that.
- **Analysis error / failed refresh:** keeps the last snapshot and adds a note, the time it reflects, and **Retry**.
- **As-of time:** every notice shows the evidence time, `observed_through`, falling back to `generated_at` when there is no evidence yet.
- **Pending or failed analysis with no loops:** never shows the empty-result copy (§7, §14). Pending uses the loading layout (7128:7468) with "We're still reading your latest reflection." and Retry. A failed analysis uses the error layout (7128:6806): RESULTS NOT AVAILABLE, "We couldn't read your latest reflection yet." and TRY AGAIN. Retry only re-reads `/echo/snapshot`; recovering from a failed extraction depends on the backend re-queuing it (PLAN.md §9).
- **Sign-out:** every session end (sign-out, account deletion, forced logout on 401, launch without a restored session) clears the shared snapshot and the stored motif session (`resetReflectionRoomV11`), and drops responses still in flight, so the next account never sees the previous account's patterns (§14 data handling).
- **First fetch failed:** RESULTS NOT AVAILABLE and TRY AGAIN.
- **Accessibility:** each card announces "Family, Trend or Building history, intensity. Reflection line." (§14).
- **Back** goes back. The header uses `LogoHeader showHomeButton`. The info icon opens the two-page info overlay (below).

## Spec (acceptance test)

| Element | Property | Figma | Token / component | App | Pass |
| --- | --- | --- | --- | --- | --- |
| Header (all) | menu · logo · home | 7128:1707 | `LogoHeader showHomeButton` | home shown | ✓ |
| Title row | back 24 · Heading M 28/32 glow · info 24, space-between | 7128:6768 | `fontSize['2xl']` · `lineHeight.xl` · `textShadow.glow`; title `flex: 1` + 8 side margin so large text wraps instead of pushing the info icon off-screen | matches | ✓ |
| Subhead | Body S 16/24, paragraph-2 | 7128:6772 | `fontSize.s` · `lineHeight.m` · `palette.gold.subtlest` | matches; wraps one word later (Inter optical size) | ✓ font gap |
| Content column | 345 wide, 40 below header, 24 between sections | 7128:6764/6766 | `scale(345)` · `RR_HEADER_GAP` (40 − LogoHeader's 12pt bottom pad, `components/layout.ts`) · `spacing.xl` | title row now 40 below the logo row (was 52); same constant on the Map | ✓ |
| Card list | 8 inset, 12 gap | 7938:2849 | `spacing.xs` · `spacing.s` | matches | ✓ |
| Card | 329w, 120h, padding 16/12, gap 8, no radius | 7938:2850 | `minHeight verticalScale(120)` · `spacing.m/s/xs` | matches; grows for long lines instead of clipping | ✓ |
| Card fill | transparent-white gradient | 7938:2850 | `glassGradient.echoSecondary` as background layer (P1) | matches | ✓ |
| Card accent | 2pt left border: rising #c59d5f · steady #b18df3 · softening #55d2de | 7938:2850/2858/2867 | `borderWidth.thick` · `trendColor()` → `palette.gold.dark` · `palette.trend.lavender` · `palette.trend.aqua` | matches | ✓ |
| Building history accent | neutral grey (handoff §7) | no frame | `palette.navy.light` (Border/Subtle) | grey | designer list |
| Card heading | Heading S 24/28 regular, paragraph-1, family and trend as two texts 8 apart, row centred | 7938:2854 | `headingRow` (row, wrap, centred, `columnGap: spacing.xs`) with two `Text`s · `fontFamily.heading` · `fontSize.xl` · `fontSize['2xl']` line · `maxFontSizeMultiplier` | 8pt gap; a long trend ("- Building history") drops whole onto a centred second line | ✓ |
| Card icon | 40pt-tall box as wide as the glyph (drop 26, flame 28, candle 13), 16 gap to heading | 7938:2852 / 2860 / 2869 | `signatureIconBox` + `signatureIconXml` (shared SVG with its viewBox cropped to the measured glyph bounds; Map/overlay keep the shared viewBoxes) · `SvgXml` at the box size, `xMidYMid meet` | glyph 40 tall, 16 gap, row centred; agency 40×17, self-silencing / transition 40×40 (no Figma card) | ✓ |
| Reflection line | Body S Italic 16/24, paragraph-2, full width | 7938:2857 | `bodyItalic` + `fontStyle: 'italic'` | matches; not truncated | ✓ |
| CTA | Component 5, Heading S, "OPEN ECHO MAP" | 7128:6805 | `Button primary L` | matches | ✓ |
| State block | header 28/32 glow · body 16/24 · CTA, 40 gap, 180 below header, no title row | 7128:7443 · 7128:7441 | `spacing.xxxl` (`stateScroll` gap) · `RR_STATE_TOP_GAP` | A3a: rowless, 180 below the header as in Figma; CTA still above the fold on the SE | ✓ |
| Error state | RESULTS NOT AVAILABLE / body / TRY AGAIN | 7128:6806 | `StateBlock` | matches | ✓ |
| Loading | header, four tuning icons 60 below it, "Your reflection is taking shape." 274 below the header top | 7128:7775 (gap 60) · 7128:7777 · 7128:7803 | `TuningIcons` (same component and reduced-motion handling as quiz Loading and Mirror Moment) · `loadingBlock` gap 60 · body `marginTop` 20 (60 + 70pt icons + 80) | icons and body where Figma puts them; Figma's icon row is a broken 10pt export, the app uses the 70pt icons the other loading screens use | ✓ |
| Loading second paragraph | Inter Regular 16/24, paragraph-2, 24 under the body | 7128:7806 · 7128:7804 (gap 24) | `ECHO_SIGNATURE.loadingDetail` (= `QUIZ_TUNING.body`) · `loadingMessage` gap `spacing.xl` · `loadingDetail` style | shown on loading only; the pending-analysis variant keeps one line (A1, 2026-12-13) | ✓ |
| Heading glow (title, state headers, CTA label) | DROP_SHADOW #f0d4a8 30% r10, fades out | 7128:6770 · 7128:6805 | `textShadow.glow` / Button `warmGlow` | **open:** iOS clips the text shadow to the text's own box, so a faint hard-edged box shows behind the glow. Padding the Text by the blur radius did not help (tried and reverted 2026-12-09: the box moved with the glyph run, not the Text frame). Needs a different glow technique app-wide (e.g. a blurred duplicate layer) | ✗ known, app-wide |

**Accepted platform difference:** Figma frames use the Android status bar, so on iOS everything sits about 25–40pt lower. That accounts for most of the 4–10% compare mismatch. The three-cards frame shows example families. The capture uses the `four_mixed` fixture, which has the same three trends in the backend's order (grief, overwhelm, pressure).

## Live production data (signed-in owner account, 2026-12-08)

| State | Figma link | Reference | App capture | Compare |
| --- | --- | --- | --- | --- |
| populated, three Building-history cards (after Private Mode Reveal) | https://www.figma.com/design/xn6MdQV0gGGeedaFtHWWCo/Dev-Master-File?node-id=7128-6439 | ![](reflection-room-echo-signature/live-populated-figma.png) | ![](reflection-room-echo-signature/live-populated-rn.png) | [compare](reflection-room-echo-signature/live-populated-compare.png) |

Real snapshot after six chat reflections: Transition, Self-silencing, Overwhelm, all `Building history`, so the accent is the neutral grey and the line is the first-observed copy (both by design; Figma shows trended sample data). Long "FAMILY - Building history" headings wrap to two lines; no clipping. No code change.

## Info overlay — Echo Signature (`signature-info1`, `signature-info2`)

Shared `InfoOverlay` card, verified on the iPhone 16 Pro simulator against PROD data (2026-12-08, Maestro). Accepted differences: card fill is the app's GlassCard navy, not Figma's grey blur; iOS status bar offset.

| Element | Figma | Node | Code | RN result | Status |
| --- | --- | --- | --- | --- | --- |
| Card | 329 wide, 24 pad, 16 radius, hairline, gold glow | 7128:10394 / 10402 | `InfoOverlay` default width | matches | ✓ |
| Header | Cormorant 28/32 glow, Figma line break ("WHAT IS THE / ECHO SIGNATURE?", "HOW TO READ / ECHO SIGNATURE") | 7128:10398 / 10406 | `InfoPage.headerDisplay` (a11y label keeps `header`) | matches | ✓ |
| Star | none on either page | — | `star` unset | none | ✓ |
| Page 1 body + footer | Inter 16/24 centred; Inter Italic 14/20 footer 24 below | 7128:10399 / 10400 | `body` · `footer` (`footerSpaced`) | matches; Figma's footer box is 256 wide so it wraps on 3 lines, the app's on 2 | ✓ minor |
| Page 2 list | inline "• " bullets, trend word coloured (amber / aqua / lavender), blank line between items, left-aligned | 7128:10408 | `list` items with `trend` + `bullet` | matches; colours from `trendColor` | ✓ |
| Arrows | page 1 forward only, page 2 back only | 7128:10401 / 10409 | `info-arrow-*.svg` | matches | ✓ |
| Clipping | — | — | — | no clipped text | ✓ |
| Scrim | dims the whole screen, like the landing overlay | — | `InfoOverlay` rendered after the `SafeAreaView`, as the last child of `BackgroundWrapper` | status bar and home-indicator strips now dimmed (`signature-info1/2` re-captured 2026-12-08, architect follow-up) | ✓ |
| Screen readers | only the card is reachable while open | — | header + content wrapper sets `accessibilityElementsHidden` / `importantForAccessibility="no-hide-descendants"` (TalkBack ignores `accessibilityViewIsModal`) | pinned by the screen's unit test | ✓ |

## Component reuse

| Figma instance | RN component | Code Connect | Notes |
| --- | --- | --- | --- |
| Component 5 (glass text button) | `Button` primary L | `Button.figma.tsx` | Replaces the hand-built `GlassCta` (LinearGradient with padding and border, P1) |
| Header 7128:1707 | `LogoHeader showHomeButton` | — | |
| Signature card 7938:2850 | `EchoSignatureCard` (rr-1.1) | — | The one recognition card (§9). Hand-built because there is no library component for it. Not pressable. |
| Loop icons | `signatureIconXml` / `signatureIconBox` (`loopIcons.ts`, shared art with the Map) | — | Same art as the Figma card icons, cropped to the glyph so each fills its Figma box. All six families have one. |
| Loading icons 7128:7777 | `TuningIcons` | — | Shared with quiz Loading and Mirror Moment loading. |

## Token gaps

- **Steady #b18df3 and softening #55d2de:** raw fills in Figma with no variable, so they were added as `palette.trend.lavender` and `palette.trend.aqua` (code-defined). Rising uses `gold.dark` (#c59e5f, 1 off Figma's #c59d5f). **Design ask:** add Trend/Steady and Trend/Softening variables to Dev-Master so these move into `design/figma-tokens/tokens.json` before the Map (F6, §9 Map encoding) reuses them.
- **Building history grey:** there is no frame or variable for it, so it uses Border/Subtle (`navy.light` #a3b3cc). The designer should confirm.
- **180 / 85 state offsets:** Figma positions these absolutely (7128:7441, 7128:7775). Since A3a they are shared constants in `components/layout.ts`: `RR_STATE_TOP_GAP` (180 − LogoHeader pad) and `RR_LOADING_TOP_GAP` (85 − pad), rounded (P9).
- **Inter optical size:** the app bundles Inter's 18pt optical cut, so some lines wrap one word later (app-wide).

## Designer list (no Dev-Master frame yet)

- **Building history** card. The long first-observed line makes the card about 140pt tall, and "OVERWHELM - Building history" wraps to two lines.
- No-evidence and stale states. They use the 7128:7137 layout (rowless since A3a) with the handoff copy, and the headers ("NO PATTERNS YET", "NO RECENT REFLECTIONS") are placeholders. No active is Figma's 7128:7137 since A3a.
- The pending, analysis-error and refresh-failed notice, with its as-of line and Retry.
- Pending and failed analysis with no loops yet. They reuse the loading (7128:7468, plus a Retry link) and error (7128:6806) layouts with the handoff's processing copy.
- **Loading:** Figma's icon row renders at 10pt (broken export). The app uses the 70pt tuning icons of the other loading screens. Since A1 (Figma takes precedence) it shows both of Figma's paragraphs. The second reuses `QUIZ_TUNING.body`, which has no forced break after "moment.", so it wraps a little differently from Figma.
- The Figma three-cards frame still implies a practice flow in its user-story note. The handoff removes it (§9).

## Pitfalls checked (references/pitfalls.md)

- **P1:** the card gradient is a background-only `absoluteFill` layer, and the CTAs use `Button`.
- **P2:** `Button`, `LogoHeader` and the loop icons are reused.
- **P5:** all references are full 393×852 device frames.
- **P6:** the reflection line and the as-of line set `fontStyle: 'italic'`.
- **P7:** every state was relaunched and captured 14s after launch. Each `-rn.png` was checked by eye.

## iPhone SE pass (3rd gen, text size Large, 2026-12-09)

Background: **Figma outdated — owner decision: flat dark like Login.**

All four rows were re-captured on 2026-12-09 after the Figma alignment (icon boxes, two-text heading, `RR_HEADER_GAP`).

| State | Capture | Result |
| --- | --- | --- |
| cards | ![](reflection-room-echo-signature/se-cards-rn.png) | icon boxes 40pt tall, 16pt to the heading; every "FAMILY - Trend" heading fits on one line (a longer trend would drop whole onto a centred second line, not split at the hyphen); title row 40pt under the logo row; no clipping |
| cards, scrolled | ![](reflection-room-echo-signature/se-cards-bottom-rn.png) | OPEN ECHO MAP reached with Maestro `scrollUntilVisible` (100% visible) |
| empty | ![](reflection-room-echo-signature/se-empty-rn.png) | NO PATTERNS YET + OPEN MIRROR CHAT above the fold |
| error | ![](reflection-room-echo-signature/se-error-rn.png) | RESULTS NOT AVAILABLE + TRY AGAIN above the fold |
| loading (A1) | ![](reflection-room-echo-signature/se-loading-rn.png) | second paragraph starts at the fold. Nothing actionable is below it |
| loading, scrolled (A1) | ![](reflection-room-echo-signature/se-loading-bottom-rn.png) | both paragraphs fully visible, no clipping |


## Transition glyph (2026-12-09)

The Transition icon is now Figma's spiral (Dev-Master 7128:2792, the Echo Map node glyph; exported as SVG via REST into `TRANSITION_ICON_SVG`), replacing the dashed-circle-and-arrow placeholder. There is no Transition card frame in Figma, so the card uses the square 48×48 glyph in a 40×40 box (`signatureIconBox`). Verified on the iPhone 16 Pro: ![](reflection-room-echo-signature/transition-card-rn.png)

## Checklist

- [x] Every state in scope has a Dev-Master link, `-figma.png` and `-rn.png` (states with no frame are listed above with captures)
- [x] Every Spec row marked pass (or accepted platform difference / designer list noted)
- [x] Compare images reviewed by eye for each state
- [x] Existing components reused; Code Connect present for each (`Button`)
- [x] `npx eslint` clean on touched files
- [x] Behavior section confirmed with design/product (handoff V1.1 + PLAN.md §2 decisions)

## Figma parity pass (2026-12-09, follow-up)

Verified on the iPhone 16 Pro against 7128:6439 / 7128:7468 (mock client, QA entry helper, reverted after):

- **Icons:** each icon is a 40pt-tall box as wide as its glyph, 16pt from the heading, row centred (`three-cards`, `one-card`, `building-history`, `agency-building-history`). Before, the candle drew ~57pt tall and sat ~50pt from its heading, and the agency arrow overflowed its slot. Unit-tested (`EchoSignatureCard.test.tsx`).
- **Heading:** family and trend are two texts 8pt apart; "OVERWHELM / - Building history" and "AGENCY / - Building history" wrap as whole centred lines. Heading capped with `MAX_FONT_SIZE_MULTIPLIER`.
- **Loading:** four tuning icons 60pt under the heading, body 80pt under them (`loading`). Unit-tested (no spinner, gap 60).
- **Header → title:** 40pt from the logo row (`RR_HEADER_GAP`), same as Mirror Moment and now the Map. `empty`, `error` and `analysis-pending` re-captured with the new offset.
- **Not fixed:** the glow box behind glowing headings and the Button label (see the Spec row).
- **Re-captured after the alignment (architect follow-up):** `stale`, `analysis-error-empty` and `analysis-pending-empty` on the iPhone 16 Pro; `se-cards`, `se-cards-bottom`, `se-bottom`, `se-empty`, `se-error` and `se-xxxl` (AX5) on the iPhone SE, text size Large unless noted, mock client, QA helpers reverted afterwards. On the SE every card heading now fits on one line ("OVERWHELM - Rising" no longer splits at the hyphen), the icons sit 16pt from their headings, and OPEN ECHO MAP is reached with `scrollUntilVisible` at Large and at AX5.

## Figma copy pass (A1, feat/rr-figma-copy, 2026-12-13)

Product ruled that Figma takes precedence (#19). The loading state now adds Figma's second paragraph, "You’ll enter your Reflection Room in a moment. This is where the Mirror begins to understand your patterns more clearly.", in Inter 16/24, 24 under "Your reflection is taking shape.". The pending-analysis variant still shows one line plus Retry.

`loading` was re-captured on the iPhone 16 Pro and `se-loading` / `se-loading-bottom` on the SE, using the mock client held in loading with a temporary delay that was reverted. In `loading-compare` the copy, fonts and 24pt gap match Figma. Two differences remain, both planned for A3a (#17): the title row and subhead above the state, and the 70pt icons where Figma has its 10pt export.

## State layouts (A3a, feat/rr-figma-state-layouts, 2026-12-13)

Product ruled that Figma takes precedence (FIGMA_VS_HANDOFF #15, #17). The Back · ECHO SIGNATURE · info row and the subhead now appear with the cards only.

- **Loading (7128:7468):** no title row; the heading starts 85 below the header frame (`RR_LOADING_TOP_GAP`), as in Figma. The block keeps its header role and polite live region. Pending analysis with no loops uses the same layout.
- **Error (7128:6806):** no title row; RESULTS NOT AVAILABLE starts 180 below the header (`RR_STATE_TOP_GAP`).
- **None found (7128:7137, `no_active`):** NO LOOPS FOUND / "All quiet for now." / GO HOME, which opens Home (`TalkToMirror`). The CTA is set per message in `MESSAGE_COPY`.
- **Unframed states (deliberate exception):** stale, no evidence, analysis error and offline share the message block, so they are rowless at 180 too.
- **Risk for sign-off:** Back and the info icon are not reachable on these states; Home (header) and swipe-back remain.

Captured with the mock client (temporary QA entry edits, reverted before commit). iPhone 16 Pro: `loading`, `error`, `none-found`, `stale`, `empty`. iPhone SE (3rd gen, text size Large): `se-loading`, `se-error`, `se-none-found`, `se-stale`, `se-empty`. `npm run qa:compare -- reflection-room-echo-signature`: error 3.8%, loading 7.4%, none-found 3.0%. Each compare was checked by eye: copy, fonts, 40pt gaps and the 180 / 85 drops match, offset about 25pt down by the iOS status bar (Figma frames use Android chrome, P5). Remaining known difference: the 70pt tuning icons on loading, where Figma has its 10pt export.

| State | Capture | Result |
| --- | --- | --- |
| SE loading | ![](reflection-room-echo-signature/se-loading-rn.png) | heading 85 under the header; both paragraphs on screen |
| SE error | ![](reflection-room-echo-signature/se-error-rn.png) | TRY AGAIN above the fold |
| SE none-found | ![](reflection-room-echo-signature/se-none-found-rn.png) | GO HOME above the fold |
| SE stale | ![](reflection-room-echo-signature/se-stale-rn.png) | OPEN MIRROR CHAT and the "Last updated" line above the fold |
| SE empty | ![](reflection-room-echo-signature/se-empty-rn.png) | OPEN MIRROR CHAT above the fold |

`analysis-pending-empty-rn.png` and `analysis-error-empty-rn.png` predate A3a and still show the removed title row; their layouts are the loading and error layouts above.
