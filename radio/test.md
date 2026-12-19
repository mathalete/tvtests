---
name: `<input type="radio">`
line: The screen reader announces which radio button is selected.
tested: The `<input type="radio">` element
needs: [3, 6]
technique: Forms
kind: listen
browser_check: [inputType radio]
related: [checkbox, select, range, fieldset-legend]
---

## Test case 1: the selected radio button

Code: `id="hd"`

- Given the screen reader is on
- When I move focus to the "HD" radio button
- Then the screen reader announces "HD"
- And the screen reader announces that it is selected
- And the screen reader announces that it is a radio button
- And the screen reader should announce that it is 2 of 3

## Test case 2: a radio button that is not selected

Control: yes

Code: `id="sd"`

- Given the screen reader is on
- When I move focus to the "SD" radio button
- Then the screen reader announces "SD"
- And the screen reader does not announce that it is selected
