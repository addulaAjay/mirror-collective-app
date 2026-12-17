# Visual QA — Reflection Room entry, hub and Today's Motif (V1.1 F3/F4)

**Slug:** `reflection-room-entry`
**Code:** `src/screens/reflectionRoom/ReflectionRoomLandingScreen.tsx`, `ReflectionRoomLoadingScreen.tsx`, `ReflectionRoomCoreScreen.tsx`, `ReflectionRoomTodaysMotifScreen.tsx`
**Device:** iPhone 16 Pro simulator · 393×852pt · app on the rr-1.1 mock client (backend not serving rr-1.1 yet)

## Source (Dev-Master-File)

| State | Figma link | Reference | App capture | Compare |
| --- | --- | --- | --- | --- |
| entry | https://www.figma.com/design/xn6MdQV0gGGeedaFtHWWCo/Dev-Master-File?node-id=7128-3505 | ![](reflection-room-entry/entry-figma.png) | ![](reflection-room-entry/entry-rn.png) | [compare](reflection-room-entry/entry-compare.png) |
| tuning | https://www.figma.com/design/xn6MdQV0gGGeedaFtHWWCo/Dev-Master-File?node-id=7128-5315 | ![](reflection-room-entry/tuning-figma.png) | ![](reflection-room-entry/tuning-rn.png) | [compare](reflection-room-entry/tuning-compare.png) |
| tuning-reduced-motion (user `reduced_motion` flag on, F9) | no Figma frame (same layout as tuning) | — | ![](reflection-room-entry/tuning-reduced-motion-rn.png) | — |
| motif | https://www.figma.com/design/xn6MdQV0gGGeedaFtHWWCo/Dev-Master-File?node-id=7128-5771 | ![](reflection-room-entry/motif-figma.png) | ![](reflection-room-entry/motif-rn.png) | [compare](reflection-room-entry/motif-compare.png) |
| motif-error | https://www.figma.com/design/xn6MdQV0gGGeedaFtHWWCo/Dev-Master-File?node-id=7128-6104 | ![](reflection-room-entry/motif-error-figma.png) | ![](reflection-room-entry/motif-error-rn.png) | [compare](reflection-room-entry/motif-error-compare.png) |
| home-cta (hub) | https://www.figma.com/design/xn6MdQV0gGGeedaFtHWWCo/Dev-Master-File?node-id=7128-9712 | ![](reflection-room-entry/home-cta-figma.png) | ![](reflection-room-entry/home-cta-rn.png) | [compare](reflection-room-entry/home-cta-compare.png) |
| home-info (hub info icon open) | https://www.figma.com/design/xn6MdQV0gGGeedaFtHWWCo/Dev-Master-File?node-id=7128-9701 (prototype overlay from the hub info icon 8406:4663) | — (same pages as the landing overlay, see reflection-room-launch) | ![](reflection-room-entry/home-info-rn.png) | — |

The tuning state was captured with 60s of mock latency so the load screen is still showing. Its arch icons animate in; the Figma frame shows the first animation frame. F9: the stagger now starts only once the user's reduced-motion flag (`GET /me/preferences`) and the OS Reduce Motion setting are both known; with either on, the icons appear at once, fully visible (tuning-reduced-motion, captured 6s after launch with the flag on).

Out of scope: **Reflection Room – fail state** (7128:10048). Landing now chooses room or entry from the locally stored motif session, and a storage read failure falls back to entry, so nothing can reach this state. It belongs with the snapshot-load failure on the hub/Signature (F5+). Reference parked in `design/.figma-export/reflection-room-entry/home-fail/`.

## Behavior

From handoff V1.1 §8–9 and the product decisions recorded in `docs/reflection-room-v1_1/PLAN.md` (decided with the product owner on 2026-12-06):

