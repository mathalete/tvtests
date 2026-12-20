---
name: Roving `tabindex` and `aria-selected` on a `role="gridcell"`
line: A script moves focus between grid cells, and the screen reader announces each cell and whether it is selected.
tested: A roving `tabindex` on `role="gridcell"` elements, with `aria-selected` on the cell
needs: [2, 3]
technique: Focus and interaction
kind: listen
browser_check: none
method: One cell at a time has `tabindex="0"`. A script moves focus and the `tabindex="0"` when the Left or Right arrow button is pressed, as in the grid pattern of the ARIA Authoring Practices Guide. The Select button selects one cell at a time. The tester listens to the screen reader.
related: [aria-activedescendant, aria-selected, tabindex, role-grid, role-toolbar, role-application, spatial-nav]
---

## Test case 1: a roving `tabindex`, with `aria-selected` on the cell

Code: `tabindex="-1"`

- Given the screen reader is on
- When I move focus into the "Choose genre" grid
- Then focus is on the "Opera" cell
- And the screen reader announces "Opera"
- And the screen reader announces that it is selected
- When I press the Right arrow button
- Then focus moves to the "Jazz" cell
- And the screen reader announces "Jazz"
- When I press the Select button
- Then the test displays "Selected: Jazz."
- And the screen reader announces that "Jazz" is selected
