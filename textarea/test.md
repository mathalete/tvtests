---
name: `<textarea>` element
line: The screen reader says the name of the text area and the text in it.
tested: The `<textarea>` element
needs: [3]
technique: Forms
kind: listen
browser_check: [element textarea]
related: [input-type-text, input-type-search, input-type-password, label]
---

## Test case 1: the name of the text area

- Given the screen reader is on
- When I move focus to the text area
- Then the screen reader says "Your feedback"
- And the screen reader says that it is a text area or a text field, or says how to type in it

## Test case 2: text in the text area

- Given the screen reader is on
- When I type "news" in the text area with the keyboard of the television
- Then the text area shows "news"
- And the screen reader says the letters, or says "news"
