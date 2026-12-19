---
name: `<input type="range">`
line: The screen reader announces the slider's value.
tested: The `<input type="range">` element
needs: [3, 7]
technique: Forms
kind: listen
browser_check: [inputType range]
related: [progressbar, select, checkbox]
---

## Test case 1: the name and the value

- Given the screen reader is on
- When I move focus to the slider
- Then the screen reader announces "Volume"
- And the screen reader announces "50"
- And the screen reader announces that it is a slider

## Test case 2: the value changes

Code: `oninput`

- Given the screen reader is on
- And focus is on the slider
- When I press the Right arrow button
- Then the page shows "Value: 51"
- And the screen reader announces "51"
