# Visual QA — Reflection Room Echo Map (V1.1 F6)

**Slug:** `reflection-room-echo-map`
**Code:** `src/screens/reflectionRoom/ReflectionRoomEchoMapScreen.tsx`, `src/features/reflection-room/components/EchoMapField.tsx`, `src/features/reflection-room/components/EchoMapLegend.tsx`, `src/features/reflection-room/components/LoopOverlay.tsx`, layout in `src/features/reflection-room/v11/mapLayout.ts`
**Device:** iPhone 16 Pro simulator (iOS 18.2) · 402×874pt · app on the rr-1.1 mock client (fixture scenarios), opened directly on the screen with the QA entry helper

## Source (Dev-Master-File)

| State | Figma link | Reference | App capture | Compare |
| --- | --- | --- | --- | --- |
| six-families (`six_families`) | https://www.figma.com/design/xn6MdQV0gGGeedaFtHWWCo/Dev-Master-File?node-id=7128-2411 | ![](reflection-room-echo-map/six-families-figma.png) | ![](reflection-room-echo-map/six-families-rn.png) | [compare](reflection-room-echo-map/six-families-compare.png) |
| detail (Pressure, `six_families`) | https://www.figma.com/design/xn6MdQV0gGGeedaFtHWWCo/Dev-Master-File?node-id=7744-2750 (card only) | ![](reflection-room-echo-map/detail-figma.png) | ![](reflection-room-echo-map/detail-rn.png) | [compare](reflection-room-echo-map/detail-compare.png) |
| loading | https://www.figma.com/design/xn6MdQV0gGGeedaFtHWWCo/Dev-Master-File?node-id=7128-3134 | ![](reflection-room-echo-map/loading-figma.png) | ![](reflection-room-echo-map/loading-rn.png) | [compare](reflection-room-echo-map/loading-compare.png) |
| error (first fetch failed) | https://www.figma.com/design/xn6MdQV0gGGeedaFtHWWCo/Dev-Master-File?node-id=7128-2795 | ![](reflection-room-echo-map/error-figma.png) | ![](reflection-room-echo-map/error-rn.png) | [compare](reflection-room-echo-map/error-compare.png) |
| one-family (`section6_rising_high`) | no Figma frame (map spec of 7128:2411) | — | ![](reflection-room-echo-map/one-family-rn.png) | — |
| three-families (`four_mixed`, first 3) | no Figma frame (map spec of 7128:2411) | — | ![](reflection-room-echo-map/three-families-rn.png) | — |
| building-history (`first_observation`) | no Figma frame | — | ![](reflection-room-echo-map/building-history-rn.png) | — |
| detail-building-history (Agency, `six_families`) | 7744:2750 layout, handoff §7 copy | — | ![](reflection-room-echo-map/detail-building-history-rn.png) | — |
| empty (`insufficient_evidence`) | no Map frame; Signature message layout + handoff copy | — | ![](reflection-room-echo-map/empty-rn.png) | — |
| analysis-pending (`analysis_pending`) | no Figma frame | — | ![](reflection-room-echo-map/analysis-pending-rn.png) | — |
| SE error (iPhone SE 3rd gen, 375×667, text size Large) | https://www.figma.com/design/xn6MdQV0gGGeedaFtHWWCo/Dev-Master-File?node-id=7128-2795 | ![](reflection-room-echo-map/error-figma.png) | ![](reflection-room-echo-map/se-error-rn.png) | — (different device width) |
| SE detail overlay (Pressure, iPhone SE) | https://www.figma.com/design/xn6MdQV0gGGeedaFtHWWCo/Dev-Master-File?node-id=7744-2750 (card only) | ![](reflection-room-echo-map/detail-figma.png) | ![](reflection-room-echo-map/se-detail-rn.png) | — |
| SE largest accessibility text (AX5, iPhone SE) | no Figma frame | — | ![](reflection-room-echo-map/se-xxxl-rn.png) | — |

