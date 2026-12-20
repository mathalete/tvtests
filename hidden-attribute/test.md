---
name: `hidden` attribute
line: The screen reader ignores content with the `hidden` attribute.
tested: The `hidden` attribute
needs: [7]
technique: Hidden content
kind: listen
browser_check: [idl hidden on div]
related: [aria-hidden, display-none, visibility-hidden, inert]
---

## Test case 1: focus skips the hidden button

Code: `<button hidden>`

- Given the screen reader is on
- And focus is on "Visible button"
- When I press the Down arrow button
- Then focus moves to "Another visible button"
- And the screen reader does not announce "Hidden button"

## Test case 2: the screen reader skips the hidden content

Code: `<p hidden>`

- Given the screen reader can move to items that cannot take keyboard focus
- When I move through the test case
- Then the screen reader does not announce "Hidden button"
- And the screen reader does not announce "This paragraph should not be announced."
