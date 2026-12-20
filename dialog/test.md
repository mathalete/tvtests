---
name: `<dialog>` element
line: A modal dialog opens over the rest of the app and takes focus.
tested: The `<dialog>` element, opened with `showModal()`
needs: [2, 3]
technique: Semantics
kind: listen
browser_check: [element dialog, idl showModal on dialog]
related: [inert, button, headings]
hbbtv: feature
hbbtv_text: HbbTV 2.0.4, clause 15.3.6.6. Conditional requirement: a TV with HbbTV that provides a screen reader must provide a spoken description for a dialog.
---

## Test case 1: the dialog opens

Code: `showModal()` `autofocus`

- Given the screen reader is on
- When I select "Open dialog"
- Then focus moves to the "Cancel" button
- And the screen reader announces "Confirm deletion"
- And the screen reader announces "Cancel"
- And the screen reader announces that it is a dialog

## Test case 2: focus stays in the dialog

Code: `<dialog`

- Given the screen reader is on
- And the dialog is open
- When I press the arrow buttons
- Then focus stays on the "Cancel" and "Delete" buttons
- And the screen reader does not announce "Open dialog"

## Test case 3: the dialog closes

Code: `method="dialog"`

- Given the screen reader is on
- And the dialog is open
- When I select "Cancel"
- Then the dialog closes
- And focus moves to the "Open dialog" button
- And the screen reader announces "Open dialog"