- **Entry:** a valid motif session (under 24h old, known motif id) opens the hub directly. With no session, an expired one or an unknown motif, the user sees the entry screen with START. First-time users see the Welcome overlays first.
- **Quiz result:** the session is saved only after the quiz returns successfully. A failed submit shows the motif error state, and RETAKE QUIZ goes back to the quiz entry. A previous session is kept.
- **Recalibrate:** removed from the hub (owner decision 2026-12-17; Figma 7128:9712 has no Recalibrate). The footer note tells users results reset every 24 hours.
- **Hub (2026-12-17, Figma 7128:9712):** ECHO SIGNATURE opens Echo Signature, ECHO MAP opens the Map, MIRROR MOMENT opens Mirror Moment. Since feat/rr-hub-motif-tap the motif art also opens Echo Signature, following its Figma prototype link (7128:10043 → 7128:6439). It is a button for screen readers ("Open Echo Signature") and dims to 0.7 opacity while pressed. It looks the same at rest, with no tap hint. The info icon opens the Welcome to RR pages (Figma prototype overlay 7128:9701, the same `LandingInfoOverlay` as the landing screen). Figma's prototype links ECHO MAP to the Echo Map frame 7128:2411 for both the first two buttons; ECHO SIGNATURE follows its label.
- **Motif room:** shows the motif, its tagline (server `why_text`), the app-local description when the motif has one (`TODAYS_MOTIF.description`, Spiral only until Product supplies the rest) and VIEW ECHO SIGNATURE.

## Spec (acceptance test)

| Element | Property | Figma | Token / component | App | Pass |
| --- | --- | --- | --- | --- | --- |
| Header (all) | menu · logo · home | 7128:1707 | `LogoHeader showHomeButton` | home icon on hub, motif, error | ✓ |
| Hub title row | 345×64, title centred, info icon pinned right (24 wide, 8 top pad) | 8406:4659 / 8406:4662 | `minHeight 64` · absolute `infoWrapper` · `spacing.xs` · `RRInfoIcon` | matches (same pattern as landing) | ✓ |
| Hub title | Heading M 28/32, paragraph-1, glow, 217 wide (two lines) | 8406:4661 | `fontSize['2xl']` · `lineHeight.xl` · `textShadow.glow` · width 217 | two lines, matches | ✓ |
| Hub info icon | opens Welcome to RR overlay | 8406:4663 → 7128:9701 | `LandingInfoOverlay` (after SafeAreaView, full-screen scrim) | opens page 1 (home-info) | ✓ |
| Hub subtitle | Body S 16/24, paragraph-2 | 7128:10042 | `fontSize.s` · `lineHeight.m` | matches | ✓ |
| Hub motif | 160×160; prototype link → Echo Signature 7128:6439 | 7128:10043 | `SvgXml` 160 in a `Pressable` (`accessibilityRole="button"`, "Open Echo Signature", opacity 0.7 only while pressed) | 160, unchanged at rest; tap opens Echo Signature (test + device) | ✓ |
| Hub buttons | Component 5, 245×52, Heading S 24/28, 16 gap: ECHO SIGNATURE · ECHO MAP · MIRROR MOMENT | 7128:10045 | `Button primary L` · `scale(245)` · `spacing.m` | matches, labels not clipped | ✓ |
| Hub reset note | Inter Italic 16/24, paragraph-2, 40 below the buttons | 7938:2883 | `bodyItalic` · `fontSize.s` · `marginTop: spacing.s` | italic; wraps differently | ✓ font gap |
| Hub column | 345 wide, gap 28 | 7128:10039 | `scale(345)` · `spacing.xl + spacing.xxs` | matches | ✓ |
| Hub on iPhone SE | — | — | `ScrollView` | title, motif and all three buttons visible without scrolling; the footer note needs a short scroll (se-home-cta-rn, se-home-cta-scrolled-rn) | ✓ |
| Motif title row | spacer · Heading L 32/40 · info 24 | 7959:2278 | `fontSize['3xl']` · `lineHeight.xxl` | matches | ✓ |
| Motif name | Heading XL 40/52, glow 16 #F0D4A8 | 7128:6079 | 40/52 const · `textShadow.glowStrong` | matches | ✓ |
| Motif glyph | 240×240 | 7128:6080 | `GLYPH_SIZE` | 240 | ✓ |
| Motif tagline | Inter SemiBold Italic 16/24, paragraph-2, centred | 7961:2322 | `bodyMediumItalic` + italic (`styles.tagline`) | Figma Spiral tagline (mock), italic, medium weight | ✓ font gap |
| Motif description | Inter Regular 16/24, paragraph-2, centred, 24 under the tagline | 7128:6081 | `fontFamily.body` · `fontSize.s` · `lineHeight.m`, content gap `spacing.xl` (`TODAYS_MOTIF.description`) | Spiral copy verbatim, 24 under the tagline (A1, 2026-12-13) | ✓ |
| Motif CTA | Component 5, Heading S 24/28, 12/16 padding | 7128:6082 | `Button primary L` | full label, not clipped | ✓ |
| Motif spacing | 40 below header, ~24 between items, 40 to CTA | 7128:6075/6077 | `spacing.xxxl` · `spacing.xl` | matches | ✓ |
| Error header | Heading M 28/32, glow | 7128:6412 | `fontSize['2xl']` · `textShadow.glow` | matches | ✓ |
| Error body | Body S 16/24, paragraph-2, 345w | 7128:6413 | `theme.colors.text.paragraph2` | matches; wraps differently | ✓ font gap |
| Error CTA | Component 5, 112 below message | 7128:6414 | `Button primary L` | full label, not clipped | ✓ |
| Entry | arch, copy, START | 7128:3505 | unchanged | matches | ✓ |
| Tuning | header, icons, copy | 7128:5315 | unchanged | matches; Figma breaks the body after "moment.", the app flows it as one paragraph | ✓ (copy unchanged) |

