---
name: aria-labelledby
line: Whether other text on the page supplies the name
needs: [5, 2]
technique: Semantics
kind: listen
browser_check: none
---

## Test case 1: the button points only at the heading

- Given a screen reader is on
- When I move to Play under Most Popular
- Then I hear "Most Popular" as the button's name
- And I do not hear "Play"

## Test case 2: the button points at itself and the heading

- Given a screen reader is on
- When I move to Play under New and Trending
- Then I hear "Play" and "New and Trending" as one name
