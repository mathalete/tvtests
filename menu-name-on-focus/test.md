---
name: Menu name and position, built on focus
line: The screen reader says the menu when focus comes into it, the place of each link, and which link is the current page. The page builds the name from its own `<nav>` element and list.
tested: The `aria-label` attribute, set on `focusin` from the name of the `<nav>` element, the list of its links and `aria-current`, and removed on `focusout`
needs: [2, 6]
technique: Custom techniques
kind: listen
browser_check: none
method: The page has a menu and a part of a page beside it. The menu is a `<nav>` element with a name and a list of links. When a link or a button takes focus, a script puts the name of its part, its place and, for the current page, the words "current page" in its `aria-label`. The name of the part is put first only when focus has just come into it. The page shows the name that the script set. No words are written for the script, which is the difference from the test "`aria-label` set on focus". The tester listens to the screen reader.
related: [row-name-on-focus, aria-label-on-focus, landmarks, aria-current, link]
---

## Test case 1: focus comes into the menu

Code: `<nav aria-label="Main menu"`

- Given the screen reader is on
- When I move focus to the "Home" link from outside the menu
- Then the screen reader says "Main menu" before "Home"
- And the screen reader says "Home"
- And the screen reader says "current page"
- And the screen reader says "1 of 5"
- And the page shows "Name set by the page: Main menu. Home, current page, 1 of 5"

## Test case 2: focus moves down the menu

Code: `<li><a href="#" onclick="return false">Channels</a></li>`

- Given the screen reader is on
- And focus is on the "Home" link
- When I press the Down arrow button
- Then the screen reader says "Channels"
- And the screen reader says "2 of 5"
- And the screen reader does not say "Main menu"
- And the screen reader does not say "current page"
- And the page shows "Name set by the page: Channels, 2 of 5"

## Test case 3: focus moves from the menu to the page

Code: `<h3 id="mn-page">Home page</h3>`

- Given the screen reader is on
- And focus is on a link in the menu
- When I press the Right arrow button
- Then the screen reader says "Home page" before the name of the button
- And the screen reader says the place of the button, such as "1 of 2"
- And the page shows "Name set by the page: Home page." and the name of the button