**Accepted platform difference:** Figma frames use the Android status bar, so on iOS everything sits about 20–25pt lower. That accounts for most of the 5–15% compare mismatch.

## Info overlay — Today's Motif + shared card (`motif-info`)

Shared `InfoOverlay` card, verified on the iPhone 16 Pro simulator against PROD data (2026-12-08, Maestro). Accepted differences: card fill is the app's GlassCard navy, not Figma's grey blur; iOS status bar offset.

| Element | Figma | Node | Code | RN result | Status |
| --- | --- | --- | --- | --- | --- |
| Card | 345 wide (Motif is a wide card), 24 pad, 16 radius, Border/Subtle hairline, gold glow 15/3 | 7959:2267 | `InfoPage.wide` · `GlassCard` · `boxShadow` | matches | ✓ |
| Close | 20 icon, top-right | 7959:2270 | `info-close.svg` | matches | ✓ |
| Header | Heading M Cormorant 28/32, glow, centred | 7959:2271 | `fontSize['2xl']` · `textShadow.glow` | matches | ✓ |
| Star | 18 star under the header | 7959:2272 | `InfoPage.star` · `info-star.svg` | present | ✓ |
| Body | two Inter 16/24 paragraphs, 16 apart | 7959:2273/2274 | body split on `\n\n`, content gap 16 | matches; last line wraps at "steady," vs Figma's "rising," (font metrics) | ✓ |
| Arrows | none (single page) | — | nav row hidden | none shown | ✓ |
| Clipping | — | — | — | no clipped text | ✓ |
| Scrim | dims the whole screen, like the landing overlay | — | `InfoOverlay` rendered after the `SafeAreaView`, as the last child of `BackgroundWrapper` | status bar and home-indicator strips now dimmed (`motif-info` re-captured 2026-12-08, architect follow-up) | ✓ |
| Screen readers | only the card is reachable while open | — | header + content wrapper sets `accessibilityElementsHidden` / `importantForAccessibility="no-hide-descendants"` (TalkBack ignores `accessibilityViewIsModal`) | pinned by the screen's unit test | ✓ |

## Component reuse

| Figma instance | RN component | Code Connect | Notes |
| --- | --- | --- | --- |
| Component 5 (glass text button) | `Button` primary L | `Button.figma.tsx` | Replaces the hand-built `GlassCta` (LinearGradient + padding) on Today's Motif, which clipped its label. |
| Header 7128:1707 | `LogoHeader showHomeButton` | — | |

