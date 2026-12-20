---
name: `role="toolbar"` with a roving `tabindex`
line: The screen reader announces the name of the toolbar, and the arrow buttons move focus between its controls.
tested: The `role="toolbar"` attribute with `aria-label`, and a roving `tabindex` on the `<button>` elements inside it
needs: [2, 1]
technique: Focus and interaction
kind: listen
browser_check: none
method: The toolbar is called "Player controls" and holds three buttons, Rewind, Pause and Forward. One button at a time has `tabindex="0"` and the others have `tabindex="-1"`, so focus enters the toolbar at one button. A script moves focus and the `tabindex="0"` when the Left or Right arrow button is pressed, as in the toolbar pattern of the ARIA Authoring Practices Guide. To show that a press reached the app, the test displays the last `keydown` event the browser fired. The tester listens to the screen reader.
related: [roving-tabindex, role-application, tabindex, button]
---

## Test case 1: focus enters the toolbar

Code: `role="toolbar"`

- Given the screen reader is on
- When I move focus into the "Player controls" toolbar
- Then focus is on the "Rewind" button
- And the screen reader announces "Rewind" and that it is a button
- And the screen reader announces the name of the toolbar, "Player controls"
- And the screen reader should announce that it is a toolbar

## Test case 2: the arrow buttons move focus between the controls

Code: `tabindex="-1"`

- Given the screen reader is on
- And focus is on the "Rewind" button
- When I press the Right arrow button
- Then focus moves to the "Pause" button
- And the test displays "Last keydown: ArrowRight"
- And the screen reader announces "Pause"
- When I press the Left arrow button
- Then focus moves back to the "Rewind" button

## Test case 3: focus returns to the last control used

Code: `tabindex="0"`

- Given the screen reader is on
- And focus is on the "Forward" button
- When I move focus out of the toolbar and back into it
- Then focus is on the "Forward" button
- And the screen reader announces "Forward"
