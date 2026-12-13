# Visual QA — Reflection Room Echo Map (V1.1 F6)

**Slug:** `reflection-room-echo-map`
**Code:** `src/screens/reflectionRoom/ReflectionRoomEchoMapScreen.tsx`, `src/features/reflection-room/components/EchoMapField.tsx`, `src/features/reflection-room/components/LoopOverlay.tsx`, layout in `src/features/reflection-room/v11/mapLayout.ts`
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
| equal-intensity (`six_families`, every loop forced to 0.5 / medium) | https://www.figma.com/design/xn6MdQV0gGGeedaFtHWWCo/Dev-Master-File?node-id=7128-2411 | ![](reflection-room-echo-map/six-families-figma.png) | ![](reflection-room-echo-map/equal-intensity-rn.png) | — **(stale: predates the 2026-12-09 six-circle change and still shows per-family rings and the legend. Re-capture with the forced-0.5 mock; all six attach to r 104.)** |
| private-masked (`six_families`, Private Mode on) | no Figma frame (F9 mask, handoff §14) | — | ![](reflection-room-echo-map/private-masked-rn.png) | — |
| SE six-families, top (iPhone SE 3rd gen, 375×667, text size Large) | https://www.figma.com/design/xn6MdQV0gGGeedaFtHWWCo/Dev-Master-File?node-id=7128-2411 | ![](reflection-room-echo-map/six-families-figma.png) | ![](reflection-room-echo-map/se-six-families-rn.png) | — (different device width) |
| SE six-families, scrolled to the CTA | https://www.figma.com/design/xn6MdQV0gGGeedaFtHWWCo/Dev-Master-File?node-id=7128-2411 | ![](reflection-room-echo-map/six-families-figma.png) | ![](reflection-room-echo-map/se-six-families-cta-rn.png) | — |
| SE error (iPhone SE 3rd gen, 375×667, text size Large) | https://www.figma.com/design/xn6MdQV0gGGeedaFtHWWCo/Dev-Master-File?node-id=7128-2795 | ![](reflection-room-echo-map/error-figma.png) | ![](reflection-room-echo-map/se-error-rn.png) | — (different device width) |
| SE detail overlay (Pressure, iPhone SE) | https://www.figma.com/design/xn6MdQV0gGGeedaFtHWWCo/Dev-Master-File?node-id=7744-2750 (card only) | ![](reflection-room-echo-map/detail-figma.png) | ![](reflection-room-echo-map/se-detail-rn.png) | — |
| SE largest accessibility text (AX5, iPhone SE, `six_families`, scrolled to the field) | no Figma frame | — | ![](reflection-room-echo-map/se-xxxl-rn.png) | — |
| SE loading (A3a) | https://www.figma.com/design/xn6MdQV0gGGeedaFtHWWCo/Dev-Master-File?node-id=7128-3134 | ![](reflection-room-echo-map/loading-figma.png) | ![](reflection-room-echo-map/se-loading-rn.png) | — (different device width) |

The three-families capture uses the `four_mixed` fixture; since the 2026-12-09 re-capture it shows all four loops (grief softening, overwhelm rising, pressure steady, transition Building history), so all three trend colours and the grey dashed ring appear. The error capture points the mock at an unknown scenario so `parseSnapshot` rejects it. The loading capture uses 120s of mock latency. The detail Figma reference is the overlay card alone (217×300) while the app capture is the full screen, so its compare mismatch percentage is not meaningful; the card was compared by eye.

**Re-layout to the Figma structure (2026-12-09, architect follow-up).** The field now follows 7128:2747: YOU inside Figma's six thin rings, one ring per family between YOU and the nodes, 100pt nodes in Figma's slots outside the rings, each joined to its own ring by a short connector. Captured on the iPhone 16 Pro (six-families, one-family, three-families, building-history, loading, equal-intensity, private-masked) and the iPhone SE (top and CTA). The equal-intensity capture stands in for the live data shape (six families at one intensity): it now shows six circles plus YOU and one family ring, instead of one dashed segment. With Private Mode on, the field is replaced by the PRIVATE MODE mask and REVEAL; the legend, footer and CTA stay. On the SE (field 329 × 431pt, nodes 95pt) every label fits on one line per word with no shrink, and the CTA is reached by scrolling (the screen is a ScrollView; the SE CTA capture was first taken with a temporary initial scroll offset; since the 2026-12-09 re-capture it is scrolled with Maestro `scrollUntilVisible` on VIEW MIRROR MOMENT).

