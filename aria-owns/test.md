---
name: `aria-owns` attribute
line: The screen reader treats separate elements as one list.
tested: The `aria-owns` attribute on a `<ul>`
needs: [2]
technique: Semantics
kind: listen
browser_check: none
related: [headings, landmarks, lists, role-tab]
---

## Test case 1: an item in the list

Code: `<li><button>Sort</button></li>` `aria-owns="owned-item"`

- Given the screen reader is on
- When I move focus to the "Sort" button
- Then the screen reader announces "Sort"
- And the screen reader announces that the list has 2 items

## Test case 2: an item that the list owns

Code: `id="owned-item"`

- Given the screen reader is on
- When I move focus to the "Filter" button
- Then the screen reader announces "Filter"
- And the screen reader announces that it is in the list, or that it is item 2 of 2
