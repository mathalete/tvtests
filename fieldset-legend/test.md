---
name: `<fieldset>` and `<legend>` elements
line: The screen reader announces the name of a group of form controls.
tested: The `<fieldset>` and `<legend>` elements
needs: [2]
technique: Forms
kind: listen
browser_check: [element fieldset, element legend]
related: [radio, checkbox, label, select]
---

## Test case 1: the first field in the group

- Given the screen reader is on
- When I move focus to the "On" radio button
- Then the screen reader announces the group name "Subtitles"
- And the screen reader announces "On"
- And the screen reader should announce that it is a radio button, and that it is selected
- And the screen reader should announce that it is a group
