# Visual QA — <Screen or component name>

**Slug:** `<slug>`
**Code:** `src/…/<File>.tsx`
**Device:** iPhone 16 Pro simulator (iOS 18.2) · 393×852pt

## Source (Dev-Master-File)

| State | Figma link | Reference | App capture | Compare |
| --- | --- | --- | --- | --- |
| q1-default | https://www.figma.com/design/xn6MdQV0gGGeedaFtHWWCo/Dev-Master-File?node-id=XXXX-XXXX | ![](<slug>/q1-default-figma.png) | ![](<slug>/q1-default-rn.png) | [compare](<slug>/q1-default-compare.png) |

## Behavior

Answers to anything the frames can't show (who confirmed, date):

- Progress formula: …
- CTA enabled when: …
- Back goes to: …

## Spec (acceptance test)

One row per element × property. Fill "App" and "Pass" only from the device capture.

| Element | Property | Figma | Token / component | App | Pass |
| --- | --- | --- | --- | --- | --- |
| Option chip | border | 0.25px #808fb2 | `borderWidth.hairline` · `palette.navy.border` | | |
| Option chip | size / radius | 305×55 · r12 | `scale(305)` · `radius.s` | | |
| Progress thumb | position (Q1) | 0% | `progress = answered/total` | | |

## Component reuse

| Figma instance | RN component | Code Connect | Notes |
| --- | --- | --- | --- |
| Component 9 (option chip) | `OptionsButton` | `OptionsButton.figma.tsx` | |

## Token gaps

None / list each hard-coded value and why.

## Pitfalls checked (references/pitfalls.md)

- P1 gradient box styles · P2 reuse · P3 progress semantics · P5 full frame — note any that applied.

## Checklist

- [ ] Every state in scope has a Dev-Master link, `-figma.png` and `-rn.png`
- [ ] Every Spec row marked pass (or accepted platform difference noted)
- [ ] Compare images reviewed by eye for each state
- [ ] Existing components reused; Code Connect present for each
- [ ] `npx eslint` clean on touched files
- [ ] Behavior section confirmed with design/product
