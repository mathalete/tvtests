---
name: `aria-invalid` attribute
line: The screen reader announces that the field contains an error.
tested: The `aria-invalid="true"` attribute on an `<input type="text">`
needs: [7]
technique: Forms
kind: listen
browser_check: none
related: [input-type-text, label, role-alert]
depends_on: [input-type-text]
---

## Test case 1: a field with an error

- Given the screen reader is on
- When I move focus to the field
- Then the screen reader announces "Email address"
- And the screen reader announces that the field is invalid, or has an error
- And the screen reader should announce "Enter a valid email address."
