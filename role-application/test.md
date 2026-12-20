---
name: `role="application"`
line: Inside the role, the arrow buttons on the remote still reach the app.
tested: The `role="application"` attribute
needs: [1]
technique: Focus and interaction
kind: report
browser_check: none
method: The test has two groups of buttons: one outside an element with `role="application"`, and one inside. To show what the role changes, it displays each `keydown` event the browser fires, which shows that a press reached the app, and each `focusin` event, which shows that keyboard focus moved. The app's script moves focus when the browser fires a `keydown` event. WAI-ARIA guidance advises against this role for standard controls such as buttons, so this test records what each platform does with it. For a group of controls, see the toolbar test.
related: [role-toolbar, roving-tabindex, aria-activedescendant, keydown, focus, spatial-nav, remote-keys]
---

## Test case 1: buttons outside `role="application"`

Control: yes

Code: `id="ra-plain"`

- Given the screen reader is on
- And focus is on the "Rewind" button
- When I press the Right arrow button
- Then the screen reader announces "Pause"
- And the test displays the events that the browser fired
- When I press the Down arrow button
- Then the test displays the events that the browser fired
- And I record which button the screen reader moved to

## Test case 2: buttons inside `role="application"`

Code: `role="application"`

- Given the screen reader is on
- When I move focus to the "Slower" button
- Then the screen reader should announce "Player controls" or that it is an application
- When I press the Right arrow button
- Then the test displays "Last keydown: ArrowRight"
- And the test should display "Last focus: Play"
- And the screen reader announces "Play"
- When I press the Down arrow button
- Then focus moves to "Stop", the button below
- And the test displays "Last keydown: ArrowDown"
- And the test should display "Last focus: Stop"
- And the screen reader announces "Stop"
