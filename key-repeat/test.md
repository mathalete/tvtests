---
name: Held button: repeated `keydown` events
line: The browser fires repeated `keydown` events while the viewer holds a remote control button.
tested: Repeated `keydown` events while the Select button is held, and their rate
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
- Then the page shows "Repeated keydown events" with a number above 0
- And the page shows "Repeats in each second" with a number

## Test case 2: the TV's setting for slower repeats is on

- Given the screen reader is off
- And the TV's setting for slower button repeats is on
- When I hold the Select button on "Hold Select" for 3 seconds, then release it
- Then the number for "Repeats in each second" is lower than in test case 1
