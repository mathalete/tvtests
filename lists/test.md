---
name: `<ul>` and `<li>` elements
line: The screen reader announces the number of items in a list.
tested: The `<ul>` and `<li>` elements
needs: [6]
technique: Page structure
kind: listen
browser_check: [element ul, element li]
related: [headings, landmarks, aria-owns, role-grid, row-name-on-focus]
hbbtv: feature
hbbtv_text: HbbTV 2.0.4, clause 15.3.6.6. Conditional requirement: a TV with HbbTV that provides a screen reader must provide a spoken description for a list and a list item. HbbTV does not say what the description must contain, so it does not require the number of items.
---

## Test case 1: a plain list

- Given the screen reader is on
- When I move focus to the "Sport" button
- Then the screen reader announces "Sport"
- And the screen reader announces that the list has 3 items, or that it is 2 of 3
- And the screen reader should announce that it is a list

## Test case 2: a list in a row, with no bullets

- Given the screen reader is on
- When I move focus to the "Films" button
- Then the screen reader announces "Films"
- And the screen reader announces that the list has 3 items, or that it is 2 of 3
- And the screen reader should announce that it is a list
