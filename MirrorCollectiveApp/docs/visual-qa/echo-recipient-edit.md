# Visual QA — Edit Recipient (EDIT PROFILE: name, email, photo)

**Slug:** `echo-recipient-edit`
**Code:** `src/screens/echoVault/AddNewProfileScreen.tsx` (edit mode)
**Device:** iPhone 16 Pro simulator (iOS 18.2, 402×874pt) and iPhone SE 3rd gen (375×667pt)

## Source (Dev-Master-File)

| State | Figma link | Reference | App capture |
| --- | --- | --- | --- |
| edit-default | https://www.figma.com/design/xn6MdQV0gGGeedaFtHWWCo/Dev-Master-File?node-id=7767-5632 | ![](echo-recipient-edit/edit-default-figma.png) | ![](echo-recipient-edit/edit-default-rn.png) · SE ![](echo-recipient-edit/edit-default-se-rn.png) |
| edit-changed (name + email edited, SAVE active) | same frame (no separate Figma state) | — | ![](echo-recipient-edit/edit-changed-rn.png) · SE ![](echo-recipient-edit/edit-changed-se-rn.png) |

Captures use QA-only mock data (recipient "James", bundled placeholder avatar);
no real account. The edit-changed state was seeded with a temporary edit that
was reverted before commit.
All four captures were retaken on 2026-12-17 after the email label fix (see below).

## Behavior

Product decision (2026-12-17, Reflection Room / Echo Vault feedback plan):

- Name, email and photo are all editable. Fields are prefilled from the recipient.
- Validation matches add: trimmed, non-empty name (≤ 100 chars), valid email format.
- SAVE is active (glow) when anything changed; pressing it with no change shows "No change".
- Only changed fields are sent to `PATCH /api/recipients/{id}`; a photo is uploaded only if a new one was picked.
- Changing the email asks first: "Future echoes for <name> will go to <email>. Echoes already delivered are not affected."
- Errors: 409 → "You already have a recipient with this email."; 404 → recipient no longer exists; 422 → the field-level message.
- On success → alert → back to Manage Recipients, which refetches on focus (the server may return a new recipient_id after an email change).

## Spec (acceptance test)

| Element | Property | Figma | Token / component | App | Pass |
| --- | --- | --- | --- | --- | --- |
| Name field | prefilled, editable | "James" in input | `TextInputField` (editable default) | prefilled, editable | ✓ |
| Email field | prefilled, editable | "james@email.com" in input | `TextInputField` | prefilled, editable | ✓ |
| Input style | border / fill / text | navy input, light text | `TextInputField` (unchanged) | same component | ✓ |
| Photo circle | existing photo + "Edit Image +" scrim | as Figma | unchanged | unchanged | ✓ |
| Primary button | label | "ADD" | `Button` primary L | "SAVE" (agreed earlier, see edit-recipient-photo.md) | ✓ accepted |
| Primary button | active state | — | `active={hasChanges}` | inactive unchanged, glow when edited | ✓ |
| Email label | text | "Email Address" | `TextInputField label`, shared with Add screen | "Email Address" in edit and add (fix/echo-recipient-email-label) | ✓ |

## Component reuse

| Figma instance | RN component | Code Connect | Notes |
| --- | --- | --- | --- |
| Input field | `TextInputField` | `TextInputField.figma.tsx` | only the `editable={!isEdit}` lock was removed |
| Primary button | `Button` | `Button.figma.tsx` | unchanged |

## Token gaps

None new. (Existing scrim `rgba(0,0,0,0.35)` documented in edit-recipient-photo.md.)

## Pitfalls checked (references/pitfalls.md)

- P2 reuse: existing components reused. P5 full frame: the Figma frame is an Android device (status and nav bars), so the vertical offset vs the iOS capture is chrome, not layout. No styling changed in this PR.

## Checklist

- [x] Every state in scope has a Dev-Master link, `-figma.png` and `-rn.png`
- [x] Every Spec row marked pass (or accepted platform difference noted)
- [x] Compare images reviewed by eye for each state
- [x] Existing components reused; Code Connect present for each
- [x] `npx eslint` clean on touched files
- [x] Behavior section confirmed with design/product

## Email label fix (fix/echo-recipient-email-label, 2026-12-17)

The report used to accept a mismatch: Figma 7767-5632 labels the field "Email Address" and the app said "Email". The label is now "Email Address". Add and edit modes share the same `TextInputField`, so both changed. No style changed.

Re-captured signed out with mock data (recipient "James", bundled `profile-avatar.png`). A temporary route edit opened edit mode, and a temporary state seed created edit-changed. Both are reverted and no code references remain.

- [x] `edit-default-rn.png` and `edit-changed-rn.png` on iPhone 16 Pro; `edit-default-se-rn.png` and `edit-changed-se-rn.png` on iPhone SE 3rd gen. All show "Email Address", and the label is not clipped on either device.
- [x] `edit-default-compare.png`: the label text and position match Figma, apart from the known Android/iOS chrome offset.
- [x] Unit tests: the field is labelled "Email Address", and no longer "Email", in both edit and add mode.

Add mode was not captured: this report covers edit, and add mode has no report state. The add-mode label is covered by the unit test.

## Keyboard clearance (fix/recipient-form-keyboard, 2026-12-17)

Found in the live prod pass: while typing the name, the keyboard covered the
email field and ADD/SAVE, so the next field couldn't be tapped without
dismissing the keyboard first. Not a Figma change (Figma shows no keyboard).

- `KeyboardAwareScrollView` `bottomOffset` 16 → `RECIPIENT_FORM_KEYBOARD_CLEARANCE`
  (`verticalScale(260)`): the scroll keeps room for the email field and the
  button under the focused name field. No effect while the keyboard is hidden.
- Verified on the simulator with the name field focused:
  - iPhone 16 Pro: [keyboard-name-focused-16pro-rn.png](echo-recipient-edit/keyboard-name-focused-16pro-rn.png): Email Address and ADD fully visible.
  - iPhone SE: [keyboard-name-focused-se-rn.png](echo-recipient-edit/keyboard-name-focused-se-rn.png): Email Address and ADD fully visible (200 left ADD half covered; raised to 260).
