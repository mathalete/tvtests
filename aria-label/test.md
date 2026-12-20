---
name: `aria-label` attribute on a button
line: The screen reader announces the accessible name provided by `aria-label`.
tested: The `aria-label` attribute on a `<button>` that has no text
needs: [5, 3]
technique: Semantics
kind: listen
browser_check: none
related: [landmarks, aria-labelledby, aria-describedby, aria-label-on-focus, label, role-img, visually-hidden]
hbbtv: feature
hbbtv_text: HbbTV 2.0.4, clause 15.3.6.7. Conditional requirement: a TV with HbbTV that provides a screen reader must use `aria-label` as the accessible name of the element.
---

## Test case 1: a button with no text

- Given the screen reader is on
- When I move focus to the button
- Then the screen reader announces "Close dialog"
- And the screen reader does not announce a different name for the button
- And the screen reader should announce that it is a button, or how to select it
