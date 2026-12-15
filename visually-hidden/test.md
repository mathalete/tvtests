---
name: Visually hidden text
line: The screen reader says text that the screen does not show.
tested: The CSS class `.sr-only`
needs: [5, 3]
technique: Hiding
kind: listen
browser_check: none
---

## Test case 1

- Given the screen reader is on
- When I move focus to the "Play" button
- Then the screen reader says "Play Doctor Who episode one"
- And the button shows only the word "Play"
- And the screen reader should say that it is a button, or say how to select it
