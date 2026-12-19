---
name: `aria-disabled` attribute
line: The screen reader says that a button is not available, and the viewer can move to the button.
tested: The `aria-disabled` attribute on a `<button>`
needs: [3, 7]
technique: Semantics
kind: listen
browser_check: none
related: [disabled-state, aria-pressed, aria-expanded, button]
hbbtv: feature
hbbtv_text: HbbTV 2.0.4, clause 15.3.6.7. A television that has HbbTV and a screen reader must say the state of `aria-disabled`.
---

## Test case 1: a button with `aria-disabled="true"`

Code: `aria-disabled="true"`

- Given the screen reader is on
- When I move focus to the "Play episode" button
- Then the screen reader says "Play episode"
- And the screen reader says that it is disabled, dimmed or not available

## Test case 2: a button without the attribute

Control: yes

Code: `Add to Watchlist`

- Given the screen reader is on
- When I move focus to the "Add to Watchlist" button
- Then the screen reader says "Add to Watchlist"
- And the screen reader does not say that it is disabled, dimmed or not available
