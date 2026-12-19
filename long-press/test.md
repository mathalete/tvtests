---
name: Custom long press
line: Browsers have no long press event. This test builds one from the `keydown` and `keyup` events and a timer.
tested: A custom long press, built from the `keydown` and `keyup` events and a 500 millisecond timer
needs: [3]
technique: Custom techniques
kind: report
browser_check: none
related: [keydown, keyup, key-repeat, click, remote-keys]
---

## Test case 1: a short press

- Given the screen reader is off
- When I press and quickly release the Select button on "Press and hold"
- Then the page shows "Short press (click)"
- And the count on the page increases by 1

## Test case 2: a long press

- Given the screen reader is off
- When I hold the Select button on "Press and hold" for 1 second
- Then the page shows "Long press detected (500ms hold)"
- And the count on the page increases by 1

## Test case 3: a long press with the screen reader on

- Given the screen reader is on
- When I hold the Select button on "Press and hold" for 1 second
- Then the page shows "Long press detected (500ms hold)"
- And the count on the page increases by 1
