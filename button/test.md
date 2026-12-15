---
name: `<button>` element
line: The screen reader says the name of the button and its role.
tested: The `<button>` element
needs: [3]
technique: Forms
kind: listen
browser_check: [element button]
---

## Test case 1: a button with text

- Given the screen reader is on
- When I move focus to the button
- Then the screen reader says "Play episode"
- And the screen reader should say that it is a button, or say how to select it