SE checks (iPhone SE 3rd gen, signed out, mock client): the error state now has no extra 180pt drop above it, because the Back · title · info row already sits above every state, so TRY AGAIN / OPEN MIRROR CHAT stay well above the fold. The detail overlay is rendered outside the SafeAreaView, so its scrim also dims the status-bar and home-indicator insets and it is its own screen-reader element. At the largest accessibility text size the title and state headings cap their scaling (`MAX_FONT_SIZE_MULTIPLIER`), so "ECHO MAP" no longer breaks mid-word; body text still scales fully.

**Large text on the map field (2026-12-09, after the re-layout).** The node labels and the centre YOU label sit inside fixed-size circles, so they now pass `maxFontSizeMultiplier={MAX_FONT_SIZE_MULTIPLIER}` (1.3) like the titles (the app-wide `Text.defaultProps` cap does nothing under React 19). Each node's screen-reader label still carries the full family name, trend and intensity. Re-captured `se-xxxl-rn.png` on the iPhone SE at accessibility-extra-extra-extra-large, scrolled to the field with a temporary initial scroll offset: Overwhelm, Pressure, Grief, Transition and Agency each fit on one line inside the 95pt nodes, Self-silencing breaks at its hyphen, and YOU fits in its circle. Before the cap, YOU was clipped to "YC" at this size. Text size was put back to Large afterwards.

**Compare sheets regenerated (2026-12-09).** `six-families-compare.png` and `loading-compare.png` were rebuilt from the re-layout captures (`npm run qa:compare -- reflection-room-echo-map`) and checked by eye. Both now show YOU inside the six thin rings with the nodes outside. Remaining differences are known and intentional: the app keeps the Back · title · info row and the subtitle above every state, so the field sits about 33pt lower than in 7128:2411, and in the loading state the field sits under the heading. The app's footer is the legend and key text (handoff §9), not Figma's "This is a mirror, not a label." line. The loading icons are in the app's family order, not Figma's.


## Behavior

From handoff V1.1 §7, §9 ("Map encoding"), §10, §14 and `docs/reflection-room-v1_1/PLAN.md` §2. The handoff wins where Figma differs.

