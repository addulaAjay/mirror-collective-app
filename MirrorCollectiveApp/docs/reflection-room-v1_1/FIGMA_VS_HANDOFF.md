# Reflection Room V1.1: Figma vs handoff review

**For:** Product and Design
**Date:** 2026-12-09
**Updated:** 2026-12-13 (Product: Figma takes precedence; A1 done: a-1..a-4, #7, #19; A2 done: #9, #11, #12, #13, #14; A3a done: #3, #15, #17; A3b done: #16). Earlier: 2026-12-09 (Echo Map six fixed circles, legend removed: #1, #2, #4, #21)
**Sources:** Figma Dev-Master file `xn6MdQV0gGGeedaFtHWWCo`, Reflection Room page `7128:1706` (visual source of truth); V1.1 handoff `reflection-room-v1_1-handoff.md` (requirements source); app plan `docs/reflection-room-v1_1/PLAN.md`.

**Rule the app follows:** Figma takes precedence (Product, 2026-12-13). The handoff fills gaps where Figma has no frame. Standing exceptions are the flat dark backgrounds (#18) and the Echo Map six circles with no legend (#1, #4, #21), which already match Figma.

**Status:** done in A1 (`feat/rr-figma-copy`): a-1..a-4, #7 and #19. Done in A2 (`feat/rr-figma-practice-flow`): #9, #11, #12 (app side), #13 and #14. Done in A3a (`feat/rr-figma-state-layouts`): #3, #15 and #17. Done in A3b (`feat/rr-figma-hub-fail`): #16. #12's practice step wording and the Figma `why_text` taglines (#7) come from the backend B1 PR. No change: #2, #5, #6, #8, #10, #18, #20, #1/#4/#21. The text below records what each row said before the ruling. Rows not yet done still describe the current app.

Handoff rules referred to most often:

- **§5 / §8:** patterns change only from evidence (what the user writes). A quiz retake, a screen view, a helpfulness vote or a practice completion cannot change pattern strength or trend directly.
- **§9 (Echo Map):** distance from YOU = current intensity; colour = trend (rising amber, steady lavender, softening aqua, Building history grey). The six families are overwhelm, pressure, agency, transition, grief and self-silencing.
- **§12:** practice durations are estimates; do not claim each practice lasts exactly two minutes; keep the catalog wording.
- **§14:** no improvement claims; never claim the user is calm or that a pattern improved without evidence.

## a) Info popup copy: handoff vs Figma

**Status: done (A1, 2026-12-13).** All four cards now show the Figma copy verbatim, with double spaces normalised. The "App (handoff-approved)" rows below are the old app text. Risks for Product sign-off: a-1 "As it softens, it moves outward" can be visibly false, because the map places patterns by intensity. With a-2, nothing explains the trend colours or grey Building history. a-4 says a Mirror Moment "updates your Reflection Room", but patterns still change only from chat.

Cards not listed here already match Figma, or only their layout changed: Today's Motif, Echo Signature 1 and 2, Echo Map 3 (Intensity), Mirror Moment 2 and the Landing info card.

### Echo Map info 1 (Figma 7128:2361)

| | Text |
| --- | --- |
| Figma | "The Echo Map shows how your inner patterns move over time — stress, clarity, grief, confidence, pressure. The closer a pattern is to you, the more it’s influencing your mood, energy, and decisions right now. As it softens, it moves outward. This isn’t a score. It’s awareness — made visible." |
| App (handoff-approved) | "The Echo Map shows the patterns that are showing up in your reflections right now — overwhelm, pressure, agency, transition, grief and self-silencing. Each pattern sits closer to YOU the stronger it is right now. This isn’t a score. It’s awareness, made visible." |
| What differs | The list of patterns; "As it softens, it moves outward" is removed. The footer is the same. |
| Why | The handoff has six families. Stress, clarity and confidence are not families. Distance shows current intensity only (§9), and a high-intensity pattern can still be softening, so "as it softens it moves outward" mixes trend and distance and would be wrong on screen. |

### Echo Map info 2 (Figma 7128:2369)

| | Text |
| --- | --- |
| Figma | Subhead "Distance = influence". "Near YOU: Actively shaping how you feel, think, or react right now." / "Middle orbit: Still present, but no longer in control." / "Outer orbit: Easing. Less pull. Integration happening." Footer "Patterns move as you do. Small shifts add up. This map isn’t you — it reflects what you’re working through." |
| App (handoff-approved) | Subhead "Distance = strength right now". "Closer to YOU: stronger right now." / "Further out: present, with less strength right now." / "Colour shows the trend: rising, steady or softening. Grey means Building history — not enough reflections yet to show a trend." Footer "Patterns change as you do. This map isn’t you — it reflects what you’re working through." |
| What differs | Subhead; three fixed orbits become two continuous descriptions; a new colour line; "Small shifts add up" is removed. |
| Why | "No longer in control", "Easing… Integration happening" and "Small shifts add up" are improvement claims (§14). There are no fixed middle or outer orbits: distance is continuous intensity (§9). Figma never explains that colour shows the trend or that grey means Building history, and the map cannot be read without that. |

### Mirror Moment info 1 (Figma 7128:8835)

| | Text |
| --- | --- |
| Figma | "A Mirror Moment is a 2-minute reset … this is where you shift them … Small moments like this are what create real change." |
| App (handoff-approved) | "A Mirror Moment is a short reset … this is where you respond to them … Small moments like this add up." |
| What differs | "2-minute" becomes "short"; "shift them" becomes "respond to them"; "create real change" becomes "add up". |
| Why | Practice durations vary and are estimates (§12). A practice does not change patterns (§5, §8). "Create real change" is an improvement claim (§14). |

### Mirror Moment info 3 (Figma 7128:8853)

| | Text |
| --- | --- |
| Figma | "Each Mirror Moment gently updates your Reflection Room — helping you see what’s shifting over time, not just how you feel right now." |
| App (handoff-approved) | "Your practice is saved. Your patterns change only from what you share in your own words, so finishing a practice never changes them by itself." |
| What differs | The whole card. |
| Why | The Figma text directly contradicts §5: "A quiz retake, a screen view, a helpfulness vote and a practice completion cannot directly change them." See also §2 stage 6 and §13. |

**Decision (Product, 2026-12-13):** Figma wins. Done in A1.

## b) Other contradictions

| # | Topic | Figma | Handoff | App today | Recommendation | Decision needed |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | Echo Map encoding | 7128:2411: nodes in fixed slots with Border/Subtle borders; six circles around YOU (r 56/72/88 lavender, amber, aqua 2pt; r 104/120/136 grey 1pt) that belong to no family. | §9: distance from YOU = intensity (inner/outer radius bounds); colour = trend; grey = Building history. | **Owner decision (2026-12-09):** Figma's six circles are drawn as static rings in Figma's fixed colours and widths. Each pattern attaches to one circle chosen by intensity: r = 136 − intensity × (136 − 56), snapped to the nearest circle (exact ties go inward), so the strongest pattern is innermost. Nodes stay in Figma's slots, joined to their circle by a 0.5pt connector in the trend colour (dashed for Building history). The per-pattern trend rings are gone; trend shows on the node edge (trend colour at 60%), halo, connector and detail overlay. Where a circle passes under a node (r ≥ 104 at the Overwhelm and Pressure slots, r 136 at Grief and Self-silencing) the connector has zero length, so that attachment is not visible. | Keep (owner decision). | Design (Aneesha, radius bounds per §9): confirm the 56–136 band and what a pattern attached to a circle under its node should look like. See #21 for the colour conflict. |
| 2 | Echo Map: equal intensities | Not covered. | §9 (distance = intensity). | Families with the same intensity attach to the same circle (allowed by the handoff); each keeps its own connector, node edge and halo colour. Snapping also groups close intensities (e.g. 0.70 and 0.75 both on r 72). | Accept. | None. |
| 3 | Echo Map loading icon order | 7128:3134 orders the icons differently from 7128:2411 (feather upper-left, spiral top, flame upper-right, trend arrow lower-left, droplet bottom, candle lower-right). Icons look dimmer. | §9: a family should keep a stable position. | **Done (A3a, 2026-12-13).** Loading follows 7128:3134: "YOUR ECHO MAP IS LOADING..." in the title position with no Back · title · info row and no subhead; six 1pt amber rings (#c59d5f, `palette.gold.dark`, full strength; Figma draws all six, Ø272 down to Ø112); icons at 50% in the 3134 slots, from the skeleton's own slot table (`SKELETON_SLOT`; `FAMILY_SLOT` unchanged); each 0.5pt amber connector with dot ends leaves from its own ring as in 3134 (Lines 15–20), replacing the single `SKELETON_CONNECTOR_CIRCLE`. Risk for sign-off: the icons jump to other positions when the data arrives. | Figma takes precedence. | None. |
| 4 | Echo Map legend and footer | No legend; footer "This is a mirror, not a label." (7128:2793, Heading XS Italic 20/24). | §9: "Always show a text legend"; colour = trend must be explained; grey = Building history. | **Owner decision (2026-12-09): legend removed to match Figma**, against §9. The four-swatch row and both key lines ("Closer to YOU = stronger right now", "Colour shows the trend, not how strong it is") are gone; Figma's footer sits 16pt under the field in Figma's style. Trend and Building history are still explained in the info popup (page 2), and each node's screen-reader label still carries family, trend and intensity. | Keep (owner decision). | **Product sign-off needed:** dropping the always-visible legend contradicts §9. |
| 5 | Hub reset note | 7938:2883: "Your Reflection Room results will be reset every 24 hours. You can retake the Reflection Room quiz to arrive at a new set of results depending on your emotional state." | §8: the quiz neither seeds pattern scores nor resets their history; only the motif session expires after 24h; a retake changes the motif only. §2 stage 6, §14: patterns change only from evidence. | Shows the Figma copy verbatim (`LANDING.resetNote`). **Not yet changed.** | Use e.g. "Your motif refreshes every 24 hours. Recalibrate any time to retake the quiz for a new motif. Your patterns come from what you share." | Product (Aneesha): approve the new copy; then the app and 7938:2883 are updated. |
| 6 | Quiz Q3 options | 7128:4545 shows 6 symbols (burst, blocks, mirror, compass, feather, spiral). | §8: Q3 has 11 options (adds waves, pyramid, tear, brick, sprout); "Accept all 11 specified Q3 options". | Shows the 6 Figma symbols, so 5 motifs can never be a Q3 answer (they are reachable only through other answers). | Ask for an 11-option layout (e.g. a scrollable 3-column grid of 88pt circles). Keep 6 until then. | Design: 11-option Q3 frame. Product: confirm 11 is still required. |
| 7 | Today's Motif copy | 7128:5771: bold-italic tagline "Growth isn't linear. Each return brings deeper understanding." plus a second paragraph "Spiral suggests you may be working through change, growth, or something you're still integrating." | §9: show the motif and its R15 one-line meaning; §8: use the concise R15 one-liners. | **Done (A1, 2026-12-13).** The tagline is the server `why_text` (the Figma taglines arrive with backend B1), shown in Inter Medium Italic 16/24 because SemiBold Italic is not bundled. The second paragraph is app-local (`TODAYS_MOTIF.description`, Spiral only), Inter 16/24, 24 under the tagline. | Figma takes precedence. | Product: supply the second paragraph for the other 10 motifs. |
| 8 | Landing tagline | 7128:3505: "Where awareness turns into real change. Small moments. Real change. Over time." | §14 forbids announcing improvement without evidence. This is brand copy, not a claim about the user, so the risk is low. | Shows the Figma copy. | Keep, but flag. | Product: keep, or soften to e.g. "Small moments. Over time." |
| 9 | Mirror Moment CONTINUE | 7869:4467 has no CONTINUE; 7128:7808 shows CONTINUE enabled with nothing selected. | §9: select an option, then Continue fetches its practice; Continue is disabled until a selection. | **Done (A2, 2026-12-13); changed 2026-12-17 (Product feedback).** Tapping an option opens its practice right away; DONE records the completion and stays on Mirror Moment; practices repeat without limit. CONTINUE (and the divider above it) is hidden until a practice was completed this visit, then opens Practice Complete; on the iPhone SE the screen scrolls it into view. | Figma takes precedence; flow per Product 2026-12-17. | None. |
| 10 | Mirror Moment option labels | Static labels "EASE PRESSURE / EASE OVERWHELM / SOFTEN GRIEF". | §10: label = family + trend lookup (e.g. Pressure steady = "Reclaim Balance"); first-observed labels from §7; only available families (§14: no placeholder third option). | Data-driven labels, 1–3 options. | Follow the handoff (done). Treat Figma labels as examples. | None (Design: note that labels are examples). |
| 11 | Practice overlay title and duration | 7128:8861 / 8871 / 8880: header "TWO MINUTE PRACTICE"; the action label ("Ease Overwhelm") as the practice name. | §12: show the catalog title (e.g. "Steady your pace"); durations are estimates. §9: show title, instructions and Done/Close. | **Done (A2, 2026-12-13).** Header "TWO MINUTE PRACTICE"; title = the chosen option's action label in title case, captured when the option is tapped (catalog title only if missing); no duration line. Risk for sign-off: practices last 45–90s. | Figma takes precedence. | Design: 7128:8880 does not underline the title while 8861/8871 do; the app underlines. Confirm. |
| 12 | Practice step wording | 7128:8871: "Inhale 4 -- Hold 4 / Exhale 4 -- Hold 4". | §12: keep catalog wording ("Inhale 4 • Hold 4; Exhale 4 • Hold 4; Repeat twice"). | **Done (B1 + A2, 2026-12-13).** Figma wording from the backend catalog, shown verbatim; each step's screen-reader label reads "--" as a comma. | Figma takes precedence. | None. |
| 13 | Practice overlay controls | Only DONE; no close (×), no feedback. | §9: "Done/Close"; cancelling returns without completion. §13: completion carries helpful true/false/null, plus a feedback route. | **Done (A2, 2026-12-13).** DONE only; × and the helpful row removed; completions send `helpful: null` and the app no longer calls the feedback route (backend route kept). Invisible cancels: scrim tap outside the card, VoiceOver escape gesture, Android back; all blocked while saving. Risks for sign-off: no visible way out except DONE; no helpful votes, so practice ranking stops personalising. | Figma takes precedence. | None. |
| 14 | Practice Complete copy and buttons | 7128:8153: "Nice. You noticed it. You shifted it. The more you notice, the easier it gets to choose differently." + "GO TO REFLECTION ROOM" only. | §9, §14: "Practice saved. One small step taken."; do not announce improvement; Back to Reflection Room and Back Home both available. | **Done (A2, 2026-12-13).** Figma body and one GO TO REFLECTION ROOM (label 24pt, one line on SE); BACK HOME link removed (Home stays in the header). Risk for sign-off: "You shifted it" though patterns change only from chat. | Figma takes precedence. | None. |
| 15 | Empty / stale / no-active / pending states | No Mirror Moment or Map frames. Signature "None found" (7128:7137) says "All quiet for now." + GO HOME, which is a calm claim. | §7, §14: "Your map is taking shape…" + Open Mirror Chat; stale "Share a new reflection to refresh your map."; "No strong patterns to show from your recent reflections."; never claim calm. | **Done (A3a, 2026-12-13).** Echo Signature none-found follows 7128:7137: NO LOOPS FOUND / "All quiet for now." (`ECHO_SIGNATURE.noneFoundBody`) / GO HOME to Home (`TalkToMirror`), set per message in the screen's `MESSAGE_COPY`. Echo Map and Mirror Moment have no frame, so their no-active state keeps the handoff line and OPEN MIRROR CHAT. No evidence and stale keep the handoff copy everywhere. `copy.test.ts` allows "quiet" only in that one Signature string. | Figma takes precedence (Signature); handoff where Figma has no frame. | Design: frames for the Map and Moment empty states. |
| 16 | Hub fail state | 7128:10048: RESULTS NOT AVAILABLE / "We couldn't load your reflection room right now." / TRY AGAIN. | PLAN F3 lists the fail state in scope; the room is resolved from a local motif session. | **Done (A3b, 2026-12-13).** When the local motif-session read fails (unreadable storage), the landing shows 7128:10048 once: header with Home, RESULTS NOT AVAILABLE (header role) 110 below the header (`RR_FAIL_TOP_GAP`), the landing archway (shared `LandingArt`), the body line and TRY AGAIN (`Button` primary L, labelled "Try loading again", disabled while retrying). TRY AGAIN re-reads the session: a valid one opens the room, none shows entry; a second failure falls back to the entry screen (no retry loop). Background stays flat dark (owner decision). On the iPhone SE the archway shrinks so TRY AGAIN is above the fold. | Figma takes precedence. | None. |
| 17 | State layouts (Signature, Map, Mirror Moment) | 7128:9225 / 7128:8894 / 7128:6806 / 7128:7137 / 7128:2795: no Back/title row; message 180pt below the header. 7128:7468 (Signature loading) puts its heading 85pt below the header; 7128:3134 (Map loading) puts it in the title position. | §9: Home/Back must always be available. | **Done (A3a, 2026-12-13).** Loading, error and none-found on all three screens drop the Back · title · info row (and the subhead); the heading starts where Figma puts it: `RR_STATE_TOP_GAP` (180 − LogoHeader pad) for messages and Mirror Moment loading, `RR_LOADING_TOP_GAP` (85) for Signature loading, `RR_HEADER_GAP` for Map loading (`components/layout.ts`; Today's Motif error uses the same 180 constant). **Deliberate exception:** the states with no frame that share those components (stale, no evidence, no active on Map/Moment, pending analysis, offline, analysis error) go rowless too. Screens with data keep the row. Each loading block keeps a screen-reader heading in a polite live region; every message heading has the header role. The screens still scroll; on the iPhone SE (3rd gen) TRY AGAIN, GO HOME and OPEN MIRROR CHAT are all above the fold. **Risk for sign-off:** on these states Back and the info icon are not reachable; only Home (header) and swipe-back remain. | Figma takes precedence. | Product: sign off the navigation risk. |
| 18 | Backgrounds (every RR screen) | Navy gradient #1a2238 → #0a0d15 with a starfield on the hub, Mirror Moment, Practice Complete and other RR frames. | — | Flat #0c0f1a (`BackgroundWrapper` default, `palette.navy.screen`), same as Login and onboarding, on every RR screen. The `starfield` variant and its assets were removed. | Owner decision (2026-12-09): the RR gradient/starfield frames are outdated. Background differences against Figma are not mismatches. | Design: update the RR frames to the flat Login background. |
| 19 | Echo Signature loading body copy | 7128:7468: "Your reflection is taking shape." plus "You’ll enter your Reflection Room in a moment. This is where the Mirror begins to understand your patterns more clearly." | On Echo Signature the user is already inside the Reflection Room; §14: no claims about the user without evidence. The second paragraph is copied from the quiz Loading frame. | **Done (A1, 2026-12-13).** Shows both paragraphs; the second reuses `QUIZ_TUNING.body`. The pending-analysis variant keeps one line. | Figma takes precedence. | None. |
| 20 | Echo Signature Building-history card | No frame. 7128:6439 shows only Rising (#c59d5f), Steady (#b18df3) and Softening (#55d2de) cards; info page 2 (7128:10402) explains only Amber, Aqua and Lavender. | §7 / §9: a null trend shows "Building history" in neutral grey, never as a fourth trend; the colour encoding must be explained. | Grey accent (#a3b3cc, Border/Subtle) and "- Building history" label. Users can see grey cards that the info never explains. | Keep the grey card; add a fourth bullet to info page 2, e.g. "• Grey – Building history: not enough reflections yet to show a direction". | Design: a Signature Building-history card frame and the fourth bullet on 7128:10402. Product: approve the bullet copy. |
| 21 | Echo Map circle colours vs trend colours | 7128:2749–2754: fixed ring colours (lavender r56, amber r72, aqua r88, grey r104–136). | §9: colour = trend only. | **Owner decision (2026-12-09): Figma's fixed ring colours.** A circle's colour does not encode trend, so a pattern can sit on a circle whose colour does not match its trend (e.g. a Softening pattern on the amber r72 circle). | Keep (owner decision). | **Product sign-off needed.** Risk: the circle colours are the same lavender / amber / aqua as the trend colours, so users may read a circle's colour as the trend of the pattern attached to it. Mitigations to consider: neutral circles, or trend-only colour on the connector and node. |

## c) States with no Figma frame

The app builds these from the handoff and the shared visual system. Each needs a frame (or a "fine as built") from Design.

- **Recalibrate** (handoff §9 / §8 voluntary retake): the hub RECALIBRATE link, below the fold on iPhone 16 Pro.
- **Unframed states, rowless (A3a):** stale, no evidence, pending analysis, analysis error, offline, and no active on Map/Moment have no frame. They share the framed loading/error/none-found components, so since A3a they also drop the Back · title · info row and sit where the framed state does (deliberate exception, #17). Copy, fonts and the 40pt gaps match 7128:7112 / 7128:7443.
- **Echo Signature:** analysis-pending banner ("We’re still reading your latest reflection." + "Showing patterns as of …" + Retry), offline notice, Private Mode mask, and the Building-history card (#20).
- Quiz Q1–Q4 selected option (filled glass chip with glow; selected Q3 circle).
- Quiz NEXT/FINISH disabled (dimmed until a choice).
- Loading reduced-motion state (icons shown at once).
- Today's Motif for motifs other than Spiral (variants 7128:1962–7128:2326 exist, but the mock always returns Spiral).
- Echo Map: 1-family and 3-family maps, Building history (grey dashed connector), analysis pending, insufficient evidence, Private Mode mask.
- Mirror Moment: selected option highlight; CONTINUE disabled; recommending/in-flight; outcome messages (cooldown "This practice is resting until…", no eligible practice, stale snapshot, generic failure); insufficient evidence, no active, stale, analysis pending and offline-kept states; Private Mode mask (PRIVATE MODE / REVEAL).
- Practice overlay: close (×), "Was this helpful?" row and its selected state, "About N minute(s)" duration line, saving/disabled Close, and the completion-failed retry message.
- Practice Complete BACK HOME link.
- Landing pre-resolution frame (blank until the session check finishes).

## Small-screen (iPhone SE) fixes

Checked on the iPhone SE (3rd gen) at text size Large, and at the largest accessibility size where noted. Figma has no SE frames; these are app fixes, not contradictions.

- **Landing:** the title row had a fixed 64pt (scaled to 50pt) height, so "REFLECTION ROOM" was laid out as one clipped line ("REFLECTION ROO"), and START sat below the fold. Now the row has a minimum height, the archway shrinks by exactly the column's overflow (`landingFit.ts`, floor 160pt) and gaps tighten on short screens, so START is on screen; below the floor (accessibility sizes) the page scrolls.
- **Scrolling:** every RR screen's `BackgroundWrapper` is `scrollable`. The keyboard-dismiss touchable swallowed short drags, so a column only ~60pt taller than the screen (quiz NEXT/FINISH, hub RECALIBRATE) did not scroll.
- **Titles and headings** pass `maxFontSizeMultiplier`, so "ECHO MAP" / "ECHO SIGNATURE" wrap by word at the largest text size instead of breaking mid-word.
- **State layouts (A3a):** with the title row gone, the message states start 180pt below the header as in Figma. On the SE, TRY AGAIN, GO HOME and OPEN MIRROR CHAT (with the stale "Last updated" line) are still above the fold on all three screens; the Map loading skeleton's bottom node meets the fold (nothing to tap; the screen scrolls). Captures: `se-loading`, `se-error`, `se-none-found`, `se-stale`, `se-empty`.
- **Echo Signature cards:** every "FAMILY - Trend" heading fits on one line; OPEN ECHO MAP is reached by scrolling.
- **Echo Map:** labels fit their 95pt nodes on one line per word with no shrink (also at AX5); the detail overlay covers the status-bar and home-indicator insets.
- Captures: `docs/visual-qa/reflection-room-*/se-*-rn.png`.

## d) Pre-existing app-wide issue: large-text cap does nothing

`src/theme/fontScaling.ts` sets `Text.defaultProps.maxFontSizeMultiplier = 1.3`. React 19 ignores `defaultProps` on function components, so this cap does nothing anywhere in the app. This predates the Reflection Room work.

- **Effect:** at the largest accessibility text sizes, body copy, quiz chips and button labels scale without limit. The Reflection Room titles, state headings and Echo Map node labels now pass `maxFontSizeMultiplier={MAX_FONT_SIZE_MULTIPLIER}` explicitly, so they are capped; everything else is not.
- **Recommended fix (not in this PR):** add a small app `Text` wrapper (e.g. `src/components/AppText.tsx`) that sets `maxFontSizeMultiplier={MAX_FONT_SIZE_MULTIPLIER}` unless the caller passes one, add a lint rule that bans importing `Text` from `react-native` outside it, and migrate screens. Delete the `defaultProps` assignment. Same for `TextInput`. Check each screen at accessibility-extra-extra-extra-large on the iPhone SE afterwards, because a cap changes wrapping.
- **Decision needed (Product/Design):** confirm 1.3 is the intended cap. Apple's guidance is to support large text where possible, so a lower cap for body copy should be a deliberate choice.

## Decisions needed (summary)

**Product**
1. ~~Approve the four rewritten info cards (section a).~~ Decided 2026-12-13: Figma copy (done in A1). Sign off the risks noted in section a.
2. Approve the new hub reset note (#5).
3. Confirm Q3 needs all 11 options (#6).
4. ~~Is the Today's Motif second paragraph approved R15 copy (#7)?~~ Decided 2026-12-13: Figma wins (Spiral done in A1). Supply the paragraph for the other 10 motifs.
5. Keep or soften the Landing tagline (#8).
6. ~~Approve "YOUR PRACTICE" and the helpful row copy (#11, #13)~~ (moot: Figma copy since A2); approve the empty/stale/offline/Private Mode lines (#15; Signature none-found follows Figma since A3a).
7. Approve the Echo Signature info page 2 Building-history bullet (#20).
8. ~~Is a hub load failure possible in V1.1 (#16)?~~ Decided 2026-12-13: Figma wins; shown on a failed local session read (done in A3b).
9. Confirm the 1.3 large-text cap (d).
10. Echo Map: approve Figma's fixed circle colours even though §9 says colour = trend only (#21), and approve removing the always-visible legend (#4).
11. Sign off the A3a risks: Back and the info icon are not reachable on loading/error/empty states (Home and swipe-back only) (#17); the Echo Map loading icons change position when the data arrives (#3).

**Design**
1. Sign off the Echo Map encoding: six fixed circles with intensity snapping, connectors, trend-coloured node edges, grey Building history; patterns whose circle passes under the node; frames for 1/3/6 families (#1–#3).
2. ~~Reorder the Echo Map loading icons to match 7128:2411 (#3)~~ (moot: the app follows 7128:3134 since A3a).
3. 11-option Q3 layout (#6).
4. ~~Update the practice overlay, Practice Complete and Mirror Moment options to the handoff copy (#9, #11, #13, #14)~~ (moot: the app follows Figma since A2); state layouts (#17) and Signature none-found (#15) follow Figma since A3a; Map and Moment empty-state frames remain.
5. Frames for the states in section c.
6. Update every RR frame to the flat Login background (#18, owner decision).
7. Echo Signature: ~~remove the second loading paragraph from 7128:7468 (#19)~~ (moot: the app now shows it); draw the Building-history card and add the grey bullet to info page 2 (#20).
