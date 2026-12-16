---
name: `aria-live="assertive"`
line: The screen reader says a new message that the page marks as urgent.
tested: The `aria-live="assertive"` attribute, with no `role`
needs: [7, 4]
technique: Notifications
kind: listen
browser_check: none
related: [polite, role-alert, role-status, output]
---

## Test case 1: a new message

- Given the screen reader is on
- When I select "Trigger Error" and stay on the button
- Then the screen reader says "Error: Connection lost."
