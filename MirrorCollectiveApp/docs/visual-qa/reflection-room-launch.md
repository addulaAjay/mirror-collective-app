# Visual QA — Reflection Room launch (landing, info overlay, Q3 selected)

**Slug:** `reflection-room-launch`
**Code:** `src/screens/reflectionRoom/ReflectionRoomLandingScreen.tsx`, `src/features/reflection-room/components/LandingFailState.tsx`, `src/features/reflection-room/components/LandingArt.tsx`, `src/features/reflection-room/components/LandingInfoOverlay.tsx`, `src/components/ImageOptionButton.tsx`
**Device:** iPhone 16 Pro simulator · 393×852pt

Fixes from the prod device review (2026-12-08):
1. The info pages opened automatically on first launch.
2. The landing didn't match Figma.
3. The Q3 icon's selected glow didn't match the archetype quiz.

## Source (Dev-Master-File)

| State | Figma link | Reference | App capture | Compare |
| --- | --- | --- | --- | --- |
| entry-default | https://www.figma.com/design/xn6MdQV0gGGeedaFtHWWCo/Dev-Master-File?node-id=7128-3505 | ![](reflection-room-launch/entry-default-figma.png) | ![](reflection-room-launch/entry-default-rn.png) | [compare](reflection-room-launch/entry-default-compare.png) |
| info-page1 | https://www.figma.com/design/xn6MdQV0gGGeedaFtHWWCo/Dev-Master-File?node-id=7128-9701 | ![](reflection-room-launch/info-page1-figma.png) | ![](reflection-room-launch/info-page1-rn.png) | [compare](reflection-room-launch/info-page1-compare.png) |
| info-page3 | https://www.figma.com/design/xn6MdQV0gGGeedaFtHWWCo/Dev-Master-File?node-id=7128-9679 | ![](reflection-room-launch/info-page3-figma.png) | ![](reflection-room-launch/info-page3-rn.png) | [compare](reflection-room-launch/info-page3-compare.png) |
| q3-default | https://www.figma.com/design/xn6MdQV0gGGeedaFtHWWCo/Dev-Master-File?node-id=7128-4545 | ![](reflection-room-launch/q3-default-figma.png) | ![](reflection-room-launch/q3-default-rn.png) | [compare](reflection-room-launch/q3-default-compare.png) |
| fail | https://www.figma.com/design/xn6MdQV0gGGeedaFtHWWCo/Dev-Master-File?node-id=7128-10048 | ![](reflection-room-launch/fail-figma.png) | ![](reflection-room-launch/fail-rn.png) | [compare](reflection-room-launch/fail-compare.png) |
| q3-selected | — (no selected frame in Figma; matches archetype quiz per device review) | — | ![](reflection-room-launch/q3-selected-rn.png) | — |

The info frames are card-only exports (329 wide), so their pixel diff against a full-screen capture is meaningless. They were compared by eye.

## Behavior

- **Info overlay:** opens only from the info icon. This follows the Dev-Master "User Story for RR": *"User lands on the Reflection Room homepage. User can learn more about Reflection Room by selecting the info icon that opens an overlay of information."* The first-run auto Welcome screen, the separate Quiz Entry screen and the `RR_WELCOME_SEEN` flag are removed.
- **Info pages:** two pages (RR1, RR 3; Figma has no RR 2).
  - Page 1's → goes to page 2, and page 2's ← goes back.
  - × or tapping outside closes the overlay, and it reopens on page 1.
