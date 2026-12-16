---
name: `role="status"`
line: The screen reader says a new status message.
tested: The `role="status"` attribute, with no `aria-live`
needs: [7]
technique: Notifications
kind: listen
browser_check: none
related: [assertive, polite, role-alert, output]
---

## Test case 1: a new message

- Given the screen reader is on
- When I select "Trigger status" and stay on the button
- Then the screen reader says "Added to your watchlist."
