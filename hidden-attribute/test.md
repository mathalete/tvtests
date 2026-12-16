---
name: `hidden` attribute
line: The screen reader does not say hidden content.
tested: The `hidden` attribute
needs: [7]
technique: Hiding
kind: listen
browser_check: [idl hidden on div]
related: [aria-hidden, display-none, visibility-hidden, inert]
---

## Test case 1: keyboard focus

Code: `<button hidden>`

- Given the screen reader is on
- And focus is on "Visible button"
- When I press the Down arrow button
- Then focus moves to "Another visible button"
- And the screen reader does not say "Hidden button"

## Test case 2: the focus of the screen reader

Code: `<p hidden>`

- Given the screen reader can move to items that cannot get keyboard focus
- When I move through the test case
- Then the screen reader does not say "Hidden button"
- And the screen reader does not say "This paragraph should not be announced."
