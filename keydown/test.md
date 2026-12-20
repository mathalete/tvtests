---
name: `keydown` event
line: The app receives a `keydown` event when a remote control button is pressed.
tested: The `keydown` event, with `onkeydown`
needs: [1]
technique: Focus and interaction
kind: report
browser_check: none
related: [keyup, key-repeat, click, remote-keys, long-press, role-application, spatial-nav]
arrow_script: off
---

## Test case 1: the screen reader is off

- Given the screen reader is off
- And focus is on the "Press any key" button
- When I press and release the Down arrow button
- Then the test displays "keydown fired: ArrowDown (40)"
- And the count in the test increases by 1

## Test case 2: the screen reader is on

- Given the screen reader is on
- And focus is on the "Press any key" button
- When I press and release the Down arrow button
- Then the test displays "keydown fired: ArrowDown (40)"
- And the count in the test increases by 1
