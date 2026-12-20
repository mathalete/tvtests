---
name: `visibility: hidden`
line: The screen reader ignores content hidden with `visibility: hidden`.
tested: The CSS declaration `visibility: hidden`
needs: [7]
technique: Hidden content
kind: listen
browser_check: none
related: [aria-hidden, hidden-attribute, display-none, inert]
---

## Test case 1: focus skips the hidden button

Code: `<button style="visibility: hidden">`

- Given the screen reader is on
- And focus is on "Visible button"
- When I press the Right arrow button
- Then focus moves to "Another visible button"
- And the screen reader does not announce "Hidden button"

## Test case 2: the screen reader skips the hidden content

Code: `<p style="visibility: hidden">`

- Given the screen reader can move to items that cannot take keyboard focus
- When I move through the test case
- Then the screen reader announces "This paragraph is visible."
- And the screen reader does not announce "Hidden button"
- And the screen reader does not announce "This paragraph is hidden with visibility: hidden."
