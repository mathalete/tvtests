---
name: `aria-live="polite"`
line: The screen reader says a new message that the page marks as not urgent.
tested: The `aria-live="polite"` attribute, with no `role`
needs: [7, 4]
technique: Notifications
kind: listen
browser_check: none
related: [assertive, role-alert, role-status, output]
hbbtv: feature
hbbtv_text: HbbTV 2.0.4, clause 15.3.6.7. A television that has HbbTV and a screen reader must read an `aria-live` region when its content changes.
---

## Test case 1: a new message

- Given the screen reader is on
- When I select "Load Content" and stay on the button
- Then the screen reader says "Loading complete. 12 items loaded."
