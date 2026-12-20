---
name: `tabindex="0"` and `tabindex="-1"`
line: An element that is not a control can take focus, from the remote or when a script moves focus to it.
tested: The `tabindex` attribute with the values `0` and `-1`, and `focus()`
needs: [1, 2]
technique: Focus and interaction
kind: listen
browser_check: none
method: The test contains only the markup under test. In test case 2, the button calls `focus()` on the heading. The tester listens to the screen reader.
related: [focus, headings, button, roving-tabindex, aria-activedescendant, role-toolbar]
hbbtv: feature
hbbtv_text: HbbTV 2.0.4, clause 15.3.6.4. Conditional requirement: a TV with HbbTV that provides a screen reader must support `tabindex`, so that any element can take focus, and describe the element that takes focus.
---

## Test case 1: `tabindex="0"`

Code: `tabindex="0"`

- Given the screen reader is on
- When I press the Down arrow button on the "Play" button
- Then focus moves to "Series 14, 8 episodes"
- And the screen reader announces "Series 14, 8 episodes"

## Test case 2: `tabindex="-1"` and `focus()`

Code: `tabindex="-1"`, `focus()`

- Given the screen reader is on
- When I select the "Go to Drama" button
- Then focus moves to the heading "Drama"
- And the screen reader announces "Drama"
- And the screen reader should announce that it is a heading
