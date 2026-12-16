---
name: `aria-current` attribute
line: The screen reader says which menu item is the current page.
tested: The `aria-current="page"` attribute on a link
needs: [2]
technique: Semantics
kind: listen
browser_check: none
related: [aria-expanded, aria-pressed, disabled-state, button]
---

## Test case 1: the link for the current page

Code: `aria-current="page"`

- Given the screen reader is on
- When I move focus to the "Home" link
- Then the screen reader says "Home"
- And the screen reader says that it is the current page
- And the screen reader should say that it is a link, or say how to select it

## Test case 2: a link for a different page

Control: yes

Code: `>About<`

- Given the screen reader is on
- When I move focus to the "About" link
- Then the screen reader says "About"
- And the screen reader does not say that it is the current page
