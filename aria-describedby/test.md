---
name: `aria-describedby` attribute
line: The screen reader announces the description after the accessible name.
tested: The `aria-describedby` attribute
needs: [5, 3]
technique: Semantics
kind: listen
browser_check: none
related: [aria-label, aria-labelledby, aria-label-on-focus, visually-hidden]
hbbtv: feature
hbbtv_text: HbbTV 2.0.4, clause 15.3.6.7. Conditional requirement: a TV with HbbTV that provides a screen reader must give the description that `aria-describedby` references.
---

## Test case 1: a button with a description

- Given the screen reader is on
- When I move focus to the "Doctor Who" button and keep focus there
- Then the screen reader announces "Doctor Who"
- And the screen reader announces "New and Trending" as a description of the button
- And the screen reader should announce that it is a button, or how to select it
