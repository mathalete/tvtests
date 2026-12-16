---
name: `.visually-hidden` class
line: The screen reader says text that the screen does not show.
tested: The CSS class `.visually-hidden`, from the accessibility guide of Google's Modern Web Guidance
needs: [5, 3]
technique: Hiding
kind: listen
browser_check: [selector .visually-hidden:where(:not(:active))]
related: [aria-label, aria-labelledby, aria-describedby, aria-hidden]
---

## Test case 1: the screen does not show the text

Code: `.visually-hidden:where(:not(:focus-within, :active))`

- Given the test is open
- When I look at the button
- Then the button shows only the word "Play"

## Test case 2: the screen reader says the text

Code: `class="visually-hidden"`

- Given the screen reader is on
- When I move focus to the "Play" button
- Then the screen reader says "Play Doctor Who episode one"
- And the screen reader should say that it is a button, or say how to select it
