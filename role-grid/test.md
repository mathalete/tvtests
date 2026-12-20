---
name: `role="grid"`
line: The screen reader announces a cell's position in rows and columns, and whether a cell is selected.
tested: The `role="grid"`, `role="row"` and `role="gridcell"` attributes, `aria-activedescendant` and `aria-selected`
needs: [6, 2]
technique: Semantics
kind: listen
browser_check: none
method: The page has four grids. The first and third contain only markup. In the second, a script updates `aria-activedescendant` when an arrow button is pressed, and focus stays on the grid. In the fourth, each cell takes focus, and a script changes `aria-selected` on a cell when the Select button is pressed. The tester listens to the screen reader.
related: [role-tab, lists, aria-owns, spatial-nav]
hbbtv: feature
hbbtv_text: HbbTV 2.0.4, clause 15.3.6.6. Conditional requirement: a TV with HbbTV that provides a screen reader must provide a spoken description for a grid, a row and a grid cell. Clause 15.3.6.7 requires it to convey the state of `aria-selected`, which test case 4 uses. The specification does not mention `aria-activedescendant`, which test case 2 uses.
---

## Test case 1: focus moves to a button in each cell

Code: `role="grid" aria-label="Most Popular"`

- Given the screen reader is on
- When I move focus to the "Sport" button
- Then the screen reader announces "Sport"
- And the screen reader announces its position in the grid, such as "column 2" or "2 of 3"
- And the screen reader should announce the name of the grid, "Most Popular"
- And the screen reader should announce that it is a grid or a table

## Test case 2: focus stays on the grid, with `aria-activedescendant`

Code: `aria-activedescendant`

- Given the screen reader is on
- And focus is on the "New and Trending" grid
- When I press the Right arrow button
- Then the page shows "Active cell: History, row 1, column 2."
- And the screen reader announces "History"
- And the screen reader announces its position in the grid, such as "column 2" or "2 of 3"

## Test case 3: no script for the arrow buttons

Code: `role="grid" aria-label="More sport"`

- Given the screen reader is on
- And focus is on the "Darts" button
- When I press the Down arrow button
- Then focus moves to the "Polo" button
- And the screen reader announces "Polo"
- And the screen reader announces its position in the grid, such as "row 2" or "2 of 3"

## Test case 4: a selected cell, with `aria-selected`

Code: `aria-selected="true"`

- Given the screen reader is on
- When I move focus to the "Crime" cell
- Then the screen reader announces "Crime"
- And the screen reader announces that it is selected
- When I move focus to the "Quiz" cell and press the Select button
- Then the page shows "Selected: Crime, Quiz."
- And the screen reader announces that "Quiz" is selected
