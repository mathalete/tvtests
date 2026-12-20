---
name: `aria-labelledby` attribute
line: The screen reader takes the accessible name from the text of another element.
tested: The `aria-labelledby` attribute
needs: [5, 2]
technique: Semantics
kind: listen
browser_check: none
related: [aria-label, aria-describedby, aria-label-on-focus, visually-hidden, label]
hbbtv: feature
hbbtv_text: HbbTV 2.0.4, clause 15.3.6.7. Conditional requirement: a TV with HbbTV that provides a screen reader must take the accessible name from the elements that `aria-labelledby` references.
---

## Test case 1: `aria-labelledby` references the heading

- Given the screen reader is on
- When I move focus to the "Play" button below "Most Popular"
- Then the screen reader announces "Most Popular" as the name of the button
- And the screen reader does not announce "Play"
- And the screen reader should announce that it is a button, or how to select it

## Test case 2: `aria-labelledby` references the button and the heading

- Given the screen reader is on
- When I move focus to the "Play" button below "New and Trending"
- Then the screen reader announces "Play" and "New and Trending" as the name of the button
- And the screen reader should announce that it is a button, or how to select it