The three-families capture uses the `four_mixed` fixture cut to its first three loops (grief softening, overwhelm rising, pressure steady), so all three trend colours appear; the QA helper does the cut, the app has no 3-loop fixture. The error capture points the mock at an unknown scenario so `parseSnapshot` rejects it. The loading capture uses 120s of mock latency. The detail Figma reference is the overlay card alone (217×300) while the app capture is the full screen, so its compare mismatch percentage is not meaningful; the card was compared by eye.

SE checks (iPhone SE 3rd gen, signed out, mock client): the error state now has no extra 180pt drop above it, because the Back · title · info row already sits above every state, so TRY AGAIN / OPEN MIRROR CHAT stay well above the fold. The detail overlay is rendered outside the SafeAreaView, so its scrim also dims the status-bar and home-indicator insets and it is its own screen-reader element. At the largest accessibility text size the title and state headings cap their scaling (`MAX_FONT_SIZE_MULTIPLIER`), so "ECHO MAP" no longer breaks mid-word; body text still scales fully.


## Behavior

From handoff V1.1 §7, §9 ("Map encoding"), §10, §14 and `docs/reflection-room-v1_1/PLAN.md` §2. The handoff wins where Figma differs.

- **Data:** the shared rr-1.1 snapshot store (`useRRSnapshot({ refreshOnMount: true })`), so Map shows the same families, trends and order as Signature. State selection is `mapView` = the Signature rules (`snapshotView`) with up to six loops, never padded.
- **Distance = intensity:** `radius = outer − intensity_score × (outer − inner)`. `inner` clears YOU by 8pt; `outer` keeps the node inside the field. Faint guide rings mark the outer bound and the Low/Medium (0.40) and Medium/High (0.70) band edges.
- **Angle:** each family has a fixed home slot 60° apart, matching the Figma arrangement (overwhelm top, pressure upper right, agency lower right, transition bottom, grief lower left, self-silencing upper left), so a family stays in the same place whichever others are active. Collisions are resolved by pushing neighbouring angles apart, never by changing the radius; if an orbit cannot fit every node, families are spread evenly in home order. Pure and unit-tested (`v11.mapLayout.test.ts`).
- **Colour = trend only:** rising amber, steady lavender, softening aqua; Building history (null trend) neutral grey and **dashed** so it never reads as a fourth trend. Each family has an orbit ring in its colour and a node with a matching border and halo.
- **Text legend:** always shown, always all four states, plus "Closer to YOU = stronger right now" and "Colour shows the trend, not how strong it is".
- **Detail overlay:** tapping a node opens `LoopOverlay` with family, trend or Building history, the snapshot's `reflection_line` (the same line as the Signature card) and the intensity label. Tap anywhere to close.
- **Pulse:** one shared 10-second cycle (5s in, 5s out) on every node's halo. Off when iOS/Android Reduce Motion is on (`AccessibilityInfo`, live via `reduceMotionChanged`; motion stays off until the OS answers).
- **Accessibility:** each node announces "Family, Trend or Building history, intensity" and has the hint "Opens details"; the overlay announces the full line; the legend is one labelled element (§14). While the detail or info overlay is open, the header and screen content are hidden from VoiceOver/TalkBack and the detail scrim is `accessibilityViewIsModal`; Android back closes the detail overlay instead of leaving the screen. The open overlay follows the latest snapshot and closes if its family leaves the map.
- **Empty / stale / no active / pending / errors:** identical rules and copy to Signature (F5): no calm claims, pending keeps the snapshot with a notice and is re-polled, a failed refresh keeps the map with "We couldn't refresh your Echo Map." and Retry.
- **Continue:** VIEW MIRROR MOMENT opens `ReflectionRoomMirrorMoment`. Back goes back. The info icon opens the existing two-page info overlay.

## Spec (acceptance test)

