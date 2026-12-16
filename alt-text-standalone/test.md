---
name: `alt` attribute on an `<img>`
line: The screen reader says the alt text of a picture.
tested: The `alt` attribute on an `<img>`
needs: [5]
technique: Images
kind: listen
browser_check: [element img, idl alt on img]
related: [alt-text-focusable, decorative-images, svg, role-img]
---

## Test case 1

- Given the screen reader can move to items that cannot get keyboard focus
- When I move to the picture
- Then the screen reader says "BBC iPlayer"
- And the screen reader should say that it is a picture