- **START:** opens the quiz.
- **Quiz retries:** Today's Motif "Retake quiz" now goes straight to the quiz, and a missing-answers Loading goes back to the landing.
- **Q3 selected:** reuses the archetype quiz's `ImageOptionButton` warm halo (device review: "archetype is closer to the requirement").
- **Archetype quiz unchanged:** `ImageOptionButton` gained optional `motifKey` and `size` props for Q3. The archetype quiz (`QuizQuestionsScreen`) passes neither, so it keeps the default path: `symbolType` → motif icon at `scale(120)`. Pinned by `ImageOptionButton.test.tsx` (every symbol at the default size). No fresh archetype capture: `QuizQuestions` lives only in the signed-out onboarding stack, and the QA device stays signed in. Motif keys now map every `_` to `-` (was only the first).
- **Landing fail state (A3b, 2026-12-13; FIGMA_VS_HANDOFF #16):** the first failed motif-session read (unreadable storage) shows 7128:10048. TRY AGAIN (disabled while it runs) re-reads: a valid session replaces to the room, none shows entry, and a second failure falls back to the entry screen — no retry loop. Each check applies only while its focus pass is current, so nothing lands after blur or unmount. (The 2026-12-08 launch fix had removed an older, unreachable version of this branch.)

## Spec (acceptance test)

| Element | Property | Figma | Token / component | App | Pass |
| --- | --- | --- | --- | --- | --- |
| Header | home icon | 24 gold, right | `LogoHeader showHomeButton` | shown | ✅ |
| Content column | gap / sides / top | 36 / 24 / 40 below header | `ENTRY_GAP` · `spacing.xl` · `spacing.xxxl` | 36 / 24 / 40 | ✅ |
| Title | font / color | Cormorant 28/32, paragraph-1, 2 lines | `sizes['3xl']` · `lineHeights['2xl']` | matches | ✅ |
| Info icon | position | 24, top-aligned, 8 padding | `spacing.xs` | on first title line | ✅ |
| Arch | size | 317×300 | existing arch layers | 317×300 (art ≈4% narrower) | ✅ accepted |
| Body | text / breaks | Inter 16/24, paragraph-2, break after sentences 1 and 2 | `QUIZ_ENTRY.body` with `\n` | matches | ✅ |
| START | radius / padding / text | r16 · 16/12 · Cormorant 24/28 + glow | `radius.m` · `spacing.m/s` · `textShadow.glow` | matches | ✅ |
| Info card | size / padding / radius | 329 · 24 · 16 | `GlassCard` · `spacing.xl` · `radius.m` | 329 · 24 · 16 | ✅ |
| Info card | border / glow | 0.25 Border/Subtle · glow 15/3 #F2E2B1 30% | `borderWidth.hairline` · `palette.navy.light` · boxShadow | matches | ✅ |
| Info card | fill | transparent-white blur (renders grey in export) | `GlassCard` navy (see its notes: blur reads transparent on device) | navy | ✅ accepted |
| Info title | font | Cormorant 28/32 paragraph-1 + glow | `fontSize['2xl']` · `lineHeight.xl` | matches | ✅ |
| Info subtitle (p1) | font | Cormorant Italic 24 / 1.3 paragraph-2 | `headingItalic` + `fontStyle: italic` | matches | ✅ |
| Star divider | asset | 18 (26 with glow) | `info-star.svg` | shown | ✅ |
| Info body / note | font | Inter 16/24 / Inter Italic 16/24 | `fontSize.s` · `lineHeight.m` | matches | ✅ |
| Tagline | font | Inter Italic 14/20 paragraph-1 | `fontSize.xs` · `lineHeight.s` | matches | ✅ |
| Close / arrows | assets | × 20 · → / ← 24 | `info-close.svg` · `info-arrow-*.svg` | shown | ✅ |
| Q3 icon | unselected | circle 100, thin outline | `ImageOptionButton size={100}` | matches | ✅ |
| Q3 icon | selected | — | archetype halo `0 0 24px 4px` gold 50% | matches archetype | ✅ |

## Component reuse

| Figma instance | RN component | Code Connect | Notes |
| --- | --- | --- | --- |
| Header (Frame 382) | `LogoHeader` | — | `showHomeButton` |
| Q3 motif circle | `ImageOptionButton` | — | extended with `motifKey`, `size`, `accessibilityLabel` |
| Info card | `LandingInfoOverlay` on `GlassCard` | — | new: `InfoOverlay` has an inline close + no subtitle/star; changing it would restyle Echo Map / Mirror Moment |

## Token gaps

- Content column gap 36 has no spacing token (`ENTRY_GAP`).
- Info card glow is a literal `boxShadow` (same pattern as `ImageOptionButton`).

## Pitfalls checked (references/pitfalls.md)

- P1: no gradient box styles.
- P2: components reused (`LogoHeader`, `ImageOptionButton`, `GlassCard`).
- P4: assets exported to `design/.figma-export`, then copied and renamed into `src/assets/reflection-room-launch/`.
- P5: full device frame used for the landing.
- P6: every italic has `fontStyle: 'italic'`.

## Figma parity pass (fix/rr-figma-parity, 2026-12-09)

| State | Change | Verified |
| --- | --- | --- |
| entry-default | Top pad `RR_HEADER_GAP` (40 − LogoHeader pad); info icon now the shared `RRInfoIcon` | title +27 / arch +30 / body +29 vs header +27 |
| q3-default / q3-selected | `ImageOptionButton glyphScale` (per-motif Figma art boxes) and the Figma Q3 compass `compassRing` | same captures as `reflection-room-quiz` q3 |

The archetype quiz keeps `ImageOptionButton`'s default 80% glyph (no `glyphScale` passed).


## Backgrounds + iPhone SE fix (2026-12-09)

Background: **Figma outdated — owner decision: flat dark like Login** (default `BackgroundWrapper`, same as Login).

**Owner report:** on the iPhone SE the landing did not show START and the title read "REFLECTION ROO".

**Root causes:**
1. Title row had a fixed `height: verticalScale(64)` — 50pt on the SE, under the title's two 32pt lines, so iOS laid the 217pt-wide title out as one clipped line.
2. The 852pt Figma column (36 gaps, 300pt art) is ~130pt taller than the SE viewport, so START sat below the fold of a scroll view with no indicator.
3. `BackgroundWrapper`'s keyboard-dismiss `TouchableWithoutFeedback` swallowed short drags, so when the overflow was small the page did not scroll at all.

**Fix:** title row `minHeight: 64`; `maxFontSizeMultiplier` on title / body / START; the archway shrinks by exactly the column's overflow (`landingFit.ts`, floor 160pt, layers sized directly — no transform), gap tightens in proportion on short screens (SE 28, 16 Pro 36), bottom pad 24 (the safe area already clears the home indicator); `BackgroundWrapper scrollable`. Below the art floor (accessibility sizes) the page scrolls. Tests: `landingFit.test.ts`, `ReflectionRoomEntryFlow.test.tsx` ("Landing fits short screens").

| State | Capture | Result |
| --- | --- | --- |
| entry-default, 16 Pro Large | ![](reflection-room-launch/entry-default-rn.png) | unchanged Figma layout: art 300, gap 36 |
| entry-default, SE Large | ![](reflection-room-launch/se-entry-default-rn.png) | title two lines, START on screen |
| SE, accessibility XXXL | ![](reflection-room-launch/se-entry-xxxl-rn.png) | art at the floor; START reached by scroll ![](reflection-room-launch/se-entry-xxxl-scrolled-rn.png) |
| 16 Pro, accessibility XXXL | ![](reflection-room-launch/entry-xxxl-rn.png) | everything on screen |
| info page 1 / last, SE | ![](reflection-room-launch/se-info-page1-rn.png) ![](reflection-room-launch/se-info-page3-rn.png) | no clipping |

## Checklist

- [x] Every state in scope has a Dev-Master link, `-figma.png` and `-rn.png`
- [x] Every Spec row marked pass (or accepted platform difference noted)
- [x] Compare images reviewed by eye for each state
- [x] Existing components reused; Code Connect present for each
- [x] `npx eslint` clean on touched files
- [x] Behavior section confirmed with design/product

## Hub fail state (A3b, 2026-12-13)

Product ruled Figma takes precedence; 7128:10048 is now reachable (see Behavior). Pulled with the remote Figma MCP (`get_design_context`, reference in `design/.figma-export/reflection-room-launch-fail/`).

| Element | Property | Figma | Token / component | App | Pass |
| --- | --- | --- | --- | --- | --- |
| Header | logo, menu, Home | Frame 382, Home right | `LogoHeader showHomeButton` | shown | ✅ |
| Background | fill | gradient + starfield | flat dark `BackgroundWrapper` default | flat dark | ✅ accepted (owner decision, as entry) |
| Heading | position | 110 below the header frame | `RR_FAIL_TOP_GAP` (110 − LogoHeader pad) | ≈ +20pt vs Figma, all from the iOS status bar (P5) | ✅ |
| Heading | font / role | Cormorant 28/32, paragraph-1, glow 10 #F0D4A8 30%, one line | `fontSize['2xl']` · `lineHeight.xl` · `textShadow.glow`; `accessibilityRole="header"` | one line on 16 Pro and SE | ✅ |
| Column | gaps | title · 30 · art · 30 · body | `FAIL_COLUMN_GAP` (token gap: 30) | 30 / 30 | ✅ |
| Art | size / layers | 317×300 arches + stairs | shared `LandingArt` (same PNG layers as entry) | 300 on 16 Pro (≈4% narrower, as entry); shrinks on SE | ✅ accepted |
| Body | font | Inter 16/24, paragraph-2, 345 wide (2 lines) | `fontSize.s` · `lineHeight.m` · 24 sides | 2 lines, same break | ✅ |
| TRY AGAIN | gap / style | ~40 under body · border-subtle 0.5, r12, 16/12, Cormorant 24 | `spacing.xxxl` · `Button variant="primary" size="L"` (same as Mirror Moment / Today's Motif errors) | 155×52, label "Try loading again", disabled while retrying | ✅ |

| State | Capture | Result |
| --- | --- | --- |
| fail, iPhone 16 Pro | ![](reflection-room-launch/fail-rn.png) | compare 7.2% (status/nav chrome, starfield, art scale) |
| fail, iPhone SE (3rd gen) | ![](reflection-room-launch/se-fail-rn.png) | heading one line, art ≈218, TRY AGAIN fully above the fold |
| entry-default after the `LandingArt` / `useLandingArtFit` extraction | ![](reflection-room-launch/entry-default-rn.png) ![](reflection-room-launch/se-entry-default-rn.png) | unchanged layout; START above the fold on SE |

Decisions:
- Header with Home kept — Figma shows it.
- Heading uses the full width (no 24 sides) so it stays one line on the SE, like the Mirror Moment error; the body keeps Figma's 24 sides.
- 110 top gap, not A3a's `RR_STATE_TOP_GAP` (180): this frame puts its heading 110 below the header.
- Captures forced the failure with a temporary QA-only edit (`resolveRoomEntry` throws), reverted before commit. Retry → room / entry / fallback were verified by jest (`ReflectionRoomLandingFail.test.tsx`), not on the simulator.
