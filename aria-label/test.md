---
name: `aria-label` attribute
line: The screen reader says the name that aria-label gives.
tested: The `aria-label` attribute
needs: [5, 3]
technique: Semantics
kind: listen
browser_check: none
related: [aria-labelledby, aria-describedby, aria-label-on-focus, visually-hidden]
---

## Test case 1: a button with a symbol and no text

- Given the screen reader is on
- When I move focus to the button
- Then the screen reader says "Close dialog"
- And the screen reader does not say a different name for the button
- And the screen reader should say that it is a button, or say how to select it

## Test case 2: a list of links with a name

- Given the screen reader can move to items that cannot get keyboard focus
- When I move to the list of links
- Then the screen reader says "Primary navigation"
