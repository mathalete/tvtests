---
name: `role="alert"`
line: The screen reader announces a new message in an element with `role="alert"`.
tested: The `role="alert"` attribute, with no `aria-live`
needs: [7]
technique: Announcements and notifications
kind: listen
browser_check: none
related: [assertive, polite, role-status, output, aria-invalid]
---

## Test case 1: a new message

- Given the screen reader is on
- When I select "Trigger alert" and keep focus on the button
- Then the screen reader announces "Connection lost. Trying to reconnect."
