---
name: `aria-pressed` attribute
line: The screen reader says if a button is on or off.
tested: The `aria-pressed` attribute on a `<button>`
needs: [4, 7]
technique: Semantics
kind: listen
browser_check: none
related: [aria-expanded, aria-current, disabled-state, button]
hbbtv: feature
hbbtv_text: HbbTV 2.0.4, clause 15.3.6.7. A television that has HbbTV and a screen reader must say the state of `aria-pressed` on a button.
---

## Test case 1: the button is not pressed

Code: `aria-pressed="false"`

- Given the screen reader is on
- When I move focus to the "Mute" button
- Then the screen reader says "Mute"
- And the screen reader says that it is not pressed, or off
- And the screen reader should say that it is a button or a switch, or say how to select it

## Test case 2: the button is pressed

Code: `this.setAttribute('aria-pressed', !pressed);`

- Given the screen reader is on
- When I select the "Mute" button
- Then the page shows "aria-pressed is now true"
- And the screen reader says that it is pressed, or on
