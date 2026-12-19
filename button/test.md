---
name: `<button>` element
line: The screen reader says the name of the button and its role.
tested: The `<button>` element
needs: [3]
technique: Forms
kind: listen
browser_check: [element button]
related: [click, disabled-state, aria-pressed, aria-expanded]
hbbtv: feature
hbbtv_text: HbbTV 2.0.4, clause 15.3.6.6. A television that has HbbTV and a screen reader must give a spoken description for a button.
---

## Test case 1: a button with text

- Given the screen reader is on
- When I move focus to the button
- Then the screen reader says "Play episode"
- And the screen reader says that it is a button, or says how to select it
