# Figma → RN render pitfalls

Every entry is a miss that shipped. Read before implementing; add to it when a
device comparison finds something new. Format: symptom → cause → fix → detection.

---

## P1 — Border / padding on `LinearGradient` {#p1}

**Symptom:** two borders, the inner one inset by exactly the horizontal padding;
text inside pushed down and clipped (Reflection Room quiz chips + NEXT button,
2026-12-06).

**Cause:** `react-native-linear-gradient` is a legacy view manager rendered via
the New Architecture interop layer (RN 0.80, new arch on). Box styles on it are
applied to both the wrapper and the native gradient view laid out inside the
padding.

**Fix:** border, padding and radius on a plain `View`/`Pressable`; gradient as a
background-only layer:

```tsx
<Pressable style={styles.chip}>                      {/* border, radius, padding, overflow:'hidden' */}
  <LinearGradient colors={…} style={StyleSheet.absoluteFill} pointerEvents="none" />
  <Text style={styles.label}>…</Text>
</Pressable>
```

`OptionsButton`, `Button` and `ProgressBar` already use this pattern.

**Detection:** ESLint `mc/no-gradient-box-styles` (error).

---

## P2 — Rebuilding a component that already exists

**Symptom:** screen-local copy of a chip/button/header drifts from the design
system (quiz chips hand-built while `OptionsButton` matched Figma 248:2655).

**Cause:** no Code Connect mapping → MCP returns generic divs → agent rebuilds.

**Fix:** Phase 3 of the skill — reuse, extend with a variant, add `.figma.tsx`.

**Detection:** the report's Component reuse table; review.

---

## P3 — Progress semantics guessed from one frame

**Symptom:** thumb at 25% on Q1 where Figma shows 0%.

**Cause:** code used `(currentIndex + 1) / total`; Figma's Q1 uses the
`Property 1 = 0%` variant, i.e. progress = answered / total.

**Fix:** pull every step's frame and read the progress variant per step; record
the formula in the report's Behavior section.

**Detection:** Phase 0 "every state" + Phase 5 comparison of each step.

---

## P4 — MCP asset export into `src/`

**Symptom:** tracked SVGs under `src/assets/pledge/` silently rewritten during a
design-context pull.

**Cause:** `get_design_context` writes every asset in the node to
`dirForAssetWrites`, overwriting same-named (hash) files.

**Fix:** export only to `design/.figma-export/` (gitignored, allowlisted);
`npm run figma:pull` enforces this and fails if `src/` changed.

**Detection:** `figma:pull` post-check of `git status -- src`.

---

## P5 — Comparing against an inner frame

**Symptom:** compare overlay doesn't line up; diffs are meaningless.

**Cause:** pulled the content frame (e.g. `7128:4160`, 345 wide) instead of the
device frame (`7128:3856`, 393×852).

**Fix:** always pull the full device frame for the reference render; pull inner
frames additionally if you need their spec.

**Note:** Dev-Master screen frames are drawn with **Android** system chrome
(status bar + 3-button nav bar). On an iOS capture the top ~50pt and bottom
~40pt will always differ — ignore those strips in the diff and judge the app
content between them. Header, progress, content and nav row should line up.

---

<!-- Template for new entries:
## Pn — <short name>
**Symptom:** … (screen, date)
**Cause:** …
**Fix:** …
**Detection:** lint rule / gate / review step
-->

## P6 — Italic font renders upright on iOS

**Symptom:** text set to `fontFamily: 'CormorantGaramond-Italic'` shows upright on device.
**Fix:** also set `fontStyle: 'italic'` (or spread a `semantic.typography.styles.*Italic` preset,
which already includes it). Applies to every italic face — Cormorant, Inter, Playfair.
**Enforced by:** ESLint `mc/italic-font-needs-style` (auto-fixable: `npx eslint --fix`).

## P7 — Capture shows stale state

**Symptom:** a simulator capture shows a state you didn't set (e.g. an option already selected).
**Cause:** the app relaunched before Metro picked up the edited start state.
**Fix:** wait ~3s after editing before relaunch, ~12s after launch before `qa:capture`, and
eyeball every `-rn.png` before trusting the compare numbers.


## P8 — ScrollView clips glows at its frame

**Symptom:** a hard-edged lighter band behind the quiz progress bar, and NEXT/FINISH's
glow cut flat at the bottom (Reflection Room quiz, 2026-12).
**Cause:** an RN `ScrollView` clips to its own frame, so a shadow/glow that reaches past the
first or last child is cut. The bottom edge also sits at the safe-area inset.
**Fix:** keep the glow inside the content (top padding at least the glow radius), and let the
ScrollView run to the screen bottom (`SafeAreaView edges={['top','left','right']}`) with the
inset added as content padding. Do not use `overflow: 'visible'` — scrolled content would
draw over the header.
**Detection:** brighten the capture (`magick … -level 0%,40%`) around every glow.

## P9 — Fractional layout collapses `adjustsFontSizeToFit`

**Symptom:** a one-line auto-fit title (PRACTICE COMPLETE) renders at ~5pt on iOS.
**Cause:** a fractional `paddingTop` above it (`40 - verticalScale(12)`); iOS auto-fit then
shrinks the text to almost nothing.
**Fix:** round layout constants (`Math.round`) and always give auto-fit text a
`minimumFontScale` (0.7) so it can only shrink a little.
**Detection:** device capture; pinned by `layout.test.ts` and the Practice Complete test.

## P10 — ScrollView inside a Pressable doesn't scroll (fixed card, short screen)

**Symptom:** on the iPhone SE the Echo Map info card "WHAT IS INTENSITY?" cut its footer
mid-sentence and swiping inside the card did nothing (1.1.3 simulator pass, 2026-12-13). On
the 16 Pro everything fit, so it never showed.
**Cause:** not the size. The card's `ScrollView` was correctly bounded (`flexShrink: 1` in a
`maxHeight` slot; the hierarchy showed a 470pt frame with 504pt of content). It sat inside the
tap-to-dismiss scrim `Pressable`, plus a no-op `Pressable onPress={() => {}}` around the card to
swallow card taps. That ancestor takes the touch responder, so the pan never becomes a scroll
(RN 0.80, new arch, iOS). With only the inner one removed, the swipe fired the scrim's onPress.
**Fix:** never wrap a scrollable card in a Pressable. Render the scrim as an `absoluteFill`
`Pressable` sibling *before* the card, and make the card a plain `View`. Touches on the card
then reach no Pressable, and touches outside hit the scrim:

```tsx
<View style={styles.scrim} accessibilityViewIsModal onAccessibilityEscape={onDismiss}>
  <Pressable style={StyleSheet.absoluteFill} onPress={onDismiss} accessible={false} />
  <View style={styles.cardSlot /* maxHeight */}>
    <Card style={{ flexShrink: 1 }}>
      <ScrollView style={{ flexGrow: 0, flexShrink: 1 }}>…</ScrollView>
      {/* pinned controls */}
    </Card>
  </View>
</View>
```

`LandingInfoOverlay` and `InfoOverlay` follow this. `MirrorGptInfoModal` and `UpgradePrompt`
still nest a swallow-tap Pressable. They have no ScrollView today, so switch them to this
pattern before adding one.
**Detection:** SE pass, swipe inside every overlay card. Unit test: walk the ScrollView's host
ancestors and assert none has `onPress` or responder handlers (`InfoOverlay.test.tsx`).
