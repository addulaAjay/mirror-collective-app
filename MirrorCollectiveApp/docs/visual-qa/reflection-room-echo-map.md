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
| three-families (`four_mixed`, all four loops since 2026-12-09) | no Figma frame (map spec of 7128:2411) | — | ![](reflection-room-echo-map/three-families-rn.png) | — |
| building-history (`first_observation`) | no Figma frame | — | ![](reflection-room-echo-map/building-history-rn.png) | — |
| detail-building-history (Agency, `six_families`) | 7744:2750 layout, handoff §7 copy | — | ![](reflection-room-echo-map/detail-building-history-rn.png) | — |
| empty (`insufficient_evidence`) | no Map frame; Signature message layout + handoff copy | — | ![](reflection-room-echo-map/empty-rn.png) | — |
| analysis-pending (`analysis_pending`) | no Figma frame | — | ![](reflection-room-echo-map/analysis-pending-rn.png) | — |
| equal-intensity (`six_families`, every loop forced to 0.5 / medium) | https://www.figma.com/design/xn6MdQV0gGGeedaFtHWWCo/Dev-Master-File?node-id=7128-2411 | ![](reflection-room-echo-map/six-families-figma.png) | ![](reflection-room-echo-map/equal-intensity-rn.png) | — |
| private-masked (`six_families`, Private Mode on) | no Figma frame (F9 mask, handoff §14) | — | ![](reflection-room-echo-map/private-masked-rn.png) | — |
| SE six-families, top (iPhone SE 3rd gen, 375×667, text size Large) | https://www.figma.com/design/xn6MdQV0gGGeedaFtHWWCo/Dev-Master-File?node-id=7128-2411 | ![](reflection-room-echo-map/six-families-figma.png) | ![](reflection-room-echo-map/se-six-families-rn.png) | — (different device width) |
| SE six-families, scrolled to the CTA | https://www.figma.com/design/xn6MdQV0gGGeedaFtHWWCo/Dev-Master-File?node-id=7128-2411 | ![](reflection-room-echo-map/six-families-figma.png) | ![](reflection-room-echo-map/se-six-families-cta-rn.png) | — |
| SE error (iPhone SE 3rd gen, 375×667, text size Large) | https://www.figma.com/design/xn6MdQV0gGGeedaFtHWWCo/Dev-Master-File?node-id=7128-2795 | ![](reflection-room-echo-map/error-figma.png) | ![](reflection-room-echo-map/se-error-rn.png) | — (different device width) |
| SE detail overlay (Pressure, iPhone SE) | https://www.figma.com/design/xn6MdQV0gGGeedaFtHWWCo/Dev-Master-File?node-id=7744-2750 (card only) | ![](reflection-room-echo-map/detail-figma.png) | ![](reflection-room-echo-map/se-detail-rn.png) | — |
| SE largest accessibility text (AX5, iPhone SE, `six_families`, scrolled to the field) | no Figma frame | — | ![](reflection-room-echo-map/se-xxxl-rn.png) | — |

The three-families capture uses the `four_mixed` fixture; since the 2026-12-09 re-capture it shows all four loops (grief softening, overwhelm rising, pressure steady, transition Building history), so all three trend colours and the grey dashed ring appear. The error capture points the mock at an unknown scenario so `parseSnapshot` rejects it. The loading capture uses 120s of mock latency. The detail Figma reference is the overlay card alone (217×300) while the app capture is the full screen, so its compare mismatch percentage is not meaningful; the card was compared by eye.

**Re-layout to the Figma structure (2026-12-09, architect follow-up).** The field now follows 7128:2747: YOU inside Figma's six thin rings, one ring per family between YOU and the nodes, 100pt nodes in Figma's slots outside the rings, each joined to its own ring by a short connector. Captured on the iPhone 16 Pro (six-families, one-family, three-families, building-history, loading, equal-intensity, private-masked) and the iPhone SE (top and CTA). The equal-intensity capture stands in for the live data shape (six families at one intensity): it now shows six circles plus YOU and one family ring, instead of one dashed segment. With Private Mode on, the field is replaced by the PRIVATE MODE mask and REVEAL; the legend, footer and CTA stay. On the SE (field 329 × 431pt, nodes 95pt) every label fits on one line per word with no shrink, and the CTA is reached by scrolling (the screen is a ScrollView; the SE CTA capture was first taken with a temporary initial scroll offset; since the 2026-12-09 re-capture it is scrolled with Maestro `scrollUntilVisible` on VIEW MIRROR MOMENT).

