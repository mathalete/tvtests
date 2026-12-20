---
name: `aria-expanded` attribute
line: The screen reader announces whether the control is expanded or collapsed.
tested: The `aria-expanded` attribute on a `<button>`
needs: [3]
technique: Semantics
kind: listen
browser_check: none
related: [aria-pressed, aria-current, disabled-state, button, aria-disabled]
---

## Test case 1: the panel is closed

Code: `aria-expanded="false"`

- Given the screen reader is on
- When I move focus to the "Details" button
- Then the screen reader announces "Details"
- And the screen reader announces that it is collapsed, or closed
- And the screen reader should announce that it is a button, or how to select it

## Test case 2: the panel is open

Code: `this.setAttribute('aria-expanded', !expanded);`

- Given the screen reader is on
- When I select the "Details" button
- Then the test displays the text under the button
- And the screen reader announces that it is expanded, or open
