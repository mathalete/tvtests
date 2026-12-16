---
name: `display: none`
line: The screen reader does not say content with display: none.
tested: The CSS declaration `display: none`
needs: [7]
technique: Hiding
kind: listen
browser_check: none
related: [aria-hidden, hidden-attribute, visibility-hidden, inert]
---

## Test case 1: keyboard focus

Code: `<button style="display: none">`

- Given the screen reader is on
- And focus is on "Visible button"
- When I press the Right arrow button
- Then focus moves to "Another visible button"
- And the screen reader does not say "Hidden button"

## Test case 2: the focus of the screen reader

Code: `<p style="display: none">`

- Given the screen reader can move to items that cannot get keyboard focus
- When I move through the test case
- Then the screen reader says "This paragraph is visible."
- And the screen reader does not say "Hidden button"
- And the screen reader does not say "This paragraph is hidden with display: none."
