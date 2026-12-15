---
name: Blur event
line: The page gets a signal when an item loses focus.
tested: The `blur` event, with `onblur`
needs: [2]
technique: Interaction
kind: report
browser_check: [event blur on button]
---

## Test case 1: the screen reader is off

- Given the screen reader is off
- When I move focus to "Focus me first" and then to "Then focus me"
- Then the page shows "blur event fired"

## Test case 2: the screen reader is on

- Given the screen reader is on
- When I move focus to "Focus me first" and then to "Then focus me"
- Then the page shows "blur event fired"
