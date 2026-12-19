---
name: `aria-live="assertive"`
line: The screen reader announces a new message in an assertive live region.
tested: The `aria-live="assertive"` attribute, with no `role`
needs: [7, 4]
technique: Announcements and notifications
kind: listen
browser_check: none
related: [polite, role-alert, role-status, output]
hbbtv: feature
hbbtv_text: HbbTV 2.0.4, clause 15.3.6.7. Conditional requirement: a TV with HbbTV that provides a screen reader must read an `aria-live` region when its content changes.
---

## Test case 1: a new message

- Given the screen reader is on
- When I select "Trigger Error" and keep focus on the button
- Then the screen reader announces "Error: Connection lost."
