---
name: `aria-label` set on focus
line: The screen reader announces a name that a script changes when the element takes focus. The wording of the name is written into the markup.
tested: The `aria-label` attribute, set by `onfocus` and removed by `onblur`
needs: [5, 2]
technique: Custom techniques
kind: listen
browser_check: none
related: [row-name-on-focus, menu-name-on-focus, aria-label, aria-labelledby, aria-describedby, visually-hidden]
---

## Test case 1: a name set when the button takes focus

- Given the screen reader is on
- When I move focus to "Trailer" and then to "Watch now"
- Then the screen reader announces "On Featured programme", "Watch now, The Listeners" and "1 of 2"
- And the screen reader does not announce "Watch now" by itself
- And the screen reader should announce that it is a button, or how to select it
