---
name: Focusout event
line: The full page gets the signal when focus goes.
tested: The `focusout` event, with `onfocusout`
needs: [2]
technique: Interaction
kind: report
browser_check: [event focusout on document]
---

## Test case 1: the screen reader is off

- Given the screen reader is off
- When I move focus to the "Home" button and then to the "Settings" button
- Then the page shows "focusout event fired on: Home"

## Test case 2: the screen reader is on

- Given the screen reader is on
- When I move focus to the "Home" button and then to the "Settings" button
- Then the page shows "focusout event fired on: Home"
