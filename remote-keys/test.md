---
name: Remote buttons
line: The test lists the remote control buttons that reach the app.
tested: The `keydown` and `keyup` events on `document`
needs: [1]
technique: Focus and interaction
kind: report
browser_check: none
related: [keydown, keyup, click, long-press, hbbtv-button-response, role-application, spatial-nav]
---

## Test case 1: a button on the remote

- Given the screen reader is off
- When I press and release a button on the remote
- Then the list in the test shows a "keydown" line and a "keyup" line for the button
- And each line shows the key and the keyCode of the button
