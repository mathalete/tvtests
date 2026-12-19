---
name: `aria-live="polite"`
line: The screen reader announces a new message in a polite live region.
tested: The `aria-live="polite"` attribute, with no `role`
needs: [7, 4]
technique: Announcements and notifications
kind: listen
browser_check: none
related: [assertive, role-alert, role-status, output]
hbbtv: feature
hbbtv_text: HbbTV 2.0.4, clause 15.3.6.7. Conditional requirement: a TV with HbbTV that provides a screen reader must read an `aria-live` region when its content changes.
---

## Test case 1: a new message

- Given the screen reader is on
- When I select "Load Content" and keep focus on the button
- Then the screen reader announces "Loading complete. 12 items loaded."