## Token gaps

- **Motif name size 40 and line height 52:** no fontSize/lineHeight token at 40; Figma's "Heading XL" style is 40 × 1.3. Kept as named constants.
- **Error spacing 180 and 112:** Figma positions the error block absolutely (7128:6408/6410). Kept as named constants.
- **Inter SemiBold Italic** (Body S Bold Italic) isn't bundled, so Medium Italic is used. Add `Inter-SemiBoldItalic.ttf` to fix.
- **Inter optical size:** the app bundles Inter's 18pt optical cut, which is narrower than Inter as Figma renders it at 16–18px, so some lines wrap one word later. This applies app-wide, not just to these screens.

## Pitfalls checked (references/pitfalls.md)

- **P1** (gradient box styles): removed from Today's Motif. The CTAs now use `Button`.
- **P2** (reuse): `Button` and `LogoHeader` reused.
- **P5** (full frame): all references are full 393×852 device frames.
- **P6** (italic): every italic style sets `fontStyle: 'italic'`.
- **P7** (stale captures): each state was relaunched and captured only after loading. The tuning capture uses 12s of mock latency.

## For the designer

1. Recalibrate was removed from the hub (owner decision 2026-12-17). The footer note says users can retake the quiz, but the hub has no retake route; a retake is possible once the 24h session expires.
2. Today's Motif: the tagline is the server `why_text` (Figma taglines after backend B1); the second paragraph is app-local and exists for Spiral only. Product to supply it for the other 10 motifs.
3. Mirror Moment card labels in Figma (e.g. "EASE PRESSURE" on Pressure / steady) differ from the handoff table ("Reclaim Balance"). The app follows the handoff.

## Figma parity pass (fix/rr-figma-parity, 2026-12-09)