SE checks (iPhone SE 3rd gen, signed out, mock client): the error state now has no extra 180pt drop above it, because the Back · title · info row already sits above every state, so TRY AGAIN / OPEN MIRROR CHAT stay well above the fold. The detail overlay is rendered outside the SafeAreaView, so its scrim also dims the status-bar and home-indicator insets and it is its own screen-reader element. At the largest accessibility text size the title and state headings cap their scaling (`MAX_FONT_SIZE_MULTIPLIER`), so "ECHO MAP" no longer breaks mid-word; body text still scales fully.

**Large text on the map field (2026-12-09, after the re-layout).** The node labels and the centre YOU label sit inside fixed-size circles, so they now pass `maxFontSizeMultiplier={MAX_FONT_SIZE_MULTIPLIER}` (1.3) like the titles (the app-wide `Text.defaultProps` cap does nothing under React 19). Each node's screen-reader label still carries the full family name, trend and intensity. Re-captured `se-xxxl-rn.png` on the iPhone SE at accessibility-extra-extra-extra-large, scrolled to the field with a temporary initial scroll offset: Overwhelm, Pressure, Grief, Transition and Agency each fit on one line inside the 95pt nodes, Self-silencing breaks at its hyphen, and YOU fits in its circle. Before the cap, YOU was clipped to "YC" at this size. Text size was put back to Large afterwards.

**Compare sheets regenerated (2026-12-09).** `six-families-compare.png` and `loading-compare.png` were rebuilt from the re-layout captures (`npm run qa:compare -- reflection-room-echo-map`) and checked by eye. Both now show YOU inside the six thin rings with the nodes outside. Remaining differences are known and intentional: the app keeps the Back · title · info row and the subtitle above every state, so the field sits about 33pt lower than in 7128:2411, and in the loading state the field sits under the heading. The app's footer is the legend and key text (handoff §9), not Figma's "This is a mirror, not a label." line. The loading icons are in the app's family order, not Figma's.


## Behavior

From handoff V1.1 §7, §9 ("Map encoding"), §10, §14 and `docs/reflection-room-v1_1/PLAN.md` §2. The handoff wins where Figma differs.

