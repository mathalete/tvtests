---
name: `focus` event
line: The browser fires a `focus` event when an element takes focus.
tested: The `focus` event, with `onfocus`
needs: [2]
technique: Focus and interaction
kind: report
browser_check: none
related: [blur, focusin, focusout, focus-visible, role-application, row-name-on-focus, tabindex]
---

## Test case 1: the screen reader is off

- Given the screen reader is off
- When I move focus off the "Play" button and then back to it
- Then the test displays "focus event fired"
- And the count in the test increases by 1

## Test case 2: the screen reader is on

- Given the screen reader is on
- When I move focus off the "Play" button and then back to it
- Then the test displays "focus event fired"
- And the count in the test increases by 1
