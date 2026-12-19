---
name: `<nav>` element
line: The screen reader says the name of a navigation area.
tested: The `<nav>` element with `aria-label`
needs: [2]
technique: Structure
kind: listen
browser_check: [element nav]
related: [aria-label, headings, lists, aria-owns]
hbbtv: recommended
hbbtv_text: HbbTV 2.0.4, clause 15.3.6.5. A television that has HbbTV and a screen reader should let the viewer move by the structure of the page. A television that does this must include the `<nav>` element.
---

## Test case 1: a navigation area with a name

- Given the screen reader is on
- When I move focus to the "TV Guide" button
- Then the screen reader says "TV Guide"
- And the screen reader says the name "Primary"
- And the screen reader says that it is navigation
