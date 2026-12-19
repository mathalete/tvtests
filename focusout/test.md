---
name: `focusout` event
line: The browser fires a `focusout` event, which bubbles, when an element loses focus.
tested: The `focusout` event, with `onfocusout`
needs: [2]
technique: Focus and interaction
kind: report
browser_check: none
related: [focus, blur, focusin, focus-visible]
---

## Test case 1: the screen reader is off

- Given the screen reader is off
- When I move focus from the "Home" button to the "Settings" button
- Then the page shows "focusout event fired on: Home"
- And the count on the page increases by 1

## Test case 2: the screen reader is on

- Given the screen reader is on
- When I move focus from the "Home" button to the "Settings" button
- Then the page shows "focusout event fired on: Home"
- And the count on the page increases by 1
