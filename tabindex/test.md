---
name: `tabindex` attribute
line: An item that is not a control takes focus, from the remote or from the page.
tested: The `tabindex` attribute with the values `0` and `-1`, and `focus()`
needs: [1, 2]
technique: Interaction
kind: listen
browser_check: none
method: The page has only the markup of the test. In test case 2, the button calls `focus()` on the heading. The tester listens to the screen reader.
related: [focus, headings, button]
hbbtv: feature
hbbtv_text: HbbTV 2.0.4, clause 15.3.6.4. A television that has HbbTV and a screen reader must support `tabindex`, so that any item can take focus, and say the item that takes focus.
---

## Test case 1: `tabindex="0"`

Code: `tabindex="0"`

- Given the screen reader is on
- When I press the Down arrow button on the "Play" button
- Then focus moves to "Series 14, 8 episodes"
- And the screen reader says "Series 14, 8 episodes"

## Test case 2: `tabindex="-1"` and `focus()`

Code: `tabindex="-1"`, `focus()`

- Given the screen reader is on
- When I select the "Go to Drama" button
- Then focus moves to the heading "Drama"
- And the screen reader says "Drama"
- And the screen reader should say that it is a heading
