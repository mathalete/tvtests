---
name: `:focus` and `:focus-visible` selectors
line: The focused element shows a visible focus indicator.
tested: The `:focus` and `:focus-visible` selectors
needs: [9, 2]
technique: Focus and interaction
kind: look
browser_check: [selector :focus-visible]
related: [focus, blur, focusin, focusout, spatial-nav]
app_focus_style: off
---

## Test case 1: an outline set with `:focus`

Code: `fv-focus`

- Given the screen reader is off
- When I move focus to the "Styled with :focus" button
- Then the button shows a thick outline

## Test case 2: an outline set with `:focus-visible`

Code: `fv-visible`

- Given the screen reader is off
- When I move focus to the "Styled with :focus-visible" button
- Then the button shows a thick outline
