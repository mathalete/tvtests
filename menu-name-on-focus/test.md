---
name: Menu name and link position on focus
line: The screen reader announces the menu's name when focus enters it, each link's position, and the current page. A script builds the name from the `<nav>` element and its list.
tested: The `aria-label` attribute, set on `focusin` from the name of the `<nav>` element, its list of links and `aria-current`, and removed on `focusout`
needs: [2, 6]
technique: Custom techniques
kind: listen
browser_check: none
method: The test has a menu with part of a page beside it. The menu is a `<nav>` element with a name and a list of links. When a link or button takes focus, a script writes the name of its container, its position and, for the current page, the words "current page" into its `aria-label`. The container's name comes first only when focus has just entered it. The test displays the name that the script set. Unlike the test "`aria-label` set on focus", no wording is written into the markup for the script to use. The tester listens to the screen reader.
related: [row-name-on-focus, aria-label-on-focus, landmarks, aria-current, link]
---

## Test case 1: focus enters the menu

Code: `<nav aria-label="Main menu"`

- Given the screen reader is on
- When I move focus to the "Home" link from outside the menu
- Then the screen reader announces "Main menu" before "Home"
- And the screen reader announces "Home"
- And the screen reader announces "current page"
- And the screen reader announces "1 of 5"
- And the test displays "Name set by the page: Main menu. Home, current page, 1 of 5"

## Test case 2: focus moves down the menu

Code: `<li><a href="#" onclick="return false">Channels</a></li>`

- Given the screen reader is on
- And focus is on the "Home" link
- When I press the Down arrow button
- Then the screen reader announces "Channels"
- And the screen reader announces "2 of 5"
- And the screen reader does not announce "Main menu"
- And the screen reader does not announce "current page"
- And the test displays "Name set by the page: Channels, 2 of 5"

## Test case 3: focus moves from the menu to the page

Code: `<h3 id="mn-page">Home page</h3>`

- Given the screen reader is on
- And focus is on a link in the menu
- When I press the Right arrow button
- Then the screen reader announces "Home page" before the name of the button
- And the screen reader announces the position of the button, such as "1 of 2"
- And the test displays "Name set by the page: Home page." and the name of the button