- **Data:** the shared rr-1.1 snapshot store (`useRRSnapshot({ refreshOnMount: true })`), so Map shows the same families, trends and order as Signature. State selection is `mapView` = the Signature rules (`snapshotView`) with up to six loops, never padded.
- **Field:** Figma's 345 × 452 frame (7128:2747), scaled by the column width. YOU sits at Figma's (173, 202) inside six thin guide rings (r 56–136, 16pt steps), always drawn, so the map keeps the "six circles plus YOU" look whatever the data.
- **Distance = intensity:** each family has its own ring at `radius = outer − intensity_score × (outer − inner)` over Figma's coloured-ring band (inner 56, outer 88), so the strongest pattern's ring is closest to YOU.
- **Nodes:** 100pt, in Figma's fixed slot per family (overwhelm top, pressure upper right, agency lower right, transition bottom, grief lower left, self-silencing upper left), outside the ring band, joined to the family's own ring by a short radial connector. This is §9's "tangential label placement without changing intensity semantics": the node never moves with intensity, so nodes never collide and a family stays in the same place whichever others are active. Pure and unit-tested (`v11.mapLayout.test.ts`).
- **Colour = trend only:** rising amber, steady lavender, softening aqua; Building history (null trend) neutral grey and **dashed** (ring and connector) so it never reads as a fourth trend. Each family's ring, connector, node border and halo use its colour.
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
| Content column | 345 wide, 40 below header, 24 between sections | 7128:2736/2738 | `scale(345)` · `RR_HEADER_GAP` (40 − LogoHeader's 12pt pad) · `spacing.xl` | title row 40 below the logo row (was 52), same as Signature and Mirror Moment | ✓ |
| YOU | 80 disc, dark centre to gold edge, 1pt #f9f2dc edge, 8pt warm drop shadow, Heading S 24/28 | 7128:2755 | `rrYouGlow` stops · `rrYouHalo` (transparent inside YOU, 50% `gold.warm` at the edge fading over 8pt) | dark centre and glowing rim as in Figma (a first halo gradient filled the whole disc gold; fixed) | ✓ |
| Field | 345 × 452, YOU at (173, 202) | 7128:2747 | `mapGeometry(width)` | matches, scaled by `scale(345)` | ✓ |
| Guide rings | six 1pt rings r 56–136, faint in the render | 7128:2749–2754 | `palette.navy.light` @ 35%, 1pt, solid | six faint rings at Figma radii, always drawn | ✓ |
| Family ring | thin coloured ring (2pt INSIDE in 7128:2752–2754; ring component 7128:3128 is 1pt); reads as a thin line | 7128:2752–2754 · 7128:3127 | `RING_WIDTH` 1pt (`borderWidth.regular`) · `RING_OPACITY` 0.8 · `trendColor()`; Building history dashed `3 3` | one thin ring per family at its intensity radius (§9); was 2pt full-strength with a 4 4 dash | ✓ by design |
| Connector | 0.5pt gold line with a dot at each end | 7128:2758–2763 | `Line` `borderWidth.thin` + 1.5pt end dots, trend colour (dashed for Building history) | 0.5pt with end dots; still joins each node to its own ring (§9 tangential placement) | ✓ by design |
| Node | 100, round, 0.5 Border/Subtle edge, #1a2238 @ 5% with background blur, no glow, Heading XS 20/24, icon at 25% | 7128:2773 | `borderWidth.thin` · `trendNodeBorder()` (trend colour at 60%) · navy fill · halo 3pt rim pulsing 3–12% (static 8%) | soft edge in the trend colour, faint halo; was a full-strength border with a 5pt halo up to 22% | ✓ |
| Node icon | per-glyph boxes: drop 40×61, flame 40×57.1, candle 19.1×61.1, feather / transition 48×48, arrow 77×32, at 25% | 7128:2771 / 2775 / 2780 / 2789 / 2792 / 2766 | `mapIconBox` + `signatureIconXml` (cropped to the glyph), scaled with the node | Figma sizes (were ~36pt glyphs inside a 60pt padded box) | ✓ |
| Node label | Cormorant 20/24 (Self-silencing 18/17, two lines), fits the 100pt node | 7128:2770 etc. | `nodeLabelFont` (v11/mapNodeLabel): size computed from node size and system text scale, capped at `MAX_FONT_SIZE_MULTIPLIER` and at the width the widest line fits; `allowFontScaling={false}`; no `adjustsFontSizeToFit` | same size on every launch (see "Node label size" below) | ✓ |
| Node position | fixed slots | 7128:2764–2790 | `FAMILY_SLOT` | Figma's slots (overwhelm 1pt lower so a 100pt node fits the frame) | ✓ |
| Legend | — | none | `EchoMapLegend` | shown | designer list |
| Footer | Body S Italic 16/24 | 7128:2793 | `bodyItalic` + `fontStyle: 'italic'` | matches | ✓ |
| CTA | Component 6, "VIEW MIRROR MOMENT" | 7128:2794 | `Button primary L` | matches | ✓ |
| Detail card | 217w, Bg/Inverse-2, 0.25 Border/Inverse-2, r16, 16/12, gap 8 | 7744:2750 | `palette.navy.DEFAULT` · `borderWidth.hairline` · `radius.m` | matches | ✓ |
| Detail type | family Heading M 28/32 · trend + intensity Heading XS Italic 20/24 · hint Body XS Italic 14/20 | 7744:2750 | `headingItalic` + italic style | matches | ✓ |
| Detail line box | translucent-white gradient, 0.25 border, r8, 144 tall | 7744:2728 | `glassGradient.echoPrimary` (bg layer) · `radius.xs` · min 144 | matches | ✓ |
| Loading | title over icon-only field, six gold rings, connectors, icons at 50% | 7128:3134 | `EchoMapSkeleton` · `SKELETON_ICON_OPACITY` 0.5 · Figma icon boxes | layout matches; icon slots follow 7128:2411 so each family keeps a stable position (Figma 7128:3134 orders the icons differently) | ✓ by design, designer list |
| Error | RESULTS NOT AVAILABLE / body / TRY AGAIN, ~180 below header | 7128:2795 | `StateBlock` · `Button`, 40 below the title row (no extra drop) | the title row now sits above every state, so the block starts 40pt under it; the 180pt drop pushed the CTA off an SE screen | ✓ by design |

**Accepted platform difference:** Figma frames use the Android status bar, so on iOS everything sits about 25–40pt lower. That accounts for most of the 4–9% compare mismatch on the full-screen states.

**Figma vs handoff contradiction (handoff wins, raised in PLAN §9):** Figma 7128:2411 has fixed node slots with Border/Subtle node borders and three coloured rings at fixed radii (56/72/88) that belong to no family, so its rings and nodes do not carry each family's intensity or trend. Handoff §9 says distance from YOU = intensity and colour = trend. The app keeps Figma's structure (six rings, YOU, nodes in their slots) and adds the encoding: each family gets a ring at its intensity radius in its trend colour, joined to its node by a connector (§9 allows "tangential label placement"), and node borders and halos use the trend colour. Radius bounds need design sign-off (Aneesha owns them per §9).

## Superseded: live production data (signed-in owner account, 2026-12-08)

**Superseded, not current evidence.** These captures predate the 2026-12-09 re-layout. The current evidence for this data shape is the `equal-intensity` row above, re-captured on 2026-12-09 after the ring, node and label polish. Re-capture both through the normal signed-in flow on the iPhone 16 Pro before the PR leaves draft.

| State | Figma link | Reference | App capture | Compare |
| --- | --- | --- | --- | --- |
| populated, six families, all Building history / medium | https://www.figma.com/design/xn6MdQV0gGGeedaFtHWWCo/Dev-Master-File?node-id=7128-2411 | ![](reflection-room-echo-map/live-populated-figma.png) | ![](reflection-room-echo-map/live-populated-rn.png) | [compare](reflection-room-echo-map/live-populated-compare.png) |
| node detail overlay (Pressure) | https://www.figma.com/design/xn6MdQV0gGGeedaFtHWWCo/Dev-Master-File?node-id=7744-2789 | ![](reflection-room-echo-map/live-detail-figma.png) | ![](reflection-room-echo-map/live-detail-rn.png) | [compare](reflection-room-echo-map/live-detail-compare.png) |

Real snapshot: six families, all medium intensity and `Building history`. **These two captures predate the 2026-12-09 re-layout.** A prod re-capture was tried: the direct-route QA entry stayed on the loading state against prod, so the same data shape was captured from the mock instead (`equal-intensity` row above). After the re-layout, equal intensities give six guide rings plus YOU and one shared family ring, and each node still has its own connector. Re-capture `live-populated` through the normal signed-in flow before the PR. Tapping a node opens the detail card (family, Building history, first-observed line, MEDIUM INTENSITY, "click anywhere to continue"); tapping dismisses.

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
- **Guide rings:** Border/Subtle `navy.light` at 35% (Figma: 100% but rendered faint). Loading uses `gold.dark` at 35%. No opacity token; designer to confirm.
- **Opacities:** node icon 25%, skeleton icon 50% (Figma group opacities), guide rings 35%, family rings 80%, node border 60% of the trend colour, halo 3–12% pulse / 8% static. Named constants in `EchoMapField.tsx` / `trendColors.ts`; no opacity tokens exist.
- **Geometry:** Figma lengths (field 345 × 452, node 100, ring band 56–88, guides 56–136, slots) live in `FIGMA_MAP` / `FAMILY_SLOT` in `v11/mapLayout.ts` and scale with the column; there are no layout tokens for them.

## Designer list (Figma gaps)

- **Text legend:** no frame. The app shows four swatches (Rising, Steady, Softening, Building history) and two lines of text under the field.
- **Grey orbit for Building history:** no frame; the app uses a dashed grey orbit and node border.
- **Intensity-driven rings:** frames for 1, 3 and 6 families with each family's ring at its intensity radius and a connector to its node; confirm the 56–88 ring band (handoff: "radius bounds and responsive spacing belong to Aneesha's component specification").
- **Two families with equal intensity** share a ring radius, so their rings overlap and only the top one's colour shows there (each connector, node border and halo keeps its own colour). Design may prefer arcs or offset strokes.
- **Info overlay copy:** rewritten for V1.1 (distance = strength right now, colour = trend, grey = Building history, six families only, no improvement claims). Needs Product sign-off; the old Figma copy ("As it softens, it moves outward"; "Outer orbit: Easing… Integration happening") contradicted §9/§14.
- No-evidence, stale, no-active, pending and refresh-failed states use the Signature layouts and handoff copy.
- **Loading icon order:** Figma 7128:3134 puts the icons in different slots from 7128:2411 (feather upper-left, spiral top, flame upper-right, trend arrow lower-left, droplet bottom, candle lower-right). The app uses the 2411 slots so a family never moves between loading and loaded. Design: update 7128:3134 to match 2411, and confirm whether loading icons should be dimmed.

## Known gaps / reviewer notes (for the F6 PR body)

- **Older app builds lose the V1 Echo Map.** Acceptable: Reflection Room has no real users yet.
- **§14 Private Mode** ("mask specifics until Reveal"): the screen reads `private_mode` through `useRoomPrivacy` and shows `PrivateModeMask` (PRIVATE MODE, REVEAL) instead of the field until Reveal; the legend, footer and CTA stay. It **fails closed**: the map stays masked while the flags load or if reading them fails. While masked, the detail overlay is suppressed (`selected` is null), so no family specifics show. Reveal sends no beacon (no Echo Map surface). There is no in-app toggle yet (PLAN §9). Capture: `private-masked`.
- **Trend colours:** steady and softening have no Figma variable (code-defined `palette.trend.*`); see PLAN §9 "Trend colour variables".
- **Figma gaps:** the text legend, the grey dashed Building-history ring, per-family rings at intensity radii and trend-coloured connectors have no Figma frames.
- **Equal-intensity rings:** families with the same intensity share one radius, so their trend rings overlap and the ring shows one colour; connectors, node borders and halos keep each family's colour. Design follow-up (PLAN §9).
- **Info overlay copy** is new and needs Product sign-off (PLAN §9).

## Pitfalls checked (references/pitfalls.md)

- **P1:** the detail line-box gradient is a background-only `absoluteFill` layer; CTAs use `Button`.
- **P2:** `Button`, `LogoHeader`, the loop icons and the notice banner are reused.
- **P5:** full 393×852 frames for the map, loading and error states.
- **P6:** footer, detail trend/intensity and hint set `fontStyle: 'italic'`.
- **P7:** every state was relaunched and captured ~18s after launch; each `-rn.png` checked by eye.

## iPhone SE pass (3rd gen, text size Large, 2026-12-09)

Background: **Figma outdated — owner decision: flat dark like Login.**

All five rows were re-captured on 2026-12-09 on the current code (after the ring, node and label polish and the `RR_HEADER_GAP` title offset). The separate `se-populated` / `se-legend` files were duplicates of `se-six-families` / `se-six-families-cta` and were removed, so this table now points at the same files as the Source table.

| State | Capture | Result |
| --- | --- | --- |
| populated | ![](reflection-room-echo-map/se-six-families-rn.png) | same file as the "SE six-families, top" row above; nodes inside the screen, labels one line per word |
| populated, scrolled | ![](reflection-room-echo-map/se-six-families-cta-rn.png) | same file as the "scrolled to the CTA" row; legend and VIEW MIRROR MOMENT reached with `scrollUntilVisible` |
| detail | ![](reflection-room-echo-map/se-detail-rn.png) | Pressure card opened by a Maestro tap; card fits with margin |
| empty | ![](reflection-room-echo-map/se-empty-rn.png) | NO PATTERNS YET + OPEN MIRROR CHAT above the fold |
| error | ![](reflection-room-echo-map/se-error-rn.png) | RESULTS NOT AVAILABLE + TRY AGAIN above the fold |

## Checklist

- [x] Every state in scope has a Dev-Master link, `-figma.png` and `-rn.png` (states with no frame are listed above with captures)
- [x] Every Spec row marked pass (or accepted platform/design difference / designer list noted)
- [x] Compare images reviewed by eye for each state
- [x] Existing components reused; Code Connect present for each (`Button`)
- [x] `npx eslint` clean on touched files
- [x] Behavior section confirmed with design/product (handoff V1.1 + PLAN.md §2 decisions)

## Figma parity pass (2026-12-09, follow-up: rings, nodes, labels)

Owner compared the build with 7128:2411: heavy rings around YOU, strong node borders and glow, and an intermittently tiny "Overwhelm" label. Verified on the iPhone 16 Pro (`six-families`, `three-families` = `four_mixed`, `one-family`, `building-history`, `loading`, `detail`, plus `empty`, `analysis-pending`, `error` re-captured for the new title offset) and the iPhone SE (`se-six-families`, `se-xxxl` at AX5). `npm run qa:compare -- reflection-room-echo-map` regenerated; six-families 9.4%, loading 8.1% (status bar and legend/footer differences, as before).

- **Rings:** family rings 1pt at 80% (Building history dashed 3 3), guide rings 35%. Unit-tested.
- **Nodes:** trend colour kept but softened (`trendNodeBorder`, 60%); halo a 3pt rim pulsing 3–12%. Figma's icon sizes (cropped glyphs). Connectors 0.5pt with end dots. YOU: dark centre, glowing rim (the new halo gradient first filled the disc; caught on device and fixed).
- **Remaining by design:** rings and connectors keep the §9 encoding (intensity radius, trend colour, node joined to its own ring), so the field is busier than Figma's sample; families with equal intensity share one ring radius (FIGMA_VS_HANDOFF #2).

### Node label size (cold-launch "Overwhelm" shrink)

- **Root cause:** the label used `adjustsFontSizeToFit` + `minimumFontScale={0.75}`. On the new architecture iOS fits text in `RCTTextLayoutManager` with `paragraphAttributes.minimumFontSize` (default 4.0) and does not read `minimumFontScale`, so whenever the first layout box for the absolutely positioned node came out a fraction short, the fit search shrank "Overwhelm" (the widest label, 91pt in a 100pt node) towards 4pt. That is why it was intermittent.
- **Fix:** no fitting at runtime. `nodeLabelFont` (v11/mapNodeLabel.ts) computes the size from the node size and the system text scale: Figma 20/24 (Self-silencing 18/17), grown with large text up to `MAX_FONT_SIZE_MULTIPLIER` but never past the width at which the widest line (measured from the bundled Cormorant) fills 96% of the node. The label sets `allowFontScaling={false}` because the computed size already includes the scale. Unit-tested (`v11.mapNodeLabel.test.ts`, screen test asserts no `adjustsFontSizeToFit`).
- **Verified:** 10 cold launches on the iPhone 16 Pro and 10 on the iPhone SE (`six_families`): the bright-pixel count of the "Overwhelm" label crop was identical on every launch (1703 on the 16 Pro, 603 on the SE) and the label is full size in every capture. At AX5 on the SE every label fits its node (`se-xxxl`).
- **Same bug elsewhere (not changed here):** `ReflectionRoomPracticeCompleteScreen` uses `adjustsFontSizeToFit` with `minimumFontScale`, which iOS also ignores.

### Re-capture after the polish (2026-12-09, architect follow-up)

Captures that predated the ring, node and label polish were retaken on the current code (mock client, QA entry helpers reverted afterwards, text size Large, status bar pinned to 9:41):

- **iPhone 16 Pro:** `equal-intensity` (every `six_families` loop forced to 0.5 / medium: six guide rings, YOU, one shared family ring at the 0.5 radius, 1pt family rings, softened node borders, cropped icons, title 40pt under the logo row), `detail-building-history` (Agency card opened by a Maestro tap: Building history, first-observed line, MEDIUM INTENSITY), `private-masked` (PRIVATE MODE + REVEAL; legend, footer and CTA stay).
- **iPhone SE:** `se-six-families`, `se-six-families-cta` (VIEW MIRROR MOMENT reached with `scrollUntilVisible`), `se-detail`, `se-empty`, `se-error`. `se-xxxl` was already current (21:04, after the label fix).
- Checked by eye: no clipping, every label on one line per word, the CTA reachable on the SE.
