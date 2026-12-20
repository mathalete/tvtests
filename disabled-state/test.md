---
name: `disabled` attribute
line: The screen reader announces that a disabled button is unavailable.
tested: The `disabled` attribute on a `<button>`
needs: [3]
technique: Forms
kind: listen
browser_check: [element button, idl disabled on button]
related: [aria-expanded, aria-pressed, aria-current, button, aria-disabled, inert]
---

## Test case 1: a button with `disabled`

- Given the screen reader can move to items that cannot take keyboard focus
- When I move to the button
- Then the screen reader announces "Play episode"
- And the screen reader announces that it is disabled, dimmed or not available

## Test case 2: focus does not move to the button

- Given the screen reader is on
- When I move through the test case with the arrow buttons
- Then focus does not move to the "Play episode" button
