---
name: Custom long press
line: The browser has no long press. This is a custom long press, from the `keydown` and `keyup` events and a timer.
tested: A custom long press, from the `keydown` and `keyup` events and a timer of 500 milliseconds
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
- And the count on the page goes up by 1

## Test case 2: a long press

- Given the screen reader is off
- When I hold the Select button on "Press and hold" for 1 second
- Then the page shows "Long press detected (500ms hold)"
- And the count on the page goes up by 1

## Test case 3: a long press with the screen reader on

- Given the screen reader is on
- When I hold the Select button on "Press and hold" for 1 second
- Then the page shows "Long press detected (500ms hold)"
- And the count on the page goes up by 1
