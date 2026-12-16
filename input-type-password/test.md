---
name: `<input type="password">`
line: The field hides the text that the viewer types.
tested: The `<input type="password">` element
needs: [3]
technique: Forms
kind: listen
browser_check: [inputType password]
related: [input-type-text, input-type-search, textarea, label]
---

## Test case 1: the name of the field

- Given the screen reader is on
- When I move focus to the field
- Then the screen reader says "PIN"
- And the screen reader should say that it is a password field, or that the text is hidden

## Test case 2: text in the field

- Given the screen reader is on
- When I type "1234" in the field with the keyboard of the television
- Then the field shows 4 dots
- And the screen reader does not say "1234"
