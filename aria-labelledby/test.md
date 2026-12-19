---
name: `aria-labelledby` attribute
line: The screen reader gets the name from other text on the page.
tested: The `aria-labelledby` attribute
needs: [5, 2]
technique: Semantics
kind: listen
browser_check: none
related: [aria-label, aria-describedby, aria-label-on-focus, visually-hidden]
hbbtv: feature
hbbtv_text: HbbTV 2.0.4, clause 15.3.6.7. A television that has HbbTV and a screen reader must use the items that `aria-labelledby` points to as the name.
---

## Test case 1: the button points only at the heading

- Given the screen reader is on
- When I move focus to the "Play" button below "Most Popular"
- Then the screen reader says "Most Popular" as the name of the button
- And the screen reader does not say "Play"
- And the screen reader should say that it is a button, or say how to select it

## Test case 2: the button points at itself and the heading

- Given the screen reader is on
- When I move focus to the "Play" button below "New and Trending"
- Then the screen reader says "Play" and "New and Trending" as the name of the button
- And the screen reader should say that it is a button, or say how to select it
