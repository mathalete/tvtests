---
name: `aria-hidden` attribute
line: The screen reader does not say content with aria-hidden.
tested: The `aria-hidden="true"` attribute
needs: [7]
technique: Hiding
kind: listen
browser_check: none
related: [hidden-attribute, display-none, visibility-hidden, inert]
---

## Test case 1: text with `aria-hidden` in a button

- Given the screen reader is on
- When I move focus to the button
- Then the screen reader says "Watch now"
- And the screen reader says no other words from the button
