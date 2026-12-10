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
| one-card (`section6_rising_high`) | no Figma frame yet (uses the three-cards spec) | — | ![](reflection-room-echo-signature/one-card-rn.png) | — |
| building-history (`first_observation`) | no Figma frame yet | — | ![](reflection-room-echo-signature/building-history-rn.png) | — |
| stale (`stale`) | no Figma frame yet (message layout of 7128:7137) | — | ![](reflection-room-echo-signature/stale-rn.png) | — |
| analysis-pending (`analysis_pending`) | no Figma frame yet | — | ![](reflection-room-echo-signature/analysis-pending-rn.png) | — |
| analysis-pending-empty (no loops, `analysis_status: pending`) | https://www.figma.com/design/xn6MdQV0gGGeedaFtHWWCo/Dev-Master-File?node-id=7128-7468 (loading layout; processing copy from handoff) | ![](reflection-room-echo-signature/loading-figma.png) | ![](reflection-room-echo-signature/analysis-pending-empty-rn.png) | — |
| analysis-error-empty (no loops, `analysis_status: error`) | https://www.figma.com/design/xn6MdQV0gGGeedaFtHWWCo/Dev-Master-File?node-id=7128-6806 (error layout; copy from handoff) | ![](reflection-room-echo-signature/error-figma.png) | ![](reflection-room-echo-signature/analysis-error-empty-rn.png) | — |
| SE bottom (`four_mixed`, iPhone SE 3rd gen, 375×667, text size Large, scrolled) | https://www.figma.com/design/xn6MdQV0gGGeedaFtHWWCo/Dev-Master-File?node-id=7128-6439 | ![](reflection-room-echo-signature/three-cards-figma.png) | ![](reflection-room-echo-signature/se-bottom-rn.png) | — (different device width) |
| SE largest accessibility text (AX5, iPhone SE) | no Figma frame | — | ![](reflection-room-echo-signature/se-xxxl-rn.png) | — |

SE checks (iPhone SE 3rd gen, signed out, mock client): with three cards the content is 699pt tall in a 579pt viewport, so OPEN ECHO MAP sits 120pt below the fold and is reached by scrolling (`se-bottom`); Maestro `scroll` / `scrollUntilVisible` reach it and tapping it opens the Echo Map. Raw coordinate `swipe` steps (50%,80% → 50%,25%, also with 1000/1500ms) did not move the ScrollView on the SE simulator, which is a Maestro gesture quirk, not an app bug: the label matches and the list scrolls by hand and with `scroll`. On the iPhone 16 Pro the button is on screen without scrolling. At the largest accessibility text size the title caps its scaling (`MAX_FONT_SIZE_MULTIPLIER`), so "ECHO SIGNATURE" wraps by word instead of breaking mid-word (`se-xxxl`).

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
| Content column | 345 wide, 40 below header, 24 between sections | 7128:6764/6766 | `scale(345)` · `spacing.xxxl` · `spacing.xl` | matches (iOS sits ~40pt lower) | ✓ |
| Card list | 8 inset, 12 gap | 7938:2849 | `spacing.xs` · `spacing.s` | matches | ✓ |
| Card | 329w, 120h, padding 16/12, gap 8, no radius | 7938:2850 | `minHeight verticalScale(120)` · `spacing.m/s/xs` | matches; grows for long lines instead of clipping | ✓ |
| Card fill | transparent-white gradient | 7938:2850 | `glassGradient.echoSecondary` as background layer (P1) | matches | ✓ |
| Card accent | 2pt left border: rising #c59d5f · steady #b18df3 · softening #55d2de | 7938:2850/2858/2867 | `borderWidth.thick` · `trendColor()` → `palette.gold.dark` · `palette.trend.lavender` · `palette.trend.aqua` | matches | ✓ |
| Building history accent | neutral grey (handoff §7) | no frame | `palette.navy.light` (Border/Subtle) | grey | designer list |
| Card heading | Heading S 24/28 regular, paragraph-1, "FAMILY - Trend" | 7938:2854 | `fontFamily.heading` · `fontSize.xl` · `fontSize['2xl']` line | matches (trend is upright, as in Figma; V1 used italic) | ✓ |
| Card icon | 40pt glyph, 16 gap to heading | 7938:2852 | shared loop SVGs at 64 in a 40 slot | glyph ~40pt | ✓ |
| Reflection line | Body S Italic 16/24, paragraph-2, full width | 7938:2857 | `bodyItalic` + `fontStyle: 'italic'` | matches; not truncated | ✓ |
| CTA | Component 5, Heading S, "OPEN ECHO MAP" | 7128:6805 | `Button primary L` | matches | ✓ |
| State block | header 28/32 glow · body 16/24 · CTA, 40 gap, 180 below header | 7128:7443 | `spacing.xxxl` (`stateScroll` gap) | 40 below the title row: the title row now sits above every state, so the 180pt drop is gone (it pushed the CTA off an SE screen) | ✓ by design |
| Error state | RESULTS NOT AVAILABLE / body / TRY AGAIN | 7128:6806 | `StateBlock` | matches | ✓ |
| Loading | header ~85 below header, indicator, "Your reflection is taking shape." | 7128:7468 | `LOADING_TOP_GAP` · `ActivityIndicator` | header aligned; spinner instead of the icon row | ✓ see gaps |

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
| Loop icons | `loopIconXml` (shared with the Map) | — | Same art as the Figma card icons. Reused so Signature and Map match, and so all six families have one. |

