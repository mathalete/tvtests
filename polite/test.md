---
name: `aria-live="polite"`
line: The screen reader says a new message that the page marks as not urgent.
tested: The `aria-live="polite"` attribute, with no `role`
needs: [7, 4]
technique: Notifications
kind: listen
browser_check: none
related: [assertive, role-alert, role-status, output]
---

## Test case 1: a new message

- Given the screen reader is on
- When I select "Load Content" and stay on the button
- Then the screen reader says "Loading complete. 12 items loaded."
