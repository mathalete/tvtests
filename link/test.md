---
name: `<a>` element, with and without `href`
line: The screen reader announces the link's name and identifies it as a link.
tested: The `<a>` element, with `href` and without it
needs: [3, 5]
technique: Semantics
kind: listen
browser_check: none
related: [button, alt-text-focusable, aria-current, menu-name-on-focus]
hbbtv: feature
hbbtv_text: HbbTV 2.0.4, clause 15.3.6.6. Conditional requirement: a TV with HbbTV that provides a screen reader must provide a spoken description for a link. This applies to an `<a>` element with `href`. HbbTV does not cover an `<a>` element without `href`.
---

## Test case 1: a link with text

Code: `<a href="#" onclick="return false">All drama programmes</a>`

- Given the screen reader is on
- When I move focus to "All drama programmes"
- Then the screen reader announces "All drama programmes"
- And the screen reader announces that it is a link

## Test case 2: a link with a heading in it

Code: `<h3>Doctor Who</h3>`

- Given the screen reader is on
- When I move focus to the link "Doctor Who"
- Then the screen reader announces "Doctor Who"
- And the screen reader announces "A traveller in time and space"
- And the screen reader should announce that it is a link

## Test case 3: an `<a>` element without `href`

Code: `<a>Series 14</a>`

- Given the screen reader is on
- When I move through the test case with the arrow buttons
- Then focus moves to the "Play" button
- And focus does not move to "Series 14"
