---
name: Polite message
line: Whether the message waits for other speech to finish
needs: [7, 4]
technique: Notifications
kind: listen
browser_check: none
---

## Test case 1

- Given a screen reader is on
- When I press Load Content and stay on the button
- Then I hear "Loading complete. 12 items loaded." without moving
