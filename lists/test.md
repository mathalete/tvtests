---
name: `<ul>` and `<li>` elements
line: The screen reader says the number of items in a list.
tested: The `<ul>` and `<li>` elements
needs: [6]
technique: Structure
kind: listen
browser_check: [element ul, element li]
related: [headings, landmarks, aria-owns, role-tab]
hbbtv: feature
hbbtv_text: HbbTV 2.0.4, clause 15.3.6.6. A television that has HbbTV and a screen reader must give a spoken description for a list and a list item.
---

## Test case 1: a plain list

- Given the screen reader is on
- When I move focus to the "Sport" button
- Then the screen reader says "Sport"
- And the screen reader says that the list has 3 items, or that it is 2 of 3
- And the screen reader should say that it is a list

## Test case 2: a list in a row, with no bullets

- Given the screen reader is on
- When I move focus to the "Films" button
- Then the screen reader says "Films"
- And the screen reader says that the list has 3 items, or that it is 2 of 3
- And the screen reader should say that it is a list
