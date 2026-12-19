---
name: `aria-describedby` attribute
line: The screen reader says a description after the name.
tested: The `aria-describedby` attribute
needs: [5, 3]
technique: Semantics
kind: listen
browser_check: none
related: [aria-label, aria-labelledby, aria-label-on-focus, visually-hidden]
hbbtv: feature
hbbtv_text: HbbTV 2.0.4, clause 15.3.6.7. A television that has HbbTV and a screen reader must give the description that `aria-describedby` points to.
---

## Test case 1

- Given the screen reader is on
- When I move focus to the "Doctor Who" button and stay there
- Then the screen reader says "Doctor Who"
- And the screen reader says "New and Trending" as a description of the button
- And the screen reader should say that it is a button, or say how to select it
