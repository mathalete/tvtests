---
name: Focus event
line: The page gets a signal when an item gets focus.
tested: The `focus` event, with `onfocus`
needs: [2]
technique: Interaction
kind: report
browser_check: [event focus on button]
---

## Test case 1: the screen reader is off

- Given the screen reader is off
- When I move focus to the "Play" button
- Then the page shows "focus event fired"

## Test case 2: the screen reader is on

- Given the screen reader is on
- When I move focus to the "Play" button
- Then the page shows "focus event fired"
