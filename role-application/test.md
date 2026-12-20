---
name: `role="application"`
line: With the screen reader on, the app still receives the remote's arrow buttons, so its own script can move focus in any direction.
tested: The `role="application"` attribute, with the `keydown` and `focusin` events
needs: [1]
technique: Focus and interaction
kind: report
browser_check: none
method: The page listens for `keydown` and `focusin` events on two rows of buttons outside an element with `role="application"` and on two rows inside one, and shows the events it receives. The app's own arrow-button script moves focus when it receives a `keydown` event.
related: [keydown, focus, spatial-nav, remote-keys, roving-tabindex, aria-activedescendant]
---

## Test case 1: buttons outside `role="application"`

Control: yes

Code: `id="ra-plain"`

- Given the screen reader is on
- And focus is on the "Rewind" button
- When I press and release the Right arrow button
- Then the screen reader announces "Pause"
- And the page shows the events that it received
- When I press and release the Down arrow button
- Then the page shows the events that it received
- And I record which button the screen reader moved to

## Test case 2: buttons inside `role="application"`

Code: `role="application"`

- Given the screen reader is on
- And focus is on the "Slower" button
- When I press and release the Right arrow button
- Then the page shows "Last keydown: ArrowRight"
- And the page shows "Last focus: Play"
- And the screen reader announces "Play"
- When I press and release the Down arrow button
- Then focus moves to the button below, "Stop"
- And the page shows "Last keydown: ArrowDown"
- And the page shows "Last focus: Stop"
- And the screen reader announces "Stop"
