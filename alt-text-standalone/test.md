---
name: Alt text on a picture
line: Whether you hear the description of a picture on its own
needs: [5]
technique: Images
kind: listen
browser_check: [element img, idl alt on img]
---

## Test case 1

- Given the screen reader can move to items that cannot get focus
- When I move to the picture
- Then the screen reader says "BBC iPlayer"

- Given the screen reader moves only to items that can get focus
- When I move through the page
- Then the picture does not get focus
- And the screen reader says nothing for the picture
