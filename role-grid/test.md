---
name: `role="grid"`, `role="row"` and `role="gridcell"`
line: The screen reader announces a cell's position in rows and columns.
tested: The `role="grid"`, `role="row"` and `role="gridcell"` attributes
needs: [6, 2]
technique: Semantics
kind: listen
browser_check: none
method: The page has two grids that contain only markup, with a button in each cell. In the second, the app's arrow-button script is switched off, so the TV's own arrow movement is used. The tester listens to the screen reader.
related: [aria-activedescendant, aria-selected, roving-tabindex, role-tab, lists, spatial-nav, row-name-on-focus]
hbbtv: feature
hbbtv_text: HbbTV 2.0.4, clause 15.3.6.6. Conditional requirement: a TV with HbbTV that provides a screen reader must provide a spoken description for a grid, a row and a grid cell. HbbTV does not say what the description must contain, so it does not require a position in the grid.
---

## Test case 1: focus moves to a button in each cell

Code: `role="grid" aria-label="Most Popular"`

- Given the screen reader is on
- When I move focus to the "Sport" button
- Then the screen reader announces "Sport"
- And the screen reader announces its position in the grid, such as "column 2" or "2 of 3"
- And the screen reader should announce the name of the grid, "Most Popular"
- And the screen reader should announce that it is a grid or a table

## Test case 2: no script for the arrow buttons

Code: `role="grid" aria-label="More sport"`

- Given the screen reader is on
- And focus is on the "Darts" button
- When I press the Down arrow button
- Then focus moves to the "Polo" button
- And the screen reader announces "Polo"
- And the screen reader announces its position in the grid, such as "row 2" or "2 of 3"
