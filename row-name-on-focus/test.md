---
name: Row name and position, built on focus
line: The screen reader says the row when focus comes into it, and the place of each item. The page builds the name from its own heading and list.
tested: The `aria-label` attribute, set on `focusin` from the heading of the row and the list of its items, and removed on `focusout`
needs: [2, 6]
technique: Custom techniques
kind: listen
browser_check: none
method: The page has two rows. Each row is a `<section>` with a heading and a list of buttons. When a button takes focus, a script puts the name of the row and the place of the button in its `aria-label`. The name of the row is put first only when focus has just come into the row. The page shows the name that the script set. No words are written for the script, which is the difference from the test "`aria-label` set on focus". The tester listens to the screen reader.
related: [menu-name-on-focus, aria-label-on-focus, lists, headings, focus]
---

## Test case 1: focus comes into a row

Code: `<h3 id="rn-popular">Most Popular</h3>`

- Given the screen reader is on
- When I move focus to the "News" button from outside the row
- Then the screen reader says "Most Popular" before "News"
- And the screen reader says "News"
- And the screen reader says "1 of 3"
- And the page shows "Name set by the page: Most Popular. News, 1 of 3"

## Test case 2: focus moves along the row

Code: `<li style="display: inline-block;"><button>Sport</button></li>`

- Given the screen reader is on
- And focus is on the "News" button
- When I press the Right arrow button
- Then the screen reader says "Sport"
- And the screen reader says "2 of 3"
- And the screen reader does not say "Most Popular"
- And the page shows "Name set by the page: Sport, 2 of 3"

## Test case 3: focus moves to the other row

Code: `<h3 id="rn-continue">Continue watching</h3>`

- Given the screen reader is on
- And focus is on the "Sport" button
- When I press the Down arrow button
- Then the screen reader says "Continue watching" before the name of the button
- And the screen reader says the place of the button, such as "2 of 3"
- And the page shows "Name set by the page: Continue watching." and the name of the button
