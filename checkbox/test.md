---
name: `<input type="checkbox">`
line: The screen reader says if the checkbox is ticked.
tested: The `<input type="checkbox">` element
needs: [3, 7]
technique: Forms
kind: listen
browser_check: [inputType checkbox]
related: [radio, select, range, fieldset-legend]
---

## Test case 1: a ticked checkbox

- Given the screen reader is on
- When I move focus to the checkbox
- Then the screen reader says "Enable subtitles"
- And the screen reader says that it is ticked, checked or on
- And the screen reader should say that it is a checkbox

## Test case 2: the tick is removed

- Given the screen reader is on
- When I select the checkbox
- Then the tick goes from the checkbox
- And the screen reader says that it is not ticked, not checked or off
