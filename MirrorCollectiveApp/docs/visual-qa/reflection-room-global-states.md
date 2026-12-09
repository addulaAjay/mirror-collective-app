# Visual QA — Reflection Room global states and preferences (V1.1 F9)

**Slug:** `reflection-room-global-states`
**Code:** `src/features/reflection-room/components/PrivateModeMask.tsx`, `src/features/reflection-room/components/SignatureNoticeBanner.tsx` (offline + last-updated notices), and the state branches of `ReflectionRoomEchoSignatureScreen.tsx`, `ReflectionRoomEchoMapScreen.tsx`, `ReflectionRoomMirrorMomentScreen.tsx`
**Device:** iPhone 16 Pro simulator · 393×852pt · app on the rr-1.1 mock client, opened on the screen with `rr_qa_entry.py` (`QA_OFFLINE=empty|kept` makes the mock snapshot fetch fail with `network_error`; `QA_PRIVATE=1` turns the mock user's `private_mode` flag on). Every QA edit was reverted after each capture.

## Source (Dev-Master-File)

None of these states has its own Dev-Master frame (PLAN.md §6 designer list). Where a state reuses an existing layout, that frame is the reference.

| State | Figma link | Reference | App capture | Compare |
| --- | --- | --- | --- | --- |
| signature-offline-empty (no snapshot yet, network down) | https://www.figma.com/design/xn6MdQV0gGGeedaFtHWWCo/Dev-Master-File?node-id=7128-6806 (error layout; offline copy) | ![](reflection-room-global-states/signature-offline-empty-figma.png) | ![](reflection-room-global-states/signature-offline-empty-rn.png) | [compare](reflection-room-global-states/signature-offline-empty-compare.png) |
| signature-offline-kept (last snapshot kept, network down) | https://www.figma.com/design/xn6MdQV0gGGeedaFtHWWCo/Dev-Master-File?node-id=7128-6439 (cards layout; notice has no frame) | ![](reflection-room-global-states/signature-offline-kept-figma.png) | ![](reflection-room-global-states/signature-offline-kept-rn.png) | [compare](reflection-room-global-states/signature-offline-kept-compare.png) |
| signature-stale (stale + last-updated time) | https://www.figma.com/design/xn6MdQV0gGGeedaFtHWWCo/Dev-Master-File?node-id=7128-7137 (message layout; handoff copy) | ![](reflection-room-global-states/signature-stale-figma.png) | ![](reflection-room-global-states/signature-stale-rn.png) | [compare](reflection-room-global-states/signature-stale-compare.png) |
| signature-no-evidence (Open Mirror Chat) | https://www.figma.com/design/xn6MdQV0gGGeedaFtHWWCo/Dev-Master-File?node-id=7128-7137 (message layout; handoff copy) | ![](reflection-room-global-states/signature-no-evidence-figma.png) | ![](reflection-room-global-states/signature-no-evidence-rn.png) | [compare](reflection-room-global-states/signature-no-evidence-compare.png) |
| signature-analysis-pending (processing + Retry, snapshot kept) | no Figma frame yet | — | ![](reflection-room-global-states/signature-analysis-pending-rn.png) | — |
| signature-private-masked | no Figma frame yet | — | ![](reflection-room-global-states/signature-private-masked-rn.png) | — |
| map-offline-kept | no Figma frame yet (map 7128:2411 + notice) | — | ![](reflection-room-global-states/map-offline-kept-rn.png) | — |
| map-stale | no Figma frame yet (message layout) | — | ![](reflection-room-global-states/map-stale-rn.png) | — |
| map-private-masked | no Figma frame yet | — | ![](reflection-room-global-states/map-private-masked-rn.png) | — |
| moment-offline-empty | https://www.figma.com/design/xn6MdQV0gGGeedaFtHWWCo/Dev-Master-File?node-id=7128-8894 (error layout; offline copy) | ![](reflection-room-global-states/moment-offline-empty-figma.png) | ![](reflection-room-global-states/moment-offline-empty-rn.png) | [compare](reflection-room-global-states/moment-offline-empty-compare.png) |
| moment-stale | no Figma frame yet (message layout) | — | ![](reflection-room-global-states/moment-stale-rn.png) | — |
| moment-private-masked | no Figma frame yet | — | ![](reflection-room-global-states/moment-private-masked-rn.png) | — |

Regression captures re-taken on the screens' own reports after these changes (no visual change expected): `reflection-room-echo-signature/one-card-rn.png`, `reflection-room-echo-map/six-families-rn.png`, `reflection-room-mirror-moment/unselected-rn.png`, `reflection-room-entry/tuning-rn.png` (loading stagger now waits for the reduced-motion answer; icons end fully visible).

## Behavior

From handoff V1.1 §7 and §14 and `docs/reflection-room-v1_1/PLAN.md` §2. The handoff wins where Figma differs.

- **No accepted evidence:** "Your map is taking shape. Share a reflection to begin noticing patterns." with OPEN MIRROR CHAT (opens chat, sends nothing). Same on Signature, Map and Moment.
- **Stale:** "Share a new reflection to refresh your map." with OPEN MIRROR CHAT, and under it "Last updated <observed_through>." in device locale. No Retry: only new evidence refreshes a stale map.
- **Analysis pending / failed:** unchanged from F5–F7 (processing notice with spinner, as-of time and Retry; polled 5s/10s/20s; with no loops, the loading or error layout, never an empty result).
- **Offline (snapshot network failure, §14):** the rr-1.1 client now maps BaseApiService's `NetworkError` to `network_error` (before, it became `unknown`, so offline was not distinguishable). With a held snapshot, the screen keeps it and shows "You're offline. Showing your last saved patterns." + "Showing patterns as of <observed_through>." + Retry, so a kept view never looks newly analysed. With no snapshot yet: RESULTS NOT AVAILABLE, "You're offline. Check your connection and try again." and TRY AGAIN. A request timeout is still the generic refresh failure (not "offline").
- **Store emptied while a screen is up** (session end): the screen that fetches on mount refetches instead of sitting on "loading" with nothing in flight (PLAN.md §9 follow-up "Idle store after clear()").
- **Preferences:** the user's flags come from `GET /api/me/preferences` (`reduced_motion`, `private_mode`, `no_breathwork`), read once per signed-in session into one PreferencesStore and cleared on sign-out with the rest of the Reflection Room data. A change made elsewhere shows up after the next sign-in. Until the flags arrive, and if reading them fails, Private Mode is treated as **on** (the screen shows the mask; fails closed) and motion as off; the quiz loading icons wait at most 300 ms for the motion answer, then appear without animation.
- **Reduced motion:** on when the user flag OR the OS Reduce Motion setting is on. Until both answers are known, motion stays off. The Map's 10s pulse and the quiz loading stagger honour it.
- **Private Mode (§14 "Mask specifics until Reveal"):** with `private_mode` on, Signature cards, Map orbits (and their detail overlay) and Moment options (and an open practice) are replaced by PRIVATE MODE / "Your patterns are hidden while Private Mode is on." / REVEAL. Reveal lasts until the screen loses focus or the app goes to the background or inactive (app switcher); every visit starts masked. State messages (no evidence, stale, errors) name no patterns and are not masked. Reveal on Signature and Moment sends the backend's reveal beacon (`POST /api/me/private-mode/reveal`, surface only); the backend has no Map surface, so the Map sends none. A practice run hidden by the mask is kept and shows again after Reveal. **For Product:** 'inactive' also covers Control Center, the notification shade and Face ID sheets, so pulling one down mid-practice hides the practice; after Reveal the same practice and the helpful answer come back (only the scroll position resets). After a failed preferences read, Reveal shows the screen and retries the read.

## Spec (acceptance test)

| Element | Property | Figma | Token / component | App | Pass |
| --- | --- | --- | --- | --- | --- |
| Offline error (no snapshot) | header · body · TRY AGAIN, 40 gap | 7128:6806 / 7128:8894 | screens' `StateBlock` / `MomentStateBlock` | same layout, offline body | ✓ |
| Offline notice (kept) | message · as-of line · Retry link | none | `SignatureNoticeBanner` (`gold.DEFAULT` Body S; `gold.subtlest` Body XS italic; `Button link S`) | matches the existing refresh-failed notice | designer list |
| Stale last-updated | Body XS italic, paragraph-2, under the CTA | none | `SignatureNoticeBanner` `asOf` style | under OPEN MIRROR CHAT | designer list |
| Private mask | Heading M 28/32 glow · Body S 16/24 · primary L REVEAL, 40 gap | none | `PrivateModeMask` (`fontSize['2xl']`, `lineHeight.xl`, `textShadow.glow`, `spacing.xxxl`, `Button primary L`) | same rhythm as the state blocks | designer list |
| Message layouts | header 28/32 glow · body 16/24 · CTA | 7128:7137 | unchanged from F5 | matches | ✓ |

**Accepted platform difference:** Figma frames use the Android status bar, so iOS content sits about 25–50pt lower; this is most of the 4–9% compare mismatch. The cards compare uses a three-card reference against a one-card offline capture (layout check only).

## Component reuse

| Figma instance | RN component | Code Connect | Notes |
| --- | --- | --- | --- |
| Component 5 (glass text button) | `Button` primary L (REVEAL, TRY AGAIN) | `Button.figma.tsx` | |
| Notice | `SignatureNoticeBanner` | — | Extended with `offline` and `stale` kinds instead of a second banner |
| Private mask | `PrivateModeMask` (new) | — | No library component; one block shared by three screens |

## Token gaps

None new. All styles use existing tokens.

## Designer list (no Dev-Master frame yet)

- Offline notice over a kept snapshot, and the offline no-snapshot error copy.
- Stale "Last updated …" line placement.
- Private Mode mask on Signature, Map and Moment (copy is a placeholder pending Product).

## Pitfalls checked (references/pitfalls.md)

- **P1:** no gradient boxes added; buttons use `Button`.
- **P2:** `Button`, `SignatureNoticeBanner` and the existing state blocks are reused.
- **P5:** references are full 393×852 device frames.
- **P6:** the as-of and last-updated lines set `fontStyle: 'italic'`.
- **P7:** every state was relaunched and captured 16s after launch (7s for the loading screen with 12s mock latency) and checked by eye.

## Checklist

- [x] Every state in scope has a Dev-Master link, `-figma.png` and `-rn.png` (states with no frame are listed above with captures)
- [x] Every Spec row marked pass (or accepted platform difference / designer list noted)
- [x] Compare images reviewed by eye for each state
- [x] Existing components reused; Code Connect present for each (`Button`)
- [x] `npx eslint` clean on touched files
- [x] Behavior section confirmed with design/product (handoff V1.1 + PLAN.md §2 decisions)
