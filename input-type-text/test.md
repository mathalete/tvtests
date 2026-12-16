---
name: `<input type="text">`
line: The viewer can type text in the field.
tested: The `<input type="text">` element
needs: [3]
technique: Forms
kind: listen
browser_check: [inputType text]
related: [input-type-search, input-type-password, textarea, label]
---

## Test case 1: the name of the field

- Given the screen reader is on
- When I move focus to the field
- Then the screen reader says "Programme name"
- And the screen reader says that it is a text field, or says how to type in it

## Test case 2: the keyboard opens

- Given the screen reader is on
- When I select the field
- Then the keyboard of the television opens

## Test case 3: text in the field

- Given the screen reader is on
- When I type "news" in the field with the keyboard of the television
- Then the field shows "news"
- And the screen reader says the letters, or says "news"
