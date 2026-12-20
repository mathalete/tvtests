---
name: `<select>` element
line: The viewer can choose an option from a `<select>` element.
tested: The `<select>` element
needs: [3, 6]
technique: Forms
kind: listen
browser_check: [element select, element option]
related: [checkbox, radio, fieldset-legend]
---

## Test case 1: the name and the selected option

- Given the screen reader is on
- When I move focus to the select element
- Then the screen reader announces "Video quality"
- And the screen reader announces "HD"
- And the screen reader announces that it is a list of options, a combo box or a pop-up button, or how to open it

## Test case 2: the viewer chooses a different option

- Given the screen reader is on
- When I select the select element and then select "SD"
- Then the select element shows "SD"
- And the screen reader announces "SD"
