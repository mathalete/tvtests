---
name: `<svg>` element with `role="img"` and `<title>`
line: The screen reader announces the accessible name of an SVG image.
tested: An `<svg>` with `role="img"` and a `<title>`
needs: [5]
technique: Images
kind: listen
browser_check: [api SVGSVGElement]
related: [alt-text-standalone, alt-text-focusable, decorative-images, role-img]
---

## Test case 1: an SVG image with a title

- Given the screen reader can move to items that cannot take keyboard focus
- When I move to the star
- Then the screen reader announces "Five star rating" once
- And the screen reader should announce that it is an image
