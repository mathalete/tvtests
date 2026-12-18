---
name: `role="application"`
line: The page gets the arrow buttons of the remote while the screen reader is on.
tested: The `role="application"` attribute, with the `keydown` and `focusin` events
needs: [1]
technique: Interaction
kind: report
browser_check: none
method: The page listens for the `keydown` and `focusin` events with JavaScript, on three buttons outside an element with `role="application"` and on three buttons inside one, and shows what it gets.
related: [keydown, focus, spatial-nav, remote-keys]
---

## Test case 1: buttons outside `role="application"`

Control: yes

Code: `id="ra-plain"`

- Given the screen reader is on
- And focus is on the "Rewind" button
- When I press and release the Right arrow button
- Then the screen reader says "Pause"
- And the page shows the events that it got

## Test case 2: buttons inside `role="application"`

Code: `role="application"`

- Given the screen reader is on
- And focus is on the "Slower" button
- When I press and release the Right arrow button
- Then the page shows "keydown: ArrowRight"
- And the page shows "focus: Play"
- And the screen reader says "Play"
