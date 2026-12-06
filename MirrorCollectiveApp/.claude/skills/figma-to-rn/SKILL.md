---
name: figma-to-rn
description: Implement or fix any Mirror Collective screen or component from a Figma design, with device-verified parity. Use whenever a task includes a figma.com link, mentions a Figma frame/node, says "match the design", or reports a visual mismatch (borders, spacing, selected state, progress, clipped text) on a screen. Enforces one source file (Dev-Master-File), every state pulled, component reuse, render-pitfall lint, and a simulator screenshot compared side-by-side with Figma before anything is called done.
---

# Figma → React Native (device-verified)

The rule this skill exists for: **nothing is "done" until the running app has
been captured on a simulator and compared to the Figma render, state by
state.** Every past miss (double borders, clipped NEXT, progress at 25% on Q1,
hand-built chips) would have been visible in that comparison.

Work the phases in order. Do not skip a phase because the change "looks small".
`scripts/check-visual-qa.mjs` blocks the commit / PR if phases 5–6 are missing.

## Phase 0 — Intake (stop and ask if anything is missing)

1. **Source file.** Screens come from **Dev-Master-File** only
   (`https://www.figma.com/design/xn6MdQV0gGGeedaFtHWWCo/Dev-Master-File`).
   A link to any other file → ask for the Dev-Master link. Component main
   components may live in the library file; that's fine for Code Connect only.
2. **Every state, as its own link.** List the states the change involves and
   get a node link for each. For a quiz/flow that means each step, plus:
   default · selected · disabled/enabled CTA · error/empty/loading if they exist.
   One frame is never enough — Q1 alone could not tell us the progress bar
   starts at 0% or what "selected" looks like.
3. **Use the full device frame** (e.g. "Reflection Room Q1", 393×852), not an
   inner content frame, so the render lines up with a simulator capture.
4. **Behavior questions** the frames can't answer (what does progress mean —
   answered/total or current/total? does NEXT disable? where does back go?):
   ask. Record the answers in the report's Behavior section.

Pick a kebab-case `<slug>` (e.g. `reflection-room-quiz`) and name states
(`q1-default`, `q1-selected`, `q2-default`, …).

## Phase 1 — Pull

**Primary: the remote Figma MCP** (`plugin:figma:figma`, signed in via `/mcp`).
It needs no desktop app and no folder allowlist. Per state:

1. `create_session` once per task with fileKey `xn6MdQV0gGGeedaFtHWWCo`.
2. `get_design_context` with `fileKey` + `nodeId` (+ `sessionId`). Load the
   `figma:figma-design-to-code` skill first, as the tool requires. It returns
   reference code, the render, named styles (e.g. "Text Button Selected") and
   asset URLs that expire after 7 days.
3. Save the render as `docs/visual-qa/<slug>/<state>-figma.png` (copy the image
   file the tool result points to), and the reference code to
   `design/.figma-export/<slug>/<state>/design.tsx`.
4. `curl -L` each asset you will use into
   `design/.figma-export/<slug>/<state>/assets/`, then copy + rename the ones
   you ship into `src/assets/<slug>/`. Never reference the temporary URLs.
5. `get_metadata` / `get_variable_defs` for the layer tree and bound tokens.

**Fallback: local desktop MCP** (`http://127.0.0.1:3845/mcp`, Dev-Master open
as the active tab) via the script — reference render, layer tree and variables:

```bash
npm run figma:pull -- "<dev-master link>" --slug=<slug> --state=<state>
```

**Never let an MCP write assets into `src/`** — the local server silently
overwrites tracked files there (pitfall P4).

Open and look at each `<state>-figma.png` before writing code.

## Phase 2 — Spec table

Copy `references/report-template.md` to `docs/visual-qa/<slug>.md` and fill the
**Spec** table from `design.tsx` / `metadata.xml` / `variables.json`: one row
per visible element × property that matters (size, padding, gap, radius,
border width + color, fill/gradient, font family/size/line-height/color,
shadow/glow, position of indicators like the progress thumb). Each row names the
Figma value **and** the token it maps to. This table is the acceptance test.

Values with no token → add to `design/figma-tokens/tokens.json` (then
`npm run tokens:build`) or list under "Token gaps". No hex literals in screens.

## Phase 3 — Reuse before you build

For every component instance in `metadata.xml`:

1. Find the existing RN component (`src/components/**`). Check its
   `.figma.tsx` Code Connect file and `docs/visual-qa/` report.
2. If one exists, **use it** — extend it with a prop/variant if needed. Do not
   re-implement a chip, button, header or progress bar inside a screen.
   (`OptionsButton` already matched the Figma option chip; the quiz screen
   rebuilt it and got the double border.)
3. If it has no Code Connect file, add `<Component>.figma.tsx` pointing at the
   library main component so the next MCP pull returns real code.
4. Hand-building is allowed only with a written reason in the report's
   "Component reuse" table.

## Phase 4 — Implement

- Read `references/pitfalls.md` first. Each entry is a bug we already shipped.
- Styles come from `@theme` tokens; layout mirrors Figma auto-layout
  (direction → `flexDirection`, gap → `gap`, padding → padding).
- Add the tag at the top of each touched UI file:
  `// @visual-qa <slug>` (or `// @visual-qa none: <reason>` if genuinely not
  Figma-driven, e.g. a dev showcase).
- `npx eslint <files>` must be clean — `mc/no-gradient-box-styles` encodes P1.

## Phase 5 — Device verification (required)

1. Run the app on the iOS simulator (`npm run ios`) — same device size as the
   Figma frame where possible (iPhone 16 Pro ≈ 393pt wide).
2. For each state: navigate to it, then
   `npm run qa:capture -- <slug> <state>` → `<state>-rn.png`.
3. `npm run qa:compare -- <slug>` → `<state>-compare.png`
   (Figma | App | overlay | diff). **Open every compare image and look.**
4. Walk the Spec table row by row and fill the App/Pass columns from what you
   see. Any ✗ → fix → recapture → recompare. Repeat until every row passes or
   has a documented, accepted platform difference (glow intensity, font AA).

Do not report the work as done, and do not tick the report boxes, from
reading code alone. If you cannot run the simulator, say so explicitly and stop
at "implemented, not verified".

## Phase 6 — Report + commit

- Finish `docs/visual-qa/<slug>.md`: every box ticked, captures linked.
- Commit the code, report, `*-figma.png`, `*-rn.png` (compare PNGs optional).
- The pre-commit hook and CI run `scripts/check-visual-qa.mjs`; it fails if a
  touched UI file has no tag/report/captures, or if styling changed without a
  fresh `*-rn.png`.

## When you find a new mismatch class

Add it to `references/pitfalls.md` (symptom → cause → fix → how detected). If
it is statically detectable, add a rule to `eslint-rules/` too. This is how the
process gets stricter instead of repeating misses.

## References

- `references/report-template.md` — the visual-QA report skeleton
- `references/pitfalls.md` — known RN render traps (read before Phase 4)
- `references/designer-checklist.md` — what to ask the designer for so Phase 0 is quick