| Element | Property | Figma | Token / component | App | Pass |
| --- | --- | --- | --- | --- | --- |
| Header | menu · logo · home | 7128:2411 | `LogoHeader showHomeButton` | matches | ✓ |
| Title row | back 24 · Heading M 28/32 glow · info 24 | 7128:2741 | `fontSize['2xl']` · `lineHeight.xl` · `textShadow.glow`; title-only `title` style with `flex: 1` + 8 side margin so large text wraps instead of pushing the info icon off-screen | matches | ✓ |
| Subhead | Body S 16/24, "See what's repeating, and ready to change." | 7128:2745 | `fontSize.s` · `lineHeight.m` | matches (copy updated to Figma) | ✓ |
| Content column | 345 wide, 40 below header, 24 between sections | 7128:2736/2738 | `scale(345)` · `spacing.xxxl` · `spacing.xl` | matches | ✓ |
| YOU | 80 disc, 1pt Brand-Subtle edge, radial glow, Heading S 24/28 | 7128:2755 | `palette.gold.subtle` · `gold.subtlest/warm/active` stops | matches | ✓ |
| Guide rings | 1pt Border/Subtle | 7128:2749–2751 | `palette.navy.medium` @ 30%, dotted `1 5` | at band edges instead of fixed 16pt steps; darker and dotted so they never read as the dashed grey Building-history orbit | ✓ by design |
| Family orbit | 2pt trend-coloured ring | 7128:2752–2754 | `borderWidth.thick` · `trendColor()` | one per family at its intensity radius | ✓ by design |
| Node | round, 0.5 border, Heading XS label, icon at 25% behind | 7128:2773 | `borderWidth.thin` · `fontSize.m` · `ICON_OPACITY` | 80pt (Figma 100) so radius can encode intensity; label 18 shrinks to fit | ✓ see gaps |
| Node position | fixed slots | 7128:2764–2790 | `layoutOrbits` | same angular order; radius from intensity | ✓ by design |
| Legend | — | none | `EchoMapLegend` | shown | designer list |
| Footer | Body S Italic 16/24 | 7128:2793 | `bodyItalic` + `fontStyle: 'italic'` | matches | ✓ |
| CTA | Component 6, "VIEW MIRROR MOMENT" | 7128:2794 | `Button primary L` | matches | ✓ |
| Detail card | 217w, Bg/Inverse-2, 0.25 Border/Inverse-2, r16, 16/12, gap 8 | 7744:2750 | `palette.navy.DEFAULT` · `borderWidth.hairline` · `radius.m` | matches | ✓ |
| Detail type | family Heading M 28/32 · trend + intensity Heading XS Italic 20/24 · hint Body XS Italic 14/20 | 7744:2750 | `headingItalic` + italic style | matches | ✓ |
| Detail line box | translucent-white gradient, 0.25 border, r8, 144 tall | 7744:2728 | `glassGradient.echoPrimary` (bg layer) · `radius.xs` · min 144 | matches | ✓ |
| Loading | title over icon-only field | 7128:3134 | `EchoMapSkeleton` | matches; ring spacing differs as above | ✓ |
| Error | RESULTS NOT AVAILABLE / body / TRY AGAIN, ~180 below header | 7128:2795 | `StateBlock` · `Button`, 40 below the title row (no extra drop) | the title row now sits above every state, so the block starts 40pt under it; the 180pt drop pushed the CTA off an SE screen | ✓ by design |

**Accepted platform difference:** Figma frames use the Android status bar, so on iOS everything sits about 25–40pt lower. That accounts for most of the 4–9% compare mismatch on the full-screen states.

**Accepted design difference (handoff wins):** Figma 7128:2411 places nodes in fixed slots 140–200pt from YOU, with trend-coloured rings at fixed radii, so its layout encodes neither intensity nor trend per family. The app keeps the field inside the 345pt column (radius must be the same in every direction), shrinks nodes to 80pt and moves each node to its intensity orbit.

## Live production data (signed-in owner account, 2026-12-08)

