---
name: aria-describedby
line: Whether you hear a description after the name
needs: [5, 3]
technique: Semantics
kind: listen
browser_check: none
---

## Test case 1

- Given a screen reader is on
- When I move to Doctor Who and stay there
- Then I hear "Doctor Who"
- And then I hear "New and Trending" without moving again
