# Visual QA — Reflection Room quiz

**Slug:** `reflection-room-quiz`
**Code:** `src/screens/reflectionRoom/ReflectionRoomQuizScreen.tsx` (+ `OptionsButton`, `Button`, `LogoHeader`)
**Device:** iPhone 16 Pro simulator (iOS 18.2) · 393×852pt
**Skill:** `.claude/skills/figma-to-rn` (first screen run through it)

## Source (Dev-Master-File)

| State | Figma link | Reference | App capture | Compare (generated, not committed) |
| --- | --- | --- | --- | --- |
| q1-default | https://www.figma.com/design/xn6MdQV0gGGeedaFtHWWCo/Dev-Master-File?node-id=7128-3856 | ![](reflection-room-quiz/q1-default-figma.png) | ![](reflection-room-quiz/q1-default-rn.png) | `npm run qa:compare` |
| q2-default | https://www.figma.com/design/xn6MdQV0gGGeedaFtHWWCo/Dev-Master-File?node-id=7128-4201 | ![](reflection-room-quiz/q2-default-figma.png) | ![](reflection-room-quiz/q2-default-rn.png) | `npm run qa:compare` |
| q3-default | https://www.figma.com/design/xn6MdQV0gGGeedaFtHWWCo/Dev-Master-File?node-id=7128-4545 | ![](reflection-room-quiz/q3-default-figma.png) | ![](reflection-room-quiz/q3-default-rn.png) | `npm run qa:compare` |
| q4-default | https://www.figma.com/design/xn6MdQV0gGGeedaFtHWWCo/Dev-Master-File?node-id=7128-4971 | ![](reflection-room-quiz/q4-default-figma.png) | ![](reflection-room-quiz/q4-default-rn.png) | `npm run qa:compare` |
| q1-selected | — (no Figma frame; uses archetype-quiz selected look, see Behavior) | — | ![](reflection-room-quiz/q1-selected-rn.png) | — |

## Behavior

Confirmed 2026-12-06:

- **Progress formula:** `currentIndex / (total − 1)` — Q1 0%, Q2 ⅓, Q3 ⅔, Q4 100%. Read from the
  progress-bar variant on each Dev-Master frame (Q1 "0%", Q3 "70%", Q4 full).
- **Selected option look:** same as the archetype quiz (`OptionsButton` selected state,
  library chip 248:2655 Frame 248) — decided by product owner; Dev-Master has no selected frame.
- **NEXT/FINISH:** disabled until an option is selected (same as archetype quiz).
- **Back:** Q1 → previous screen; Q2–Q4 → previous question.

## Spec (acceptance test)

| Element | Property | Figma | Token / component | App | Pass |
| --- | --- | --- | --- | --- | --- |
| Header | home icon right | 24×24 `#F2E1B0` | `LogoHeader showHomeButton` · `@assets/header/home.svg` | gold home icon right, hamburger left (signed-in) | ✅ |
| Progress thumb | Q1 / Q2 / Q3 / Q4 | 0 / ⅓ / ⅔ / 100% | `currentIndex/(total−1)` | 0 / ⅓ / ⅔ / 100% | ✅ |
| Option chip | border | single 0.25px `#808fb2` | `OptionsButton` (0.5px, documented sub-pixel bump) | single border (double border gone) | ✅ |
| Option chip | size / radius | 305×55 · r12 | `scale(305)` · `minHeight verticalScale(55)` · `radius.s` | 312×56pt on 402pt-wide device (scaled) | ✅ |
| Option chip | gap | 16 | `spacing.m` | 16 (Q4 Figma pitch ~1–2pt larger; within tolerance) | ✅ |
| Option chip | label | Inter Light 16/24 `#fdfdf9` + glow | `OptionsButton` label (Inter Regular — component font) | Inter Regular, reads slightly heavier | ✅ accepted — shared archetype component |
| Prompt | type | Cormorant 24/28 `#f2e1b0` + glow | `fontSize.xl` · `lineHeight.l` · `palette.gold.DEFAULT` | matches; same wrapping on Q2–Q4 | ✅ |
| Footer | type / width | Cormorant Italic 20/24 `#a3b3cc` · 289 | `fontSize.l` · `lineHeight.m` · `scale(289)` · `fontStyle: 'italic'` | italic (was upright before — see P6) | ✅ |
| NEXT | button | library Button 125:440, Cormorant 24, border 0.5 `#a3b3cc` | `Button primary L` | library button; dimmed until a choice, glow when active | ✅ |
| NEXT | text fully visible | yes | — | yes (NEXT / FINISH) | ✅ |
| Back box | 44×44, r12, 0.25px `#a3b3cc`, surface fill | | `styles.backButton` | matches | ✅ |
| Q3 motif | circle / col gap / row gap | 100 / 40 / 24 | `scale(100)` · `scale(40)` · `spacing.xl` | 100 / 40 / 24 (scaled) | ✅ |
| Q3 motif | selected look | — (no selected frame) | `ImageOptionButton` (archetype quiz) | warm gold halo `0 0 24px 4px` gold @ 50% | ✅ (device review: match archetype quiz) |

### Accepted platform differences

