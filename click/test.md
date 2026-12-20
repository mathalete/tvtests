---
name: `click` event
line: Selecting a button with the remote triggers a `click` event.
tested: The `click` event, with `onclick`
needs: [1]
technique: Focus and interaction
kind: report
browser_check: none
related: [keydown, keyup, remote-keys, long-press, button]
---

## Test case 1: the screen reader is off

- Given the screen reader is off
- When I select the "Play" button
- Then the test displays "click event fired"
- And the count in the test increases by 1

## Test case 2: the screen reader is on

- Given the screen reader is on
- When I select the "Play" button
- Then the test displays "click event fired"
- And the count in the test increases by 1
