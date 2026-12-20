---
name: `<h3>` element
line: The screen reader announces a heading and its level.
tested: The `<h3>` element
needs: [2]
technique: Page structure
kind: listen
browser_check: [element h3]
related: [landmarks, lists, dialog, row-name-on-focus, tabindex]
hbbtv: recommended
hbbtv_text: HbbTV 2.0.4, clause 15.3.6.5. Recommendation: a TV with HbbTV that provides a screen reader should let the viewer navigate by the structure of the page. A TV that offers this must include headings.
---

## Test case 1: a level 3 heading

- Given the screen reader can move to items that cannot take keyboard focus
- When I move to the heading
- Then the screen reader announces "Most popular"
- And the screen reader announces that it is a heading
- And the screen reader announces that it is level 3
