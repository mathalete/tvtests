---
name: `<nav>` element with `aria-label`
line: The screen reader announces the name of a navigation landmark.
tested: The `<nav>` element with `aria-label`
needs: [2]
technique: Page structure
kind: listen
browser_check: [element nav]
related: [aria-label, headings, lists, aria-owns, menu-name-on-focus]
hbbtv: recommended
hbbtv_text: HbbTV 2.0.4, clause 15.3.6.5. Recommendation: a TV with HbbTV that provides a screen reader should let the viewer navigate by the structure of the page. A TV that offers this must include the `<nav>` element.
---

## Test case 1: a navigation area with a name

- Given the screen reader is on
- When I move focus to the "TV Guide" button
- Then the screen reader announces "TV Guide"
- And the screen reader announces the name "Primary"
- And the screen reader announces that it is navigation
