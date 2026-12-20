---
name: `<input type="text">`
line: The viewer can enter text in the field.
tested: The `<input type="text">` element
needs: [3]
technique: Forms
kind: listen
browser_check: [inputType text]
related: [input-type-search, input-type-password, textarea, label, aria-invalid]
---

## Test case 1: the name of the field

- Given the screen reader is on
- When I move focus to the field
- Then the screen reader announces "Programme name"
- And the screen reader announces that it is a text field, or how to type in it

## Test case 2: the keyboard opens

- Given the screen reader is on
- When I select the field
- Then the TV's on-screen keyboard opens

## Test case 3: text in the field

- Given the screen reader is on
- When I type "news" in the field with the TV's on-screen keyboard
- Then the field shows "news"
- And the screen reader announces the letters, or "news"