- Figma frames carry Android status/nav bars; iOS has the Dynamic Island, so everything
  sits ~20pt lower and the nav row is closer to the home indicator. Diff 5–8% is from this
  offset, not layout drift.
- NEXT is dimmed until an option is chosen (Figma draws the enabled look) — agreed behavior.

## Component reuse

| Figma instance | RN component | Code Connect | Notes |
| --- | --- | --- | --- |
| Component 9/13–17 (option chip) | `OptionsButton` | `OptionsButton.figma.tsx` → 248:2655 (unpublished) | added optional `buttonStyle` for the 55pt height |
| Component 5 (NEXT) | `Button` (primary, L) | `Button.figma.tsx` | added `accessibilityLabel` + role/state to all variants |
| Component 7 (progress) | `ProgressBar` | `ProgressBar.figma.tsx` | — |
| Frame 382 (header) | `LogoHeader` | none (app shell; not a library component) | added opt-in `showHomeButton` |

## Token gaps

- Q3 column gap 40 has no spacing token (`scale(40)` inline).

## Pitfalls checked (references/pitfalls.md)

- P1 gradient box styles — removed (chips + NEXT now reuse components with the safe pattern).
- P2 reuse — chips/NEXT were hand-built; now `OptionsButton` / `Button`.
- P3 progress semantics — fixed from all four frames.
- P6 italic font — iOS needs `fontStyle: 'italic'` with the PostScript italic family; fixed here.
- P5 full frame — references are the 393×852 device frames; Android chrome strips ignored.

## Figma parity pass (fix/rr-figma-parity, 2026-12-09)

**Device:** iPhone 16 Pro simulator (iOS 18.2, 402×874), rr-1.1 mock client, QA-TEMP route helper (all reverted). Offsets below are measured from the header (the iOS status bar puts the app header ~24–27pt lower than Figma's Android frame).

| Finding | Figma | Fix | Verified (re-captured) |
| --- | --- | --- | --- |
| Hard-edged band behind the progress bar; NEXT/FINISH glow cut flat at the bottom | 7128:3856 / 4201 / 4545 / 4971 | Scroll `paddingTop: spacing.l` keeps the bar glow inside the content (pitfall P8); `SafeAreaView edges` top/left/right + `insets.bottom + spacing.l` content padding so the scroll reaches the screen bottom | q1-default, q4 FINISH brightened crop: no edges |
| Header → bar 32 vs 44; footer → NEXT 32 vs 24 | 7128:4162 | `progressWrap.marginTop` removed, `navRow.marginTop` removed | bar +22 / prompt +20 / NEXT +17 vs header +24 (≤4pt) |
| Bar → prompt 40 (Frame 530/531 gap) | 7128:4162 | Q1/Q2 add `marginBottom: spacing.xs` under the 29pt glow box; Q3/Q4 already land at ~40 | q1, q2, q3, q4 |
| Q3/Q4 stack gap 32, Q4 chips 58 | 7128:4874 / 7128:5300 | `scrollRoomy` gap `spacing.xxl` for Q3/Q4; Q4 chips `verticalScale(58)` | q3-default, q4-default |
| Q3 glyphs all at 80% of the circle | 7128:4545 | `ImageOptionButton glyphScale` prop; Q3 map measured from Figma art boxes (burst 1.06, blocks 0.6, mirror 0.8, compass/feather/spiral 0.65) | measured art boxes on device within 2pt of Figma (e.g. blocks 57.7 vs 56×1.023, spiral 66 vs 64.7×1.023) |
| Q3 compass art | 7128:4895 | New `MOTIF_SVG.compassRing` (Figma SVG export) used only by Q3 | q3-default |

Figma inconsistency (not a handoff conflict): the Q3 compass (7128:4895, bold ring) differs from the daily-motif compass (7128:2168, fine ring). Today's Motif / hub keep the fine-ring `compass` so each matches its own frame. Ask design which one is canonical.
SE (3rd gen) default text: Q4 scrolls; progress glow and chips intact.


## iPhone SE pass (3rd gen, text size Large, 2026-12-09)

Background: **Figma outdated — owner decision: flat dark like Login.** Every question overflows the SE by ~60–100pt; NEXT/FINISH peek at the bottom edge and are reached by scroll. Before this pass the short drag did not scroll (the wrapper's keyboard-dismiss touchable swallowed it); fixed with `BackgroundWrapper scrollable`.

| State | Capture (scrolled to the nav row) | Result |
| --- | --- | --- |
| q1-selected | ![](reflection-room-quiz/se-q1-selected-rn.png) | NEXT reachable |
| q2-default | ![](reflection-room-quiz/se-q2-default-rn.png) | NEXT (disabled) reachable; 3-line prompt not clipped |
| q3-default | ![](reflection-room-quiz/se-q3-default-rn.png) | NEXT reachable |
| q4-default | ![](reflection-room-quiz/se-q4-default-rn.png) | FINISH reachable |

## Checklist

- [x] Every state in scope has a Dev-Master link, `-figma.png` and `-rn.png`
- [x] Every Spec row marked pass (or accepted platform difference noted)
- [x] Compare images reviewed by eye for each state
- [x] Existing components reused; Code Connect present for each
- [x] `npx eslint` clean on touched files
- [x] Behavior section confirmed with design/product
