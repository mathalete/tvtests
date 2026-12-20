---
name: Arrow buttons without JavaScript
line: The TV moves focus between elements with the arrow buttons, without JavaScript.
tested: The arrow buttons on a grid of `<button>` elements, with no script
needs: [1]
technique: Navigation
kind: look
browser_check: none
related: [remote-keys, focus-visible, keydown, role-grid, roving-tabindex, role-application]
arrow_script: off
---

## Test case 1: focus moves along a row

- Given focus is on "Button 1"
- When I press the Right arrow button
- Then focus moves to "Button 2"

## Test case 2: focus moves down a column

- Given focus is on "Button 1"
- When I press the Down arrow button
- Then focus moves to "Button 4"
- And focus does not move to "Button 2"
