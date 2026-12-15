---
name: role=img
line: Whether you hear the name of something marked as a picture
needs: [5]
technique: Semantics
kind: listen
browser_check: none
---

## Test case 1: a symbol in a button

- Given the screen reader is on
- When I move focus to the button
- Then the screen reader says "Play"
- And the screen reader does not say a different name for the button

## Test case 2: symbols in a link

- Given the screen reader is on
- When I move focus to the link
- Then the screen reader says "Rating: 4.5 stars"
- And the screen reader does not say a different name for the link
