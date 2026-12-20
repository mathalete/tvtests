---
name: `focusin` event
line: The browser fires a `focusin` event, which bubbles, when an element takes focus.
tested: The `focusin` event, with `onfocusin`
needs: [2]
technique: Focus and interaction
kind: report
browser_check: none
related: [focus, blur, focusout, focus-visible]
---

## Test case 1: the screen reader is off

- Given the screen reader is off
- When I move focus to the "Settings" button
- Then the test displays "focusin event fired on: Settings"
- And the count in the test increases by 1

## Test case 2: the screen reader is on

- Given the screen reader is on
- When I move focus to the "Settings" button
- Then the test displays "focusin event fired on: Settings"
- And the count in the test increases by 1
