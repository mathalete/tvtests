---
name: `<select>` element
line: The viewer can select an option from a list.
tested: The `<select>` element
needs: [3, 6]
technique: Forms
kind: listen
browser_check: [element select, element option]
related: [checkbox, radio, range, fieldset-legend]
---

## Test case 1: the name and the selected option

- Given the screen reader is on
- When I move focus to the select element
- Then the screen reader says "Video quality"
- And the screen reader says "HD"
- And the screen reader says that it is a list of options, a combo box or a pop-up button, or says how to open it

## Test case 2: a different option

- Given the screen reader is on
- When I select the select element and then select "SD"
- Then the select element shows "SD"
- And the screen reader says "SD"
