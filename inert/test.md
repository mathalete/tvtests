---
name: `inert` attribute
line: The viewer cannot move to a part of the page that is inert.
tested: The `inert` attribute
needs: [7, 2]
technique: Hiding
kind: listen
browser_check: [idl inert on div]
related: [aria-hidden, hidden-attribute, disabled-state, dialog]
---

## Test case 1: keyboard focus

- Given the screen reader is on
- And focus is on "Dialog button (should be reachable)"
- When I press the Up arrow button
- Then focus does not move to "Background button (should be unreachable)"

## Test case 2: the focus of the screen reader

- Given the screen reader can move to items that cannot get keyboard focus
- When I move through the test case
- Then the screen reader does not say "Background button (should be unreachable)"
- And the screen reader does not say "Background content that should not be announced."
- And the screen reader says "Dialog button (should be reachable)"
