---
name: Page title
line: The screen reader says the page title when the title changes.
tested: The `document.title` property, set by `onclick`
needs: [2]
technique: Navigation
kind: listen
browser_check: none
---

## Test case 1: the title changes

- Given the screen reader is on
- When I select "Change the document title"
- Then the screen reader says the new title, which starts with "Changed"
