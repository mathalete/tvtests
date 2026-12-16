---
name: `prefers-color-scheme` media query
line: The page gets the light or dark setting of the television.
tested: The `prefers-color-scheme` media query
needs: [9]
technique: Adaptability
kind: setting
browser_check: [mediaQuery prefers-color-scheme]
related: [forced-colors, prefers-contrast, reduce-motion, inverted-colors]
---

## Test case 1: the setting is off

- Given the television is set to a light appearance, or has no setting for it
- When I open the test
- Then the page shows "Current preference: Light"
- And the panel is white with dark text

## Test case 2: the setting is on

- Given the television is set to a dark appearance
- When I open the test
- Then the page shows "Current preference: Dark"
- And the panel is dark with light text
