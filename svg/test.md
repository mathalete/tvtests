---
name: Inline SVG
line: The screen reader says the name of an SVG picture.
tested: An `<svg>` with `role="img"` and a `<title>`
needs: [5]
technique: Images
kind: listen
browser_check: [api SVGSVGElement]
---

## Test case 1

- Given the screen reader can move to items that cannot get keyboard focus
- When I move to the star
- Then the screen reader says "Five star rating" one time
- And the screen reader should say that it is a picture
