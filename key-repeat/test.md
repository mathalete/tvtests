---
name: Held button: repeated `keydown` events
line: The page gets the `keydown` event again and again while the viewer holds a remote button.
tested: Repeated `keydown` events while the Select button is held, and how fast they come
needs: [3]
technique: Interaction
kind: report
browser_check: none
related: [keydown, keyup, long-press]
---

## Test case 1: the Select button is held

- Given the screen reader is off
- And the setting of the television for slower button repeats is off
- When I hold the Select button on "Hold Select" for 3 seconds, then release it
- Then the page shows "Repeated keydown events" with a number above 0
- And the page shows "Repeats in each second" with a number

## Test case 2: the television's setting for slower repeats is on

- Given the screen reader is off
- And the setting of the television for slower button repeats is on
- When I hold the Select button on "Hold Select" for 3 seconds, then release it
- Then the number for "Repeats in each second" is lower than in test case 1
