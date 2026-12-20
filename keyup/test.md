---
name: `keyup` event
line: The app receives a `keyup` event when a remote control button is released.
tested: The `keyup` event, with `onkeyup`
needs: [1]
technique: Focus and interaction
kind: report
browser_check: none
related: [keydown, click, remote-keys, long-press, key-repeat]
arrow_script: off
---

## Test case 1: the screen reader is off

- Given the screen reader is off
- And focus is on the "Press and release any key" button
- When I press and release the Down arrow button
- Then the test displays "keyup fired: ArrowDown (40)"
- And the count in the test increases by 1

## Test case 2: the screen reader is on

- Given the screen reader is on
- And focus is on the "Press and release any key" button
- When I press and release the Down arrow button
- Then the test displays "keyup fired: ArrowDown (40)"
- And the count in the test increases by 1