## Token gaps

- **Steady #b18df3 and softening #55d2de:** raw fills in Figma with no variable, so they were added as `palette.trend.lavender` and `palette.trend.aqua` (code-defined). Rising uses `gold.dark` (#c59e5f, 1 off Figma's #c59d5f). **Design ask:** add Trend/Steady and Trend/Softening variables to Dev-Master so these move into `design/figma-tokens/tokens.json` before the Map (F6, §9 Map encoding) reuses them.
- **Building history grey:** there is no frame or variable for it, so it uses Border/Subtle (`navy.light` #a3b3cc). The designer should confirm.
- **180 / 85 state offsets:** Figma positions these absolutely (7128:7441, 7128:7775). They are kept as named constants.
- **Inter optical size:** the app bundles Inter's 18pt optical cut, so some lines wrap one word later (app-wide).

## Designer list (no Dev-Master frame yet)

- **Building history** card. The long first-observed line makes the card about 140pt tall, and "OVERWHELM - Building history" wraps to two lines.
- No-evidence, stale and no-active states. They use the 7128:7137 layout with the handoff copy, and the headers ("NO PATTERNS YET", "NO RECENT REFLECTIONS", "NO LOOPS FOUND") are placeholders.
- The pending, analysis-error and refresh-failed notice, with its as-of line and Retry.
- Pending and failed analysis with no loops yet. They reuse the loading (7128:7468, plus a Retry link) and error (7128:6806) layouts with the handoff's processing copy.
- **Loading:** Figma's icon row renders at 10pt and its body copy is from the quiz tuning screen, so the app shows a spinner and only "Your reflection is taking shape."
- The Figma three-cards frame still implies a practice flow in its user-story note. The handoff removes it (§9).

## Pitfalls checked (references/pitfalls.md)

- **P1:** the card gradient is a background-only `absoluteFill` layer, and the CTAs use `Button`.
- **P2:** `Button`, `LogoHeader` and the loop icons are reused.
- **P5:** all references are full 393×852 device frames.
- **P6:** the reflection line and the as-of line set `fontStyle: 'italic'`.
- **P7:** every state was relaunched and captured 14s after launch. Each `-rn.png` was checked by eye.

## Checklist

- [x] Every state in scope has a Dev-Master link, `-figma.png` and `-rn.png` (states with no frame are listed above with captures)
- [x] Every Spec row marked pass (or accepted platform difference / designer list noted)
- [x] Compare images reviewed by eye for each state
- [x] Existing components reused; Code Connect present for each (`Button`)
- [x] `npx eslint` clean on touched files
- [x] Behavior section confirmed with design/product (handoff V1.1 + PLAN.md §2 decisions)
