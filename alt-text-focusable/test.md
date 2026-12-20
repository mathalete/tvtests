---
name: `alt` attribute on an `<img>` in a button or link
line: The screen reader announces the alt text of an image inside a button or link.
tested: The `alt` attribute on an `<img>` in a `<button>` or a link
needs: [5]
technique: Images
kind: listen
browser_check: [element img, idl alt on img]
related: [alt-text-standalone, decorative-images, svg, role-img, link]
---

## Test case 1: an image in a button

- Given the screen reader is on
- When I move focus to the button
- Then the screen reader announces "Doctor Who: Season 1"
- And the screen reader should announce that it is a button, or how to select it

## Test case 2: an image in a link

- Given the screen reader is on
- When I move focus to the link
- Then the screen reader announces "Doctor Who"
- And the screen reader should announce that it is a link, or how to select it
