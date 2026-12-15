---
name: Name changes on focus
line: Whether you hear the new name when focus arrives
needs: [5, 2]
technique: Semantics
kind: listen
browser_check: none
---

## Test case 1

- Given a screen reader is on
- When I move to Trailer and then back to Watch now
- Then I hear "On Featured programme", "Watch now, The Listeners" and "1 of 2"
- And I do not hear "Watch now" by itself
