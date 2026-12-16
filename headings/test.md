---
name: `<h3>` element
line: The screen reader says each heading and its level.
tested: The `<h3>` element
needs: [2]
technique: Structure
kind: listen
browser_check: [element h3]
related: [landmarks, lists, aria-owns, role-tab]
---

## Test case 1: a level 3 heading

- Given the screen reader can move to items that cannot get keyboard focus
- When I move to the heading
- Then the screen reader says "Most popular"
- And the screen reader says that it is a heading
- And the screen reader says that it is level 3
