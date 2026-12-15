---
name: Polite message
line: The screen reader says the message after other speech stops.
tested: The `aria-live="polite"` attribute with `role="status"`
needs: [7, 4]
technique: Notifications
kind: listen
browser_check: none
---

## Test case 1

- Given the screen reader is on
- When I select "Load Content" and stay on the button
- Then the screen reader says "Loading complete. 12 items loaded."
