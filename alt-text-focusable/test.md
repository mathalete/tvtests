---
name: `alt` attribute on an `<img>` in a button or link
line: The screen reader says the alt text of a picture in a control.
tested: The `alt` attribute on an `<img>` in a `<button>` or a link
needs: [5]
technique: Images
kind: listen
browser_check: [element img, idl alt on img]
related: [alt-text-standalone, decorative-images, svg, role-img]
---

## Test case 1: a picture in a button

- Given the screen reader is on
- When I move focus to the button
- Then the screen reader says "Doctor Who: Season 1"
- And the screen reader should say that it is a button, or say how to select it

## Test case 2: a picture in a link

- Given the screen reader is on
- When I move focus to the link
- Then the screen reader says "Doctor Who"
- And the screen reader should say that it is a link, or say how to select it
