---
name: Alt text on a link
line: Whether you hear the picture description on the link
needs: [5]
technique: Images
kind: listen
browser_check: [element img, idl alt on img]
---

## Test case 1: a picture in a button

- Given the screen reader is on
- When I move focus to the button
- Then the screen reader says "Doctor Who: Season 1"

## Test case 2: a picture in a link

- Given the screen reader is on
- When I move focus to the link
- Then the screen reader says "Doctor Who"
