---
name: `<h3>` element
line: The screen reader says each heading and its level.
tested: The `<h3>` element
needs: [2]
technique: Structure
kind: listen
browser_check: [element h3]
related: [landmarks, lists, aria-owns, role-tab]
hbbtv: recommended
hbbtv_text: HbbTV 2.0.4, clause 15.3.6.5. A television that has HbbTV and a screen reader should let the viewer move by the structure of the page. A television that does this must include headings.
---

## Test case 1: a level 3 heading

- Given the screen reader can move to items that cannot get keyboard focus
- When I move to the heading
- Then the screen reader says "Most popular"
- And the screen reader says that it is a heading
- And the screen reader says that it is level 3
