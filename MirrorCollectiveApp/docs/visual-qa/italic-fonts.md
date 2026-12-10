# Visual QA — Italic fonts render upright on iOS (pitfall P6)

**Slug:** `italic-fonts`
**Code:** 21 files (every style with an italic `fontFamily` and no `fontStyle`), listed below
**Device:** iPhone 16 Pro simulator (iOS 18.2) · 393×852pt

## What changed

On iOS a style that names an italic font (`fontFamily.headingItalic`, `'CormorantGaramond-Italic'`,
`fontFamily.bodyItalic`, …) without `fontStyle: 'italic'` draws the upright face. This adds
`fontStyle: 'italic'` to all 30 such styles and a lint rule, `mc/italic-font-needs-style`
(auto-fixable), so new ones can't land. The diff is only the added `fontStyle` lines plus the
`@visual-qa` tag; no other styling changed.

The theme presets in `src/theme/semantic.ts` already set `fontStyle`, so styles that spread them were
not affected.

## Source (Dev-Master-File)

The Welcome card stands in for all 21 files: it uses both affected fonts (Cormorant heading italic
and Inter body italic).

| State | Figma link | Reference | App (before fix) | App (after fix) |
| --- | --- | --- | --- | --- |
| welcome-card | https://www.figma.com/design/xn6MdQV0gGGeedaFtHWWCo/Dev-Master-File?node-id=7128-9701 | ![](italic-fonts/welcome-card-figma.png) | ![](italic-fonts/welcome-card-before-fix.png) | ![](italic-fonts/welcome-card-rn.png) |

## Spec (acceptance test)

| Element | Property | Figma | Token | App before | App after | Pass |
| --- | --- | --- | --- | --- | --- | --- |
| Card subtitle | style | Cormorant italic | `fontFamily.headingItalic` + `fontStyle` | upright | italic | ✅ |
| "Change starts here." | style | Inter italic | `fontFamily.bodyItalic` + `fontStyle` | upright | italic | ✅ |

## Out of scope (pre-existing, not changed here)

Seen on the Welcome card while capturing; each needs its own pass through the skill:

- Card copy differs: app page 1 says "Catch the Pattern." / "Notice the feeling…"; Figma `Welcome to RR1` says "A quick check-in with yourself." / "You'll answer four simple questions…".
- Close button sits outside the card in the app; Figma puts it inside the top-right corner.
- Card fill and glow: Figma is a lighter grey card with a gold outer glow; the app card is navy without a glow.
- Arrow: Figma centres it under the copy; the app aligns it right.

## Files

`MirrorGptInfoModal`, `ChatInput`, `EchoSignatureCard`, `InfoOverlay`, `LoopOverlay`,
`PracticeOverlay`, `AboutScreen`, `AddStorageScreen`, `AppVideoScreen`, `FAQScreen`,
`MirrorChatScreen`, `MySubscriptionScreen`, `NavigationMenuScreen`, `StartFreeTrialScreen`,
`CreateEchoScreen`, `ManageRecipientScreen`, `NewEchoComposeScreen`, `NewEchoVaultScreen`,
`ReflectionRoomEchoMapScreen`, `ReflectionRoomLandingScreen`, `ReflectionRoomWelcomeScreen` (since removed).

## Token gaps

None.
