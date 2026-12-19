---
name: `<output>` element
line: The screen reader announces new text in an `<output>` element.
tested: The `<output>` element, with no `role` and no `aria-live`
needs: [7, 4]
technique: Announcements and notifications
kind: listen
browser_check: [element output]
related: [assertive, polite, role-alert, role-status]
---

## Test case 1: a new message

- Given the screen reader is on
- When I select "Add a programme" and keep focus on the button
- Then the screen reader announces "Total: 3 programmes."
