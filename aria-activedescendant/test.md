---
name: `aria-activedescendant` and `aria-selected` in a `role="grid"`
line: The screen reader announces the active cell while focus stays on the grid, and whether that cell is selected.
tested: The `aria-activedescendant` attribute on a `role="grid"` element, with `aria-selected` on the active cell
needs: [2, 3]
technique: Focus and interaction
kind: listen
browser_check: none
method: Focus stays on the grid. A script updates `aria-activedescendant` when an arrow button is pressed, and sets `aria-selected` on the active cell when the Select button is pressed. One cell is selected at a time. The tester listens to the screen reader.
related: [roving-tabindex, aria-selected, role-grid, tabindex, role-application]
---

## Test case 1: focus stays on the grid, with `aria-activedescendant`

Code: `aria-activedescendant`

- Given the screen reader is on
- And focus is on the "New and Trending" grid
- When I press the Right arrow button
- Then the test displays "Active cell: History, row 1, column 2."
- And the screen reader announces "History"
- And the screen reader announces its position in the grid, such as "column 2" or "2 of 3"
- When I press the Select button
- Then the test displays "Selected: History."
- And the screen reader announces that "History" is selected
