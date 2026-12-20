---
name: `alt` attribute on an `<img>`
line: The screen reader announces the alt text of an image.
tested: The `alt` attribute on an `<img>`
needs: [5]
technique: Images
kind: listen
browser_check: [element img, idl alt on img]
related: [alt-text-focusable, decorative-images, svg, role-img]
---

## Test case 1: an image that does not take focus

- Given the screen reader can move to items that cannot take keyboard focus
- When I move to the image
- Then the screen reader announces "BBC iPlayer"
- And the screen reader should announce that it is an image