| State | Figma link | Reference | App capture | Compare |
| --- | --- | --- | --- | --- |
| populated, six families, all Building history / medium | https://www.figma.com/design/xn6MdQV0gGGeedaFtHWWCo/Dev-Master-File?node-id=7128-2411 | ![](reflection-room-echo-map/live-populated-figma.png) | ![](reflection-room-echo-map/live-populated-rn.png) | [compare](reflection-room-echo-map/live-populated-compare.png) |
| node detail overlay (Pressure) | https://www.figma.com/design/xn6MdQV0gGGeedaFtHWWCo/Dev-Master-File?node-id=7744-2789 | ![](reflection-room-echo-map/live-detail-figma.png) | ![](reflection-room-echo-map/live-detail-rn.png) | [compare](reflection-room-echo-map/live-detail-compare.png) |

Real snapshot: six families, all medium intensity and `Building history`, so all six sit on one dashed grey orbit (distance = intensity, colour = trend, per handoff §9). Figma's frame shows trended sample data on distinct rings. Tapping a node opens the detail card (family, Building history, first-observed line, MEDIUM INTENSITY, "click anywhere to continue"); tapping dismisses. No code change.

## Info overlay — Echo Map (`map-info1`, `map-info2`, `map-info3`)

Shared `InfoOverlay` card, verified on the iPhone 16 Pro simulator against PROD data (2026-12-08, Maestro). Accepted differences: card fill is the app's GlassCard navy, not Figma's grey blur; iOS status bar offset.

| Element | Figma | Node | Code | RN result | Status |
| --- | --- | --- | --- | --- | --- |
| Card | 329 wide pages 1-2, 345 wide page 3 | 7128:2361 / 2369 / 7961:2328 | default · `InfoPage.wide` | matches | ✓ |
| Header | line breaks "WHAT IS THE / ECHO MAP?", "HOW TO READ / YOUR ECHO MAP" | 7128:2365 / 2373 | `headerDisplay` | matches | ✓ |
| Star | page 3 only | 7961:2333 | `star` | matches | ✓ |
| Page 1 | body 16/24 + italic footer 24 below | 7128:2366 / 2367 | `body` · `footer` | layout matches; copy is the handoff-approved text (differs from Figma on purpose) | ✓ copy |
| Page 2 | Cormorant Italic 24 sub-line; bulleted list (24 marker column, hanging indent), SemiBold leads, blank line between items; italic footer; back + forward 24 apart | 7128:2374 / 2375 / 2376 / 7961:2343 | `subhead` · `list` + `listMarkers` · nav gap `spacing.xl` | matches; copy is the approved text ("Closer to YOU:" etc.) | ✓ copy |
| Page 3 | italic sub-line; tight bulleted list with SemiBold High/Medium/Low; footer 16 below the list | 7961:2334 / 2335 / 2336 | `listMarkers` · `compactList` · `footerTight` | matches | ✓ |
| Clipping | — | — | — | no clipped text on any page | ✓ |
| Scrim | dims the whole screen, like the landing overlay | — | `InfoOverlay` rendered after the `SafeAreaView`, as the last child of `BackgroundWrapper` | status bar and home-indicator strips now dimmed (`map-info1/2/3` re-captured 2026-12-08, architect follow-up) | ✓ |
| Screen readers | only the card is reachable while open | — | header + content wrapper sets `accessibilityElementsHidden` / `importantForAccessibility="no-hide-descendants"` (TalkBack ignores `accessibilityViewIsModal`) | pinned by the screen's unit test | ✓ |

## Component reuse

| Figma instance | RN component | Code Connect | Notes |
| --- | --- | --- | --- |
| Component 6 (glass text button) | `Button` primary L | `Button.figma.tsx` | Replaces the hand-built Pressable CTA |
| Header | `LogoHeader showHomeButton` | — | |
| Frame 592 (detail overlay) | `LoopOverlay` (rewritten for rr-1.1) | — | The one reusable Map detail overlay (§9) |
| Loop icons | `loopIconXml` (shared with Signature) | — | Same art on both screens |
| Notice | `SignatureNoticeBanner` | — | New `refreshFailedMessage` prop for the Map copy |
| Node / orbit field | `EchoMapField` | — | Hand-built: there is no library component, and positions are data-driven |

