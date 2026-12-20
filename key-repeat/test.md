---
name: Held button: repeated `keydown` events
line: The browser fires repeated `keydown` events while the viewer holds an arrow button on the remote. The test also shows whether the Select button repeats.
tested: Repeated `keydown` events while the Select button or the Right arrow button is held, and their rate
needs: [3]
technique: Focus and interaction
kind: report
browser_check: none
related: [keydown, keyup, long-press]
---

## Test case 1: the Select button is held

- Given the screen reader is off
- And the TV's setting for slower button repeats is off
- When I hold the Select button on "Hold Select" for 3 seconds, then release it
- Then the test displays the number of repeated `keydown` events for the Select button

## Test case 2: the Select button, with slower repeats on

- Given the screen reader is off
- And the TV's setting for slower button repeats is on
- When I hold the Select button on "Hold Select" for 3 seconds, then release it
- Then the test displays the number of repeated `keydown` events for the Select button with the setting on

## Test case 3: the Right arrow button is held

- Given the screen reader is off
- And the TV's setting for slower button repeats is off
- When I hold the Right arrow button on "Hold Right" for 3 seconds, then release it
- Then the second line of the test shows "Repeated keydown events" with a number above 0
- And the second line shows "Repeats in each second" with a number
- And focus stays on "Hold Right"

## Test case 4: the Right arrow button, with slower repeats on

- Given the screen reader is off
- And the TV's setting for slower button repeats is on
- When I hold the Right arrow button on "Hold Right" for 3 seconds, then release it
- Then the number for "Repeats in each second" is lower than in test case 3

## Test case 5: the Right arrow button, with the screen reader on

- Given the screen reader is on
- And the TV's setting for slower button repeats is off
- When I hold the Right arrow button on "Hold Right" for 3 seconds, then release it
- Then the second line of the test shows "Repeated keydown events" with a number above 0
- And focus stays on "Hold Right"
