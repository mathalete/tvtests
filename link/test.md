---
name: `<a>` element
line: The screen reader says the name of a link and says that it is a link.
tested: The `<a>` element, with `href` and without it
needs: [3, 5]
technique: Semantics
kind: listen
browser_check: none
related: [button, alt-text-focusable, aria-current]
hbbtv: feature
hbbtv_text: HbbTV 2.0.4, clause 15.3.6.6. A television that has HbbTV and a screen reader must give a spoken description for a link.
---

## Test case 1: a link

Code: `<a href="#" onclick="return false">All drama programmes</a>`

- Given the screen reader is on
- When I move focus to "All drama programmes"
- Then the screen reader says "All drama programmes"
- And the screen reader says that it is a link

## Test case 2: a link with a heading in it

Code: `<h3>Doctor Who</h3>`

- Given the screen reader is on
- When I move focus to the link "Doctor Who"
- Then the screen reader says "Doctor Who"
- And the screen reader says "A traveller in time and space"
- And the screen reader should say that it is a link

## Test case 3: an `<a>` element without `href`

Code: `<a>Series 14</a>`

- Given the screen reader is on
- When I move through the test case with the arrow buttons
- Then focus goes to the "Play" button
- And focus does not go to "Series 14"
