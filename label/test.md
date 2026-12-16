---
name: `<label>` element
line: The screen reader says the label of a field.
tested: The `<label>` element with the `for` attribute
needs: [3]
technique: Forms
kind: listen
browser_check: [element label, idl htmlFor on label]
related: [input-type-text, aria-label, aria-labelledby, fieldset-legend]
depends_on: [input-type-text]
---

## Test case 1: a text field with a label

- Given the screen reader is on
- When I move focus to the field
- Then the screen reader says "Search programmes"
