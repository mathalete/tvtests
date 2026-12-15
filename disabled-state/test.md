---
name: `disabled` attribute
line: The screen reader says that a button is not available.
tested: The `disabled` attribute on a `<button>`
needs: [3]
technique: Forms
kind: listen
browser_check: [element button, idl disabled on button]
---

## Test case 1: a button with `disabled`

- Given the screen reader can move to items that cannot get keyboard focus
- When I move to the button
- Then the screen reader says "Play episode"
- And the screen reader says that it is disabled, dimmed or not available
