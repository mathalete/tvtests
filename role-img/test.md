---
name: `role="img"`
line: The screen reader says the name of an item with role=img.
tested: The `role="img"` attribute with `aria-label`
needs: [5]
technique: Semantics
kind: listen
browser_check: none
related: [alt-text-standalone, alt-text-focusable, decorative-images, svg]
---

## Test case 1: a symbol in a button

- Given the screen reader is on
- When I move focus to the button
- Then the screen reader says "Play"
- And the screen reader does not say a different name for the button
- And the screen reader should say that it is a button, or say how to select it

## Test case 2: symbols in a link

- Given the screen reader is on
- When I move focus to the link
- Then the screen reader says "Rating: 4.5 stars"
- And the screen reader does not say a different name for the link
- And the screen reader should say that it is a link, or say how to select it
