---
name: `aria-label` attribute on a button
line: The screen reader says the name that aria-label gives.
tested: The `aria-label` attribute on a `<button>` that has no text
needs: [5, 3]
technique: Semantics
kind: listen
browser_check: none
related: [landmarks, aria-labelledby, aria-describedby, aria-label-on-focus]
hbbtv: feature
hbbtv_text: HbbTV 2.0.4, clause 15.3.6.7. A television that has HbbTV and a screen reader must use `aria-label` as the name of the item.
---

## Test case 1

- Given the screen reader is on
- When I move focus to the button
- Then the screen reader says "Close dialog"
- And the screen reader does not say a different name for the button
- And the screen reader should say that it is a button, or say how to select it
