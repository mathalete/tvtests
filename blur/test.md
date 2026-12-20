---
name: `blur` event
line: The browser fires a `blur` event when an element loses focus.
tested: The `blur` event, with `onblur`
needs: [2]
technique: Focus and interaction
kind: report
browser_check: none
related: [focus, focusin, focusout, focus-visible]
---

## Test case 1: the screen reader is off

- Given the screen reader is off
- When I move focus to "Focus me first" and then to "Then focus me"
- Then the test displays "blur event fired"
- And the count in the test increases by 1

## Test case 2: the screen reader is on

- Given the screen reader is on
- When I move focus to "Focus me first" and then to "Then focus me"
- Then the test displays "blur event fired"
- And the count in the test increases by 1
