---
name: aria-labelledby
line: Whether other text on the page supplies the name
needs: [5, 2]
technique: Semantics
kind: listen
browser_check: none
---

## Test case 1: the button points only at the heading

- Given the screen reader is on
- When I move focus to the "Play" button below "Most Popular"
- Then the screen reader says "Most Popular" as the name of the button
- And the screen reader does not say "Play"
- And the screen reader should say that it is a button, or say how to select it

## Test case 2: the button points at itself and the heading

- Given the screen reader is on
- When I move focus to the "Play" button below "New and Trending"
- Then the screen reader says "Play" and "New and Trending" as the name of the button
- And the screen reader should say that it is a button, or say how to select it
