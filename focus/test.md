---
name: `focus` event
line: The page gets a signal when an item gets focus.
tested: The `focus` event, with `onfocus`
needs: [2]
technique: Interaction
kind: report
browser_check: none
related: [blur, focusin, focusout, focus-visible]
---

## Test case 1: the screen reader is off

- Given the screen reader is off
- When I move focus off the "Play" button and then back to it
- Then the page shows "focus event fired"
- And the count on the page goes up by 1

## Test case 2: the screen reader is on

- Given the screen reader is on
- When I move focus off the "Play" button and then back to it
- Then the page shows "focus event fired"
- And the count on the page goes up by 1
