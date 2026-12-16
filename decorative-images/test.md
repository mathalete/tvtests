---
name: `alt=""` attribute
line: The screen reader does not say a picture that has an empty alt attribute.
tested: An `<img>` with an empty `alt=""` attribute
needs: [7]
technique: Images
kind: listen
browser_check: [element img, idl alt on img]
related: [alt-text-standalone, alt-text-focusable, svg, role-img]
---

## Test case 1: a picture between text

Code: `decorative-divider.svg`

- Given the screen reader can move to items that cannot get keyboard focus
- When I move from "Settings" to "Account preferences"
- Then the screen reader does not say a picture, an image or a file name

## Test case 2: a picture in a button

Code: `star-icon.svg`

- Given the screen reader is on
- When I move focus to the "Favourite" button
- Then the screen reader says "Favourite"
- And the screen reader does not say a picture, an image or a file name
