---
name: `aria-expanded` attribute
line: The screen reader says if a panel is open or closed.
tested: The `aria-expanded` attribute on a `<button>`
needs: [3]
technique: Semantics
kind: listen
browser_check: none
related: [aria-pressed, aria-current, disabled-state, button]
---

## Test case 1: the panel is closed

Code: `aria-expanded="false"`

- Given the screen reader is on
- When I move focus to the "Details" button
- Then the screen reader says "Details"
- And the screen reader says that it is collapsed, or closed
- And the screen reader should say that it is a button, or say how to select it

## Test case 2: the panel is open

Code: `this.setAttribute('aria-expanded', !expanded);`

- Given the screen reader is on
- When I select the "Details" button
- Then the page shows the text under the button
- And the screen reader says that it is expanded, or open
