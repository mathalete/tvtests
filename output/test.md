---
name: `<output>` element
line: The screen reader says new text in an output element.
tested: The `<output>` element, with no `role` and no `aria-live`
needs: [7, 4]
technique: Notifications
kind: listen
browser_check: [element output]
related: [assertive, polite, role-alert, role-status]
---

## Test case 1: a new message

- Given the screen reader is on
- When I select "Add a programme" and stay on the button
- Then the screen reader says "Total: 3 programmes."
