---
name: `visibility: hidden`
line: The screen reader does not say content with visibility: hidden.
tested: The CSS declaration `visibility: hidden`
needs: [7]
technique: Hiding
kind: listen
browser_check: none
related: [aria-hidden, hidden-attribute, display-none, inert]
---

## Test case 1: keyboard focus

Code: `<button style="visibility: hidden">`

- Given the screen reader is on
- And focus is on "Visible button"
- When I press the Right arrow button
- Then focus moves to "Another visible button"
- And the screen reader does not say "Hidden button"

## Test case 2: the focus of the screen reader

Code: `<p style="visibility: hidden">`

- Given the screen reader can move to items that cannot get keyboard focus
- When I move through the test case
- Then the screen reader says "This paragraph is visible."
- And the screen reader does not say "Hidden button"
- And the screen reader does not say "This paragraph is hidden with visibility: hidden."
