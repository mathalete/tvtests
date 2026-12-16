---
name: `keyup` event
line: The page gets a signal when the viewer releases a remote button.
tested: The `keyup` event, with `onkeyup`
needs: [1]
technique: Interaction
kind: report
browser_check: none
related: [keydown, click, remote-keys, long-press]
arrow_script: off
---

## Test case 1: the screen reader is off

- Given the screen reader is off
- And focus is on the "Press and release any key" button
- When I press and release the Down arrow button
- Then the page shows "keyup fired: ArrowDown (40)"
- And the count on the page goes up by 1

## Test case 2: the screen reader is on

- Given the screen reader is on
- And focus is on the "Press and release any key" button
- When I press and release the Down arrow button
- Then the page shows "keyup fired: ArrowDown (40)"
- And the count on the page goes up by 1
