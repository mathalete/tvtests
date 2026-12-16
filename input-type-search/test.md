---
name: `<input type="search">`
line: The viewer can type a search in the field.
tested: The `<input type="search">` element
needs: [1, 3]
technique: Forms
kind: listen
browser_check: [inputType search]
related: [input-type-text, input-type-password, textarea, label]
---

## Test case 1: the name of the field

- Given the screen reader is on
- When I move focus to the field
- Then the screen reader says "Search"
- And the screen reader says that it is a search field or a text field, or says how to type in it
- And the screen reader should say "Find a show"

## Test case 2: text in the field

- Given the screen reader is on
- When I type "news" in the field with the keyboard of the television
- Then the field shows "news"
- And the screen reader says the letters, or says "news"
