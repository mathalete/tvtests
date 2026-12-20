---
name: `aria-selected` on a `role="gridcell"`
line: The screen reader announces that a grid cell is selected.
tested: The `aria-selected` attribute on a `role="gridcell"` element that takes focus
needs: [3, 7]
technique: Semantics
kind: listen
browser_check: none
method: Each cell in the grid takes focus. A script changes `aria-selected` on a cell when the Select button is pressed. More than one cell can be selected. The tester listens to the screen reader.
related: [role-tab, aria-pressed, aria-current, roving-tabindex, aria-activedescendant, role-grid]
hbbtv_text: HbbTV 2.0.4, clause 15.3.6.7. Not specified for a grid cell. A TV with HbbTV that provides a screen reader must convey the state of `aria-selected` on at least an element with `role="tab"`. The clause does not name `role="gridcell"`.
---

## Test case 1: a selected cell, with `aria-selected`

Code: `aria-selected="true"`

- Given the screen reader is on
- When I move focus to the "Crime" cell
- Then the screen reader announces "Crime"
- And the screen reader announces that it is selected
- When I move focus to the "Quiz" cell and press the Select button
- Then the test displays "Selected: Crime, Quiz."
- And the screen reader announces that "Quiz" is selected