**Device:** iPhone 16 Pro simulator (iOS 18.2, 402×874), rr-1.1 mock client, QA-TEMP route helper (all reverted). Offsets below are measured from the header (the iOS status bar puts the app header ~24–27pt lower than Figma's Android frame).

| Finding | Figma | Fix | Verified (re-captured) |
| --- | --- | --- | --- |
| Content 11–13pt low: LogoHeader's 12pt pad + 40 top pad | 7128:3505, 7128:5771, 7128:9712 | `RR_HEADER_GAP = round(40 − LogoHeader pad)` (`features/reflection-room/components/layout.ts`) on Landing, Motif (and motif error `180 − pad`), hub, Mirror Moment, Practice Complete | entry title +27 vs header +27; motif +28; motif-error +26; hub title/motif/hint/reset all +27..+29 |
| Hub background | 7128:9712 (fill #1a2238→#0a0d15 + stars 7128:9713) | Figma outdated — owner decision: flat dark like Login. `BackgroundWrapper` default (`palette.navy.screen` #0c0f1a); the `starfield` variant, `navy.starfieldTop` and `rr-starfield*.png` were removed | home-cta re-captured flat (2026-12-09) |
| Hub reset note 28 vs 40 below the CTAs | 7128:10037 | `resetNote.marginTop: spacing.s` | home-cta (reset +29 vs +27) |
| Tuning title 34pt high, message 51pt high, no Home | 7128:5315 | `paddingTop: round(verticalScale(85) − pad)`; message block `marginTop: spacing.l` (Figma block y=448 + 8 pad); `LogoHeader showHomeButton` (handoff §9: Home exits without deleting data) | tuning: title +26, status line −3 vs header +27 |
| Tuning icons duplicated in Mirror Moment loading | 7128:5624 / 7128:9561 | Icons + reduced-motion stagger extracted to `TuningIcons` (shared) | tuning (same layout), MM loading |
| Info icon art differs per screen | 7128:3809 / 7959:2278 / 7128:8142 | One `RRInfoIcon` (rr-info-icon.png, 24pt, paragraph-1 tint) on Landing, Today's Motif, Mirror Moment | entry, motif, MM |

**Not changed:** Today's Motif second paragraph ("Spiral suggests you may be working through change…", 7128:6081) and the SemiBold Italic tagline: the API returns one `why_text` and Inter SemiBold Italic is not bundled (see open question 2). Hub fail state 7128:10048: sessions are local-only; an unreadable store shows the entry screen so the user can still take the quiz. Left as an open question for Product; the unused `LANDING.fail*` strings are kept until it is answered.
**Body line break (tuning):** Figma breaks after "in a moment."; the app copy runs on. Not changed (copy is from strings.ts).


## Backgrounds + iPhone SE pass (2026-12-09)

**Background:** every RR screen and state (landing, quiz, tuning, Today's Motif, hub, Signature, Map, Mirror Moment, practice overlay, Practice Complete) renders inside the default `BackgroundWrapper`, exactly like `LoginScreen`. Row status for every background row: **Figma outdated — owner decision: flat dark like Login.** Verified on the iPhone 16 Pro: the screen fill samples #0c0f1a on Login and on every RR route. Guarded by `features/reflection-room/__tests__/rrFlatBackground.test.ts`.

**Scrolling:** every RR `BackgroundWrapper` now passes `scrollable`. The keyboard-dismiss `TouchableWithoutFeedback` (no RR screen has a text input) swallowed short drags: on the SE a column only ~60pt taller than the screen (quiz NEXT, hub RECALIBRATE) did not scroll.

**SE (3rd gen), text size Large** — all states checked for clipped text, reachable buttons and overlaps:

| State | Capture | Result |
| --- | --- | --- |
| hub | ![](reflection-room-entry/se-home-cta-rn.png) | fits to MIRROR MOMENT; reset note below the fold |
| hub, scrolled | ![](reflection-room-entry/se-home-cta-scrolled-rn.png) | footer note reachable by scroll (Recalibrate removed 2026-12-17) |
| Today's Motif | ![](reflection-room-entry/se-motif-rn.png) | tagline + Spiral description fit with no clipping; since A1 VIEW ECHO SIGNATURE sits below the fold |
| Today's Motif, scrolled | ![](reflection-room-entry/se-motif-cta-rn.png) | VIEW ECHO SIGNATURE reachable by scroll |
| Today's Motif info | ![](reflection-room-entry/se-motif-info-rn.png) | no clipping (re-captured 2026-12-13 after the scroll fix: fits, no scroll needed) |
| Today's Motif error | ![](reflection-room-entry/se-motif-error-rn.png) | fits |
| tuning (loading) | ![](reflection-room-entry/se-tuning-rn.png) | fits (captured mid-stagger: the 4th icon is still scaling in) |

## Checklist

- [x] Every state in scope has a Dev-Master link, `-figma.png` and `-rn.png`
- [x] Every Spec row marked pass (or accepted platform difference noted)
- [x] Compare images reviewed by eye for each state
- [x] Existing components reused; Code Connect present for `Button`
- [x] `npx eslint` clean on touched files (one existing `no-void` warning in Loading)
- [x] Behavior section confirmed with product (handoff V1.1 + PLAN.md decisions)

## Figma copy pass (A1, feat/rr-figma-copy, 2026-12-13)

Product ruled that Figma takes precedence over the handoff for the Reflection Room. Today's Motif now follows 7128:5771: the tagline (server `why_text`) styled Inter Medium Italic 16/24 as the SemiBold Italic stand-in, then the app-local Spiral description in Inter Regular 16/24, 24 under it. Motifs without a description show the tagline only.

Captured on iPhone 16 Pro (`motif`) and iPhone SE 3rd gen (`se-motif`, `se-motif-cta`) with the RR mock client (Spiral returns the Figma tagline). In `motif-compare` the copy, wrapping, font sizes and the 24pt gaps match Figma. The whole column sits about 12pt lower because the header is taller than Figma's, which was already the case before this pass.

## Shared state offset (A3a, feat/rr-figma-state-layouts, 2026-12-13)

The Today's Motif error's 180pt drop (7128:6408) moved to the shared `RR_STATE_TOP_GAP` in `components/layout.ts` (now also used by Echo Signature, Echo Map and Mirror Moment). It is rounded like `RR_HEADER_GAP` (P9), so it can differ by under 1pt. `motif-error` re-captured on the iPhone 16 Pro: identical to the previous capture by eye (compare 4.8%, status-bar and background differences as before).

## Info overlay scroll fix (fix/rr-info-overlay-scroll, 2026-12-13)

The shared `InfoOverlay` wrapped its card `ScrollView` in the tap-to-dismiss scrim `Pressable`, which took the touch responder, so long pages could not be scrolled. On the SE the Echo Map "WHAT IS INTENSITY?" footer was unreachable (pitfall P10). The scrim is now a sibling `Pressable` behind the card, and the card slot is a plain `View`. No style values changed. Full write-up and SE captures: [Echo Map report](reflection-room-echo-map.md#info-overlay-scroll-fix-fixrr-info-overlay-scroll-2026-12-13).

Re-captured after the fix with the mock client: `motif-info-rn.png` (iPhone 16 Pro) has the card unchanged versus the previous capture, and `se-motif-info-rn.png` (SE) fits without scrolling.

## Hub matches Figma (feat/rr-hub-figma-buttons, 2026-12-17)

**Devices:** iPhone 16 Pro (iOS 18.2) and iPhone SE 3rd gen (iOS 18.2) simulators, QA-TEMP route helper to open `ReflectionRoomCore` signed out (all reverted; `grep -r QA-TEMP` finds nothing). No motif session in QA, so the Spiral fallback motif shows.

| State | 16 Pro | SE |
| --- | --- | --- |
| hub | ![](reflection-room-entry/home-cta-rn.png) | ![](reflection-room-entry/se-home-cta-rn.png) |
| hub scrolled to footer | — (fits) | ![](reflection-room-entry/se-home-cta-scrolled-rn.png) |
| info overlay open | ![](reflection-room-entry/home-info-rn.png) | ![](reflection-room-entry/se-home-info-rn.png) |

- [x] Figma render refreshed (`home-cta-figma.png`, 7128:9712) and compared side by side (`home-cta-compare.png`).
- [x] ECHO SIGNATURE / ECHO MAP / MIRROR MOMENT buttons, motif not tappable, tap hint and RECALIBRATE removed.
- [x] Info icon pinned right of the two-line title; opens the Welcome to RR pages.
- [x] Footer copy exactly as Figma 7938:2883.
- [x] SE: all three buttons visible above the fold; the footer needs a short scroll.

## Motif opens Echo Signature (feat/rr-hub-motif-tap, 2026-12-17)

Figma's hub motif (7128:10043) has a prototype link to Echo Signature (7128:6439). The motif is now a `Pressable` that navigates to `ReflectionRoomEchoSignature`, the same route as the ECHO SIGNATURE button, which stays. It has `accessibilityRole="button"` and the label "Open Echo Signature". While pressed it dims to 0.7 opacity (`MOTIF_PRESSED_OPACITY`); at rest it has no style, so the hub looks the same as before. Figma has no pressed state for the motif, so the opacity is our choice.

**Device:** iPhone 16 Pro (iOS 18.2), signed out. For the capture, a temporary route edit opened `ReflectionRoomCore` and a temporary header edit showed the menu and home icons, as in earlier captures. Both edits are reverted and no code references remain. No motif session, so the Spiral fallback shows.

- [x] `home-cta-rn.png` re-captured. It matches the previous capture at rest, and `home-cta-compare.png` matches Figma except the known iOS status-bar offset.
- [x] On the device, tapping the motif (Maestro `tapOn id: rr-hub-motif`) opened the Echo Signature loading screen.
- [x] Unit tests: tapping the motif navigates to `ReflectionRoomEchoSignature`; it is a button labelled "Open Echo Signature"; it has opacity only while pressed.
- [x] SE not re-captured: nothing changes at rest, so the SE layout is the same.
