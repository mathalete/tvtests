---
name: `.visually-hidden` class
line: The screen reader announces text that is visually hidden.
tested: The CSS class `.visually-hidden`, as given in the accessibility guide of Google's Modern Web Guidance
needs: [5, 3]
technique: Hidden content
kind: listen
browser_check: [selector .visually-hidden:where(:not(:active))]
related: [aria-label, aria-labelledby, aria-describedby, aria-hidden, aria-label-on-focus]
---

## Test case 1: the text is not visible

Code: `.visually-hidden:where(:not(:focus-within, :active))`

- Given the test is open
- When I look at the button
- Then the button shows only the word "Play"

## Test case 2: the screen reader announces the text

Code: `class="visually-hidden"`

- Given the screen reader is on
- When I move focus to the "Play" button
- Then the screen reader announces "Play Doctor Who episode one"
- And the screen reader should announce that it is a button, or how to select it
