---
name: `role="img"` with `aria-label`
line: The screen reader announces the accessible name of an element with `role="img"`.
tested: The `role="img"` attribute with `aria-label`
needs: [5]
technique: Semantics
kind: listen
browser_check: none
related: [alt-text-standalone, alt-text-focusable, decorative-images, svg, aria-label]
---

## Test case 1: a symbol in a button

- Given the screen reader is on
- When I move focus to the button
- Then the screen reader announces "Play"
- And the screen reader does not announce a different name for the button
- And the screen reader should announce that it is a button, or how to select it

## Test case 2: symbols in a link

- Given the screen reader is on
- When I move focus to the link
- Then the screen reader announces "Rating: 4.5 stars"
- And the screen reader does not announce a different name for the link
- And the screen reader should announce that it is a link, or how to select it
