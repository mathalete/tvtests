---
name: Row name and item position on focus
line: The screen reader announces the row's name when focus enters it, and each item's position. A script builds the name from the row's heading and list.
tested: The `aria-label` attribute, set on `focusin` from the row's heading and its list of items, and removed on `focusout`
needs: [2, 6]
technique: Custom techniques
kind: listen
browser_check: none
method: The test has two rows. Each row is a `<section>` with a heading and a list of buttons. When a button takes focus, a script writes the row's name and the button's position into its `aria-label`. The row's name comes first only when focus has just entered the row. The test displays the name that the script set. Unlike the test "`aria-label` set on focus", no wording is written into the markup for the script to use. The tester listens to the screen reader.
related: [menu-name-on-focus, aria-label-on-focus, lists, headings, focus, role-grid]
---

## Test case 1: focus enters a row

Code: `<h3 id="rn-popular">Most Popular</h3>`

- Given the screen reader is on
- When I move focus to the "News" button from outside the row
- Then the screen reader announces "Most Popular" before "News"
- And the screen reader announces "News"
- And the screen reader announces "1 of 3"
- And the test displays "Name set by the page: Most Popular. News, 1 of 3"

## Test case 2: focus moves along the row

Code: `<li style="display: inline-block;"><button>Sport</button></li>`

- Given the screen reader is on
- And focus is on the "News" button
- When I press the Right arrow button
- Then the screen reader announces "Sport"
- And the screen reader announces "2 of 3"
- And the screen reader does not announce "Most Popular"
- And the test displays "Name set by the page: Sport, 2 of 3"

## Test case 3: focus moves to the other row

Code: `<h3 id="rn-continue">Continue watching</h3>`

- Given the screen reader is on
- And focus is on the "Sport" button
- When I press the Down arrow button
- Then the screen reader announces "Continue watching" before the name of the button
- And the screen reader announces the position of the button, such as "2 of 3"
- And the test displays "Name set by the page: Continue watching." and the name of the button
