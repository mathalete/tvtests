---
name: `<input type="checkbox">`
line: The screen reader announces whether the checkbox is checked.
tested: The `<input type="checkbox">` element
needs: [3, 7]
technique: Forms
kind: listen
browser_check: [inputType checkbox]
related: [radio, select, fieldset-legend]
---

## Test case 1: a checked checkbox

- Given the screen reader is on
- When I move focus to the checkbox
- Then the screen reader announces "Enable subtitles"
- And the screen reader announces that it is ticked, checked or on
- And the screen reader should announce that it is a checkbox

## Test case 2: the viewer unchecks the checkbox

- Given the screen reader is on
- When I select the checkbox
- Then the checkbox no longer shows a tick
- And the screen reader announces that it is not ticked, not checked or off
