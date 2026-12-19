---
name: `aria-label` set on focus
line: The screen reader says a name that changes when focus arrives. The words of the name are written in the page.
tested: The `aria-label` attribute, set by `onfocus` and removed by `onblur`
needs: [5, 2]
technique: Custom techniques
kind: listen
browser_check: none
related: [row-name-on-focus, menu-name-on-focus, aria-label, aria-labelledby, aria-describedby, visually-hidden]
---

## Test case 1

- Given the screen reader is on
- When I move focus to "Trailer" and then to "Watch now"
- Then the screen reader says "On Featured programme", "Watch now, The Listeners" and "1 of 2"
- And the screen reader does not say "Watch now" without the other words
- And the screen reader should say that it is a button, or say how to select it
