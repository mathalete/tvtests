---
name: `inert` attribute
line: Neither keyboard focus nor the screen reader can reach content inside an `inert` element.
tested: The `inert` attribute
needs: [7, 2]
technique: Hidden content
kind: listen
browser_check: [idl inert on div]
related: [aria-hidden, hidden-attribute, disabled-state, dialog, display-none, visibility-hidden]
---

## Test case 1: focus skips the inert content

- Given the screen reader is on
- And focus is on "Dialog button (should be reachable)"
- When I press the Up arrow button
- Then focus does not move to "Background button (should be unreachable)"

## Test case 2: the screen reader skips the inert content

- Given the screen reader can move to items that cannot take keyboard focus
- When I move through the test case
- Then the screen reader does not announce "Background button (should be unreachable)"
- And the screen reader does not announce "Background content that should not be announced."
- And the screen reader announces "Dialog button (should be reachable)"
