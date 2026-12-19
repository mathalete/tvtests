---
name: `<textarea>` element
line: The screen reader announces the text area's name and its contents.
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
- Then the screen reader announces "Your feedback"
- And the screen reader announces that it is a text area or a text field, or how to type in it

## Test case 2: text in the text area

- Given the screen reader is on
- When I type "news" in the text area with the TV's on-screen keyboard
- Then the text area shows "news"
- And the screen reader announces the letters, or "news"
