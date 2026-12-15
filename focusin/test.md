---
name: Focusin event
line: The full page gets the signal when focus arrives.
tested: The `focusin` event, with `onfocusin`
needs: [2]
technique: Interaction
kind: report
browser_check: [event focusin on document]
---

## Test case 1: the screen reader is off

- Given the screen reader is off
- When I move focus to the "Home" button
- Then the page shows "focusin event fired on: Home"

## Test case 2: the screen reader is on

- Given the screen reader is on
- When I move focus to the "Home" button
- Then the page shows "focusin event fired on: Home"
