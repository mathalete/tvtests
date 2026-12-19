---
name: `<input type="search">`
line: The viewer can enter a search term in the field.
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
- Then the screen reader announces "Search"
- And the screen reader announces that it is a search field or a text field, or how to type in it
- And the screen reader should announce "Find a show"

## Test case 2: text in the field

- Given the screen reader is on
- When I type "news" in the field with the TV's on-screen keyboard
- Then the field shows "news"
- And the screen reader announces the letters, or "news"
