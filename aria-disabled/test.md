---
name: `aria-disabled` attribute
line: The screen reader announces that a button is unavailable, and the button can still take focus.
tested: The `aria-disabled` attribute on a `<button>`
needs: [3, 7]
technique: Semantics
kind: listen
browser_check: none
related: [disabled-state, aria-pressed, aria-expanded, button]
hbbtv: feature
hbbtv_text: HbbTV 2.0.4, clause 15.3.6.7. Conditional requirement: a TV with HbbTV that provides a screen reader must convey the state of `aria-disabled`.
---

## Test case 1: a button with `aria-disabled="true"`

Code: `aria-disabled="true"`

- Given the screen reader is on
- When I move focus to the "Play episode" button
- Then the screen reader announces "Play episode"
- And the screen reader announces that it is disabled, dimmed or not available

## Test case 2: a button without the attribute

Control: yes

Code: `Add to Watchlist`

- Given the screen reader is on
- When I move focus to the "Add to Watchlist" button
- Then the screen reader announces "Add to Watchlist"
- And the screen reader does not announce that it is disabled, dimmed or not available
