---
name: `role="status"`
line: The screen reader announces a new message in an element with `role="status"`.
tested: The `role="status"` attribute, with no `aria-live`
needs: [7]
technique: Announcements and notifications
kind: listen
browser_check: none
related: [assertive, polite, role-alert, output]
---

## Test case 1: a new message

- Given the screen reader is on
- When I select "Trigger status" and keep focus on the button
- Then the screen reader announces "Added to your watchlist."