- **Data:** the shared rr-1.1 snapshot store (`useRRSnapshot({ refreshOnMount: true })`), so Map shows the same families, trends and order as Signature. State selection is `mapView` = the Signature rules (`snapshotView`) with up to six loops, never padded.
- **Field:** Figma's 345 × 452 frame (7128:2747), scaled by the column width. YOU sits at Figma's (173, 202) inside Figma's six circles (r 56–136, 16pt steps), always drawn, static, in Figma's fixed colours: r 56 lavender, r 72 amber, r 88 aqua (2pt), r 104 / 120 / 136 grey (1pt).
- **Distance = intensity (owner decision 2026-12-09):** each pattern attaches to ONE of the six circles: `r = 136 − intensity_score × (136 − 56)` (§9 formula, inner 56 / outer 136), snapped to the nearest circle (exact ties go inward). Strongest = innermost. Equal intensity may share a circle. `snapToCircle` / `layoutOrbits` in `v11/mapLayout.ts`.
- **Nodes:** 100pt, in Figma's fixed slot per family (overwhelm top, pressure upper right, agency lower right, transition bottom, grief lower left, self-silencing upper left), joined to the pattern's circle by a short radial connector. The node never moves with intensity. Where the chosen circle passes under the node (r ≥ 104 at Overwhelm / Pressure, r 136 at Grief / Self-silencing) the connector has zero length, so the attachment is not visible (open item).
- **Colour:** the circles use Figma's fixed colours and do **not** encode trend (owner decision; conflicts with §9 "colour = trend only", FIGMA_VS_HANDOFF #21, needs Product sign-off). Trend shows on the node edge, halo, connector and detail overlay: rising amber, steady lavender, softening aqua; Building history grey with a **dashed** connector.
- **Legend: removed (owner decision 2026-12-09, matches Figma; against §9 "Always show a text legend", FIGMA_VS_HANDOFF #4).** Figma's footer "This is a mirror, not a label." sits 16pt under the field. Trend and Building history are explained in the info popup page 2, and each node's screen-reader label still carries family, trend and intensity.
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
| Circles | six static rings, INSIDE strokes: r 56 #b08df3 2pt, r 72 #c59d5f 2pt, r 88 #54d2dd 2pt, r 104 / 120 / 136 #a3b3cc 1pt | 7128:2749–2754 | `ECHO_MAP_CIRCLES`: `palette.trend.lavender` · `palette.gold.dark` · `palette.trend.aqua` (`borderWidth.thick`), `palette.navy.light` (`borderWidth.regular`); drawn at `r − width/2` for the INSIDE stroke; full opacity | radii and colours match; strokes follow the node spec (2pt / 1pt) but read heavier than Figma's REST render, which draws them about 2px / 1px at 3x (owner specified 2pt; open item) | ✓ owner spec |
| Family ring | none in Figma | — | removed: the six circles are the rings | no per-pattern rings (unit-tested) | ✓ |
| Connector | 0.5pt line with a dot at each end | 7128:2758–2763 | `Line` `borderWidth.thin` + 1.5pt end dots, trend colour (dashed for Building history), from the pattern's circle to the node edge | matches; zero length when the circle passes under the node | ✓ |
| Node | 100, round, 0.5 Border/Subtle edge, #1a2238 @ 5% with background blur, no glow, Heading XS 20/24, icon at 25% | 7128:2773 | `borderWidth.thin` · `trendNodeBorder()` (trend colour at 60%) · navy fill · halo 3pt rim pulsing 3–12% (static 8%) | soft edge in the trend colour, faint halo; was a full-strength border with a 5pt halo up to 22% | ✓ |
| Node icon | per-glyph boxes: drop 40×61, flame 40×57.1, candle 19.1×61.1, feather 48×48, transition spiral 48×48, arrow 77×32, at 25% | 7128:2771 / 2775 / 2780 / 2789 / 2792 / 2766 | `mapIconBox` + `signatureIconXml` (cropped to the glyph), scaled with the node. Transition is now Figma's spiral (`TRANSITION_ICON_SVG`, exported from 7128:2792 as SVG; was a dashed-circle-and-arrow placeholder) | spiral matches Figma on the map and on the Signature card | ✓ |
| Node label | Cormorant 20/24 (Self-silencing 18/17, two lines), fits the 100pt node | 7128:2770 etc. | `nodeLabelFont` (v11/mapNodeLabel): size computed from node size and system text scale, capped at `MAX_FONT_SIZE_MULTIPLIER` and at the width the widest line fits; `allowFontScaling={false}`; no `adjustsFontSizeToFit` | same size on every launch (see "Node label size" below) | ✓ |
| Node position | fixed slots | 7128:2764–2790 | `FAMILY_SLOT` | Figma's slots (overwhelm 1pt lower so a 100pt node fits the frame) | ✓ |
| Legend | none | 7128:2411 | removed (owner decision) | no legend (unit-tested, and checked on the 16 Pro and SE) | ✓ |
| Footer | Cormorant Garamond Italic 20/24, #fdfdf9, centred, 16 under the field, 24 above the CTA | 7128:2793 | `fontFamily.headingItalic` · `fontSize.l` · `lineHeight.m` · `palette.gold.subtlest` · `fieldBlock` gap `spacing.m` | matches (was Body S Italic 16/24) | ✓ |
| CTA | Component 6, "VIEW MIRROR MOMENT" | 7128:2794 | `Button primary L` | matches | ✓ |
| Detail card | 217w, Bg/Inverse-2, 0.25 Border/Inverse-2, r16, 16/12, gap 8 | 7744:2750 | `palette.navy.DEFAULT` · `borderWidth.hairline` · `radius.m` | matches | ✓ |
| Detail type | family Heading M 28/32 · trend + intensity Heading XS Italic 20/24 · hint Body XS Italic 14/20 | 7744:2750 | `headingItalic` + italic style | matches | ✓ |
| Detail line box | translucent-white gradient, 0.25 border, r8, 144 tall | 7744:2728 | `glassGradient.echoPrimary` (bg layer) · `radius.xs` · min 144 | matches | ✓ |
| Loading heading | "YOUR ECHO MAP IS LOADING..." in the title position (40 below the header), no Back/info row, no subhead; field 40 under it | 7128:3463 · 7128:3461 (gap 40) | `RR_HEADER_GAP` · `loadingBlock` gap `spacing.xxxl` | A3a: rowless, matches | ✓ |
| Loading rings | six rings Ø272 → Ø112, 1pt #c59d5f, INSIDE, full strength | 7128:3467–3472 | `EchoMapSkeleton` · `palette.gold.dark` · `borderWidth.regular`, drawn at `r − 0.5` | A3a: full strength (was 35%); matches | ✓ |
| Loading icons | 50%, slots: feather upper-left, spiral top, flame upper-right, arrow lower-left, drop bottom, candle lower-right | 7128:3482–3501 | `SKELETON_SLOT` (own table, `FAMILY_SLOT` unchanged) · `SKELETON_ICON_OPACITY` 0.5 | A3a: 3134 order (was the 2411 slots); the icons move when the data arrives (risk for sign-off) | ✓ |
| Loading connectors | 0.5pt #c59d5f, round dot ends; each leaves its own ring (pressure r56, transition r72, agency r88, self-silencing r104, overwhelm r120, grief r136) | 7128:3476–3481 | `SKELETON_SLOT.ring` · `borderWidth.thin` · 1.5pt dots | A3a: per-ring (was all from r88 via `SKELETON_CONNECTOR_CIRCLE`) | ✓ |
| Error | RESULTS NOT AVAILABLE / body / TRY AGAIN, 180 below header, no title row | 7128:2795 · 7128:3099 | `StateBlock` · `Button` · `RR_STATE_TOP_GAP` | A3a: rowless, 180 below the header; TRY AGAIN above the fold on the SE | ✓ |

**Accepted platform difference:** Figma frames use the Android status bar, so on iOS everything sits about 25–40pt lower. That accounts for most of the 4–9% compare mismatch on the full-screen states.

**Figma vs handoff (owner decisions 2026-12-09):** the app now follows Figma's six fixed-colour circles and has no legend; each pattern attaches to a circle by intensity (§9 distance kept), while circle colour no longer encodes trend and the always-visible legend is gone, both against §9. Recorded in `docs/reflection-room-v1_1/FIGMA_VS_HANDOFF.md` #1, #4 and #21; Product sign-off needed.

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
| Page 1 | body 16/24 + italic footer 24 below | 7128:2366 / 2367 | `body` · `footer` | Figma copy verbatim since A1 (2026-12-13), double spaces normalised; blank line rendered as a 16pt paragraph gap (Figma 24) | ✓ |
| Page 2 | Cormorant Italic 24 sub-line; bulleted list (24 marker column, hanging indent), SemiBold leads, blank line between items; italic footer; back + forward 24 apart | 7128:2374 / 2375 / 2376 / 7961:2343 | `subhead` · `list` + `listMarkers` · nav gap `spacing.xl` | Figma copy verbatim since A1: "Distance = influence", Near YOU / Middle orbit / Outer orbit, three-line footer | ✓ |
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
- **Circles:** lavender and aqua use the code-defined `palette.trend.lavender` (#b18df3) / `palette.trend.aqua` (#55d2de), within 1/255 of Figma's #b08df3 / #54d2dd; amber uses `gold.dark` (#c59e5f vs Figma #c59d5f); grey is Border/Subtle `navy.light`. Loading draws six `gold.dark` rings at full strength (A3a, as 7128:3134).
- **Opacities:** node icon 25%, skeleton icon 50% (Figma group opacities), node border 60% of the trend colour, halo 3–12% pulse / 8% static. Named constants in `EchoMapField.tsx` / `trendColors.ts`; no opacity tokens exist.
- **Geometry:** Figma lengths (field 345 × 452, node 100, intensity band 56–136, circles 56–136, slots) live in `FIGMA_MAP` / `FAMILY_SLOT` / `SKELETON_SLOT` in `v11/mapLayout.ts` and scale with the column; there are no layout tokens for them.

## Designer list (Figma gaps)

- **Legend:** removed to match Figma (owner decision).
- **Grey connector for Building history:** no frame; the app uses a dashed grey connector and grey node edge.
- **Intensity snapping:** frames for 1, 3 and 6 families showing which circle each pattern attaches to, and what an attachment looks like when the circle passes under the node.
- **Two families with equal intensity** attach to the same circle; each keeps its own connector, node edge and halo colour.
- **Info overlay copy:** Figma copy since A1 (Product, 2026-12-13: Figma takes precedence). Risks for Product sign-off: "As it softens, it moves outward" can be visibly false, because the map places patterns by intensity. Nothing explains the trend colours or grey Building history any more.
- No-evidence, stale, no-active, pending and refresh-failed states use the Signature layouts and handoff copy (rowless since A3a; no active keeps the handoff line and OPEN MIRROR CHAT, as there is no Map frame).
- **Loading icon order:** since A3a the app follows 7128:3134 (feather upper-left, spiral top, flame upper-right, trend arrow lower-left, droplet bottom, candle lower-right), so a family's icon moves when the data arrives. Product sign-off on that risk.

## Known gaps / reviewer notes (for the F6 PR body)

- **Older app builds lose the V1 Echo Map.** Acceptable: Reflection Room has no real users yet.
- **§14 Private Mode** ("mask specifics until Reveal"): the screen reads `private_mode` through `useRoomPrivacy` and shows `PrivateModeMask` (PRIVATE MODE, REVEAL) instead of the field until Reveal; the legend, footer and CTA stay. It **fails closed**: the map stays masked while the flags load or if reading them fails. While masked, the detail overlay is suppressed (`selected` is null), so no family specifics show. Reveal sends no beacon (no Echo Map surface). There is no in-app toggle yet (PLAN §9). Capture: `private-masked`.
- **Trend colours:** steady and softening have no Figma variable (code-defined `palette.trend.*`); see PLAN §9 "Trend colour variables".
- **Figma gaps:** the grey dashed Building-history connector and trend-coloured connectors have no Figma frames.
- **Circle colour vs trend (owner decision):** circles use Figma's fixed colours, so a circle's colour can differ from the attached pattern's trend (FIGMA_VS_HANDOFF #21). Product sign-off needed.
- **Info overlay copy** follows Figma 7128:2361 / 7128:2369 since A1 (see the risks above).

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
| info 1 (A1) | ![](reflection-room-echo-map/se-map-info1-rn.png) | Figma copy fits the card with no scroll or clipping |
| info 2 (A1) | ![](reflection-room-echo-map/se-map-info2-rn.png) | list and three-line footer fit, both arrows visible |


## Six fixed circles, legend removed, Transition glyph (2026-12-09, owner decisions)

Owner decisions, recorded in `docs/reflection-room-v1_1/FIGMA_VS_HANDOFF.md` #1, #2, #4 and #21:

1. **Six fixed circles.** Figma's six rings (7128:2749–2754) are drawn as static circles in Figma's colours and widths. Each pattern attaches to one circle: `136 − intensity × 80`, snapped to the nearest of 56/72/88/104/120/136 (exact ties go inward). The per-pattern trend rings are removed. `six_families` lands on r 72 (grief, overwhelm, pressure) and r 104 (self-silencing, transition, agency); `four_mixed` on r 72 / 72 / 104 / 104; `first_observation` (0.65) on r 88; `section6_rising_high` (0.75) on r 72.
2. **Legend removed** to match 7128:2411; Figma's footer (7128:2793, Cormorant Italic 20/24, 16 under the field) replaces it.
3. **Transition glyph** is Figma's spiral (7128:2792, SVG via REST) on the map node, the Signature card and the practice overlay, replacing the placeholder.

Verified on the simulator (mock client, QA entry helpers reverted afterwards, status bar 9:41):

| State | Device | Capture | Result |
| --- | --- | --- | --- |
| six-families | iPhone 16 Pro | ![](reflection-room-echo-map/six-families-rn.png) | six circles at Figma radii and colours, connectors from r 72 / r 104, footer and CTA where Figma has them. Compare 9.8%: mostly the Android-vs-iOS status-bar offset (about 20pt) |
| three-families (`four_mixed`) | iPhone 16 Pro | ![](reflection-room-echo-map/three-families-rn.png) | Pressure (0.47 → r 104) has no visible connector: r 104 passes under the Pressure node (open item) |
| building-history (`first_observation`) | iPhone 16 Pro | ![](reflection-room-echo-map/building-history-rn.png) | connector from the aqua r 88 circle, grey dashed |
| one-family (`section6_rising_high`) | iPhone 16 Pro | ![](reflection-room-echo-map/one-family-rn.png) | connector from the amber r 72 circle |
| SE six-families, top | iPhone SE | ![](reflection-room-echo-map/se-six-families-rn.png) | nodes inside the screen |
| SE six-families, scrolled | iPhone SE | ![](reflection-room-echo-map/se-six-families-cta-rn.png) | Maestro `scrollUntilVisible` reached VIEW MIRROR MOMENT; footer visible, no legend |
| Signature, Transition card first (`four_mixed` reordered by a QA-TEMP patch) | iPhone 16 Pro | ![](reflection-room-echo-signature/transition-card-rn.png) | Figma spiral, 40×40 box, gradient as in Figma |

Not re-captured (stale, still show the old rings / legend): `equal-intensity`, `private-masked`, `detail`, `detail-building-history`, `se-detail`, `se-xxxl`. Loading, error, empty and pending have no field rings or legend, so they are unchanged. The practice overlay's Transition icon uses the same `loopIconXml` (unit-tested) and was not captured: the overlay needs a selection flow.

Open items:

- **Ring weight:** 2pt / 1pt per the owner's spec and Figma's node JSON, but Figma's own render reads thinner (about 0.7pt / 0.3pt). One-line change in `ECHO_MAP_CIRCLES` if Design wants it lighter.
- **Hidden attachment:** a pattern whose circle passes under its node has a zero-length connector (r ≥ 104 at Overwhelm / Pressure, r 136 at Grief / Self-silencing). Needs a Design answer.
- **Circle colour reads as trend:** FIGMA_VS_HANDOFF #21, Product sign-off.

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

## Figma copy pass (A1, feat/rr-figma-copy, 2026-12-13)

Product ruled that Figma takes precedence (a-1, a-2). `ECHO_MAP.infoOverlay1` / `infoOverlay2` now carry the 7128:2361 / 7128:2369 copy verbatim, with Figma's double spaces normalised. `map-info1` / `map-info2` were re-captured on the iPhone 16 Pro and `se-map-info1` / `se-map-info2` on the SE, using the mock client. The text, line breaks, SemiBold leads and the three-line footer match the Figma renders. The compare % is high only because the Figma reference is a card crop and the capture is the full screen. The other differences were already accepted: the GlassCard navy fill, and a 16pt paragraph gap where Figma's blank line is 24.

## State layouts (A3a, feat/rr-figma-state-layouts, 2026-12-13)

Product ruled that Figma takes precedence (FIGMA_VS_HANDOFF #3, #17). The Back · ECHO MAP · info row and the subhead now appear with the map only.

- **Loading (7128:3134):** the heading takes the title position (`RR_HEADER_GAP`), no row, no subhead. The skeleton is redrawn from 3134: six full-strength 1pt amber rings, icons at 50% in the 3134 slots (`SKELETON_SLOT`), each 0.5pt amber connector from its own ring with dot ends. The block keeps its header role and polite live region. Pending analysis with no loops uses the same layout.
- **Error (7128:2795):** rowless, 180 below the header (`RR_STATE_TOP_GAP`).
- **Unframed states (deliberate exception):** no evidence, stale, no active and offline share the message block, so they are rowless at 180 too. No active keeps the handoff line and OPEN MIRROR CHAT.
- **Risks for sign-off:** Back and the info icon are not reachable on these states (Home and swipe-back remain); the loading icons jump to other positions when the data arrives.

Captured with the mock client (temporary QA entry edits, reverted before commit). iPhone 16 Pro: `loading`, `error`, `empty` (no evidence). iPhone SE (3rd gen, text size Large): `se-loading`, `se-error`, `se-empty`. `npm run qa:compare -- reflection-room-echo-map`: loading 7.5%, error 3.9%. Checked by eye: heading, rings, icon slots, connectors and the 180 drop match 7128:3134 / 7128:2795, offset about 25pt down by the iOS status bar (P5). On the SE every CTA is above the fold; the loading skeleton's bottom node meets the fold (nothing to tap; the screen scrolls).

| State | Capture | Result |
| --- | --- | --- |
| SE loading | ![](reflection-room-echo-map/se-loading-rn.png) | heading in the title position; field fits except the bottom node at the fold |
| SE error | ![](reflection-room-echo-map/se-error-rn.png) | TRY AGAIN above the fold |
| SE empty | ![](reflection-room-echo-map/se-empty-rn.png) | OPEN MIRROR CHAT above the fold |

## Info overlay scroll fix (fix/rr-info-overlay-scroll, 2026-12-13)

**Bug (1.1.3 simulator pass, iPhone SE):** info page 3 "WHAT IS INTENSITY?" cut its italic footer mid-sentence ("…deserve your attention right now. Echo map isn't you — it reflects what you're working through." unreachable), and swiping inside the card did nothing.

**Root cause (confirmed on the SE, not guessed):** the card's `ScrollView` was already bounded correctly. The view hierarchy showed a 470pt frame holding 504pt of content, with the scroll indicator still at 0% after a swipe. The problem was that it sat inside the tap-to-dismiss scrim `Pressable`, plus a no-op `Pressable` around the card that swallowed card taps. That ancestor took the touch responder, so the pan never became a scroll. A/B on the SE: with only the inner Pressable removed, the same swipe was read as a scrim tap and dismissed the overlay. With the scrim moved to a sibling behind the card, the swipe scrolled to the full footer. This is pitfall P10.

**Fix (`InfoOverlay`, shared by Today's Motif, Echo Signature, Echo Map and Mirror Moment):** the root is a plain `View` (still `accessibilityViewIsModal` with `onAccessibilityEscape`). The scrim is an `absoluteFill` `Pressable` sibling rendered before the card. The card slot is a plain `View` (85% height cap unchanged). Taps on the card reach no Pressable, so they no longer dismiss; taps outside still do. Layout is unchanged: no style values were touched. `LandingInfoOverlay` already used the sibling-scrim structure and needed no change.

| Device | State | Capture | Result |
| --- | --- | --- | --- |
| iPhone SE | info 3, top | ![](reflection-room-echo-map/se-map-info3-rn.png) | footer cut at the scroll edge, as expected before scrolling |
| iPhone SE | info 3, after one swipe | ![](reflection-room-echo-map/se-map-info3-scrolled-rn.png) | full footer visible, back arrow pinned below; swiping back brings the × back and it closes; a tap inside the card does not dismiss; a scrim tap does |
| iPhone 16 Pro | info 3 | ![](reflection-room-echo-map/map-info3-rn.png) | card pixel-identical to the previous capture (only the status bar differs); `map-info3-compare.png` reviewed: same accepted differences as before (card crop vs full screen, GlassCard navy) |

SE spot-check of every other info page (mock client): Today's Motif, Echo Signature 1–2, Mirror Moment 1–3 and Landing 1–2 all fit without scrolling. Intensity is the only overflowing page at the default text size. The fix is in the shared component, so any page that overflows (larger text) scrolls the same way.

Pinned by `features/reflection-room/__tests__/InfoOverlay.test.tsx` ("long content scrolls inside the card"): no Pressable or responder ancestor around the ScrollView; the ScrollView is scroll-enabled with `flexShrink: 1` / `flexGrow: 0` in a height-capped slot; the footer is inside the ScrollView and the arrows are outside it; a card tap does not dismiss but a scrim tap does.
