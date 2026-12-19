---
name: `alt=""` attribute
line: The screen reader ignores images with an empty `alt` attribute.
tested: An `<img>` with an empty `alt=""` attribute
needs: [7]
technique: Images
kind: listen
browser_check: [element img, idl alt on img]
related: [alt-text-standalone, alt-text-focusable, svg, role-img]
---

## Test case 1: an image between text

Code: `decorative-divider.svg`

- Given the screen reader can move to items that cannot take keyboard focus
- When I move from "Settings" to "Account preferences"
- Then the screen reader does not announce an image, a graphic or a file name

## Test case 2: an image in a button

Code: `star-icon.svg`

- Given the screen reader is on
- When I move focus to the "Favourite" button
- Then the screen reader announces "Favourite"
- And the screen reader does not announce an image, a graphic or a file name
