---
name: `prefers-reduced-transparency` media query
line: The page gets the setting for less transparency.
tested: The `prefers-reduced-transparency` media query
needs: [9]
technique: Adaptability
kind: setting
browser_check: [mediaQuery prefers-reduced-transparency]
related: [reduce-motion, prefers-contrast, forced-colors]
---

## Test case 1: the setting is off

- Given the setting for less transparency is off, or the television has no setting for it
- When I open the test
- Then the page shows "Current preference: No preference"
- And the panel has a thin border

## Test case 2: the setting is on

- Given the setting for less transparency is on
- When I open the test
- Then the page shows "Current preference: Reduce transparency"
- And the panel has a thick border and a solid background
