---
name: `<dialog>` element
line: A dialog opens on top of the page and gets focus.
tested: The `<dialog>` element, opened with `showModal()`
needs: [2, 3]
technique: Semantics
kind: listen
browser_check: [element dialog, idl showModal on dialog]
related: [inert, button, headings]
hbbtv: feature
hbbtv_text: HbbTV 2.0.4, clause 15.3.6.6. A television that has HbbTV and a screen reader must give a spoken description for a dialog.
---

## Test case 1: the dialog opens

Code: `showModal()` `autofocus`

- Given the screen reader is on
- When I select "Open dialog"
- Then focus moves to the "Cancel" button
- And the screen reader says "Confirm deletion"
- And the screen reader says "Cancel"
- And the screen reader says that it is a dialog

## Test case 2: focus stays in the dialog

Code: `<dialog`

- Given the screen reader is on
- And the dialog is open
- When I press the arrow buttons
- Then focus stays on the "Cancel" and "Delete" buttons
- And the screen reader does not say "Open dialog"

## Test case 3: the dialog closes

Code: `method="dialog"`

- Given the screen reader is on
- And the dialog is open
- When I select "Cancel"
- Then the dialog closes
- And focus moves to the "Open dialog" button
- And the screen reader says "Open dialog"
