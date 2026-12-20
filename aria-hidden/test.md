---
name: `aria-hidden` attribute
line: The screen reader ignores content marked with `aria-hidden="true"`.
tested: The `aria-hidden="true"` attribute
needs: [7]
technique: Hidden content
kind: listen
browser_check: none
related: [hidden-attribute, display-none, visibility-hidden, inert, visually-hidden]
hbbtv: feature
hbbtv_text: HbbTV 2.0.4, clause 15.3.6.7. Conditional requirement: a TV with HbbTV that provides a screen reader must not describe an element that has `aria-hidden="true"`.
---

## Test case 1: text with `aria-hidden` in a button

- Given the screen reader is on
- When I move focus to the button
- Then the screen reader announces "Watch now"
- And the screen reader announces nothing else from the button
