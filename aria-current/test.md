---
name: `aria-current` attribute
line: The screen reader identifies the current page in a navigation menu.
tested: The `aria-current="page"` attribute on a link
needs: [2]
technique: Semantics
kind: listen
browser_check: none
related: [aria-expanded, aria-pressed, disabled-state, button, aria-selected, link, menu-name-on-focus]
---

## Test case 1: the link for the current page

Code: `aria-current="page"`

- Given the screen reader is on
- When I move focus to the "Home" link
- Then the screen reader announces "Home"
- And the screen reader announces that it is the current page
- And the screen reader should announce that it is a link, or how to select it

## Test case 2: a link for a different page

Control: yes

Code: `>About<`

- Given the screen reader is on
- When I move focus to the "About" link
- Then the screen reader announces "About"
- And the screen reader does not announce that it is the current page
