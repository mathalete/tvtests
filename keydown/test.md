---
name: `keydown` event
line: The page gets a signal when the viewer presses a remote button.
tested: The `keydown` event, with `onkeydown`
needs: [1]
technique: Interaction
kind: report
browser_check: none
related: [keyup, key-repeat, click, remote-keys, long-press]
arrow_script: off
---

## Test case 1: the screen reader is off

- Given the screen reader is off
- And focus is on the "Press any key" button
- When I press and release the Down arrow button
- Then the page shows "keydown fired: ArrowDown (40)"
- And the count on the page goes up by 1

## Test case 2: the screen reader is on

- Given the screen reader is on
- And focus is on the "Press any key" button
- When I press and release the Down arrow button
- Then the page shows "keydown fired: ArrowDown (40)"
- And the count on the page goes up by 1