## Token gaps

- **Trend colours:** steady `palette.trend.lavender` and softening `palette.trend.aqua` are still code-defined (same gap as F5). Rising uses `gold.dark`.
- **Building history grey:** Border/Subtle `navy.light` #a3b3cc, dashed. No Figma frame or variable; the designer should confirm the grey and the dash.
- **Guide rings:** Inverse-Paragraph-1 `navy.medium` #60739f, dotted, 30%, instead of Figma's Border/Subtle, so grey keeps meaning Building history. No Figma variable for a guide-ring stroke; designer to confirm.
- **Opacities:** icon 25% (Figma group opacity), guide rings 30%, halo 4–22% pulse / 12% static, skeleton nodes 70%. Named constants in `EchoMapField.tsx`; no opacity tokens exist.
- **Node 80pt / label 18:** derived (Figma 100 / 20) so the intensity range fits a 345pt square.

## Designer list (Figma gaps)

- **Text legend:** no frame. The app shows four swatches (Rising, Steady, Softening, Building history) and two lines of text under the field.
- **Grey orbit for Building history:** no frame; the app uses a dashed grey orbit and node border.
- **Intensity-driven layout:** frames for 1, 3 and 6 families with nodes on intensity orbits; radius bounds and node size (handoff: "radius bounds and responsive spacing belong to Aneesha's component specification").
- **Two families with equal intensity** share an orbit radius, so their rings overlap and only the top one's colour shows there (each node border still carries its own colour). Design may prefer arcs or offset strokes.
- **Info overlay copy:** rewritten for V1.1 (distance = strength right now, colour = trend, grey = Building history, six families only, no improvement claims). Needs Product sign-off; the old Figma copy ("As it softens, it moves outward"; "Outer orbit: Easing… Integration happening") contradicted §9/§14.
- No-evidence, stale, no-active, pending and refresh-failed states use the Signature layouts and handoff copy.

## Known gaps / reviewer notes (for the F6 PR body)

- **Older app builds lose the V1 Echo Map.** Acceptable: Reflection Room has no real users yet.
- **§14 Private Mode** ("mask specifics until Reveal") is not applicable / deferred: the app has no Private Mode (PLAN §9).
- **Trend colours:** steady and softening have no Figma variable (code-defined `palette.trend.*`); see PLAN §9 "Trend colour variables".
- **Figma gaps:** the text legend, the grey dashed Building-history orbit, and 80pt nodes instead of Figma's 100pt (so intensity can drive radius inside 345pt) have no Figma frames.
- **Equal-intensity orbits:** families with the same intensity share one radius, so their trend rings overlap and the ring shows one colour; node borders and halos keep each family's colour. Design follow-up (PLAN §9).
- **Info overlay copy** is new and needs Product sign-off (PLAN §9).

## Pitfalls checked (references/pitfalls.md)

- **P1:** the detail line-box gradient is a background-only `absoluteFill` layer; CTAs use `Button`.
- **P2:** `Button`, `LogoHeader`, the loop icons and the notice banner are reused.
- **P5:** full 393×852 frames for the map, loading and error states.
- **P6:** footer, detail trend/intensity and hint set `fontStyle: 'italic'`.
- **P7:** every state was relaunched and captured ~18s after launch; each `-rn.png` checked by eye.

## Checklist

- [x] Every state in scope has a Dev-Master link, `-figma.png` and `-rn.png` (states with no frame are listed above with captures)
- [x] Every Spec row marked pass (or accepted platform/design difference / designer list noted)
- [x] Compare images reviewed by eye for each state
- [x] Existing components reused; Code Connect present for each (`Button`)
- [x] `npx eslint` clean on touched files
- [x] Behavior section confirmed with design/product (handoff V1.1 + PLAN.md §2 decisions)
