---
name: `role="application"`
line: The page gets the arrow buttons of the remote while the screen reader is on, so its script can move focus up, down, left and right.
tested: The `role="application"` attribute, with the `keydown` and `focusin` events
needs: [1]
technique: Interaction
kind: report
browser_check: none
method: The page listens for the `keydown` and `focusin` events with JavaScript, on two rows of buttons outside an element with `role="application"` and on two rows of buttons inside one, and shows what it gets. The arrow-button script of the app moves focus when it gets a `keydown` event.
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
- When I press and release the Down arrow button
- Then the page shows the events that it got
- And I record the button that the screen reader moved to

## Test case 2: buttons inside `role="application"`

Code: `role="application"`

- Given the screen reader is on
- And focus is on the "Slower" button
- When I press and release the Right arrow button
- Then the page shows "Last keydown: ArrowRight"
- And the page shows "Last focus: Play"
- And the screen reader says "Play"
- When I press and release the Down arrow button
- Then focus moves to the button below, "Stop"
- And the page shows "Last keydown: ArrowDown"
- And the page shows "Last focus: Stop"
- And the screen reader says "Stop"
