---
name: `<button>` element
line: The screen reader announces the button's name and role.
tested: The `<button>` element
needs: [3]
technique: Forms
kind: listen
browser_check: [element button]
related: [click, disabled-state, aria-pressed, aria-expanded, aria-current, aria-disabled, dialog, link, role-toolbar, tabindex]
hbbtv: feature
hbbtv_text: HbbTV 2.0.4, clause 15.3.6.6. Conditional requirement: a TV with HbbTV that provides a screen reader must provide a spoken description for a button.
---

## Test case 1: a button with text

- Given the screen reader is on
- When I move focus to the button
- Then the screen reader announces "Play episode"
- And the screen reader announces that it is a button, or how to select it
