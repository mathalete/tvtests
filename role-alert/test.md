---
name: `role="alert"`
line: The screen reader says a new alert.
tested: The `role="alert"` attribute, with no `aria-live`
needs: [7]
technique: Notifications
kind: listen
browser_check: none
related: [assertive, polite, role-status, output]
---

## Test case 1: a new message

- Given the screen reader is on
- When I select "Trigger alert" and stay on the button
- Then the screen reader says "Connection lost. Trying to reconnect."
