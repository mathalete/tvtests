---
name: `forced-colors` media query
line: The page gets the high contrast setting of the television.
tested: The `forced-colors` media query
needs: [9]
technique: Adaptability
kind: setting
browser_check: [mediaQuery forced-colors]
related: [prefers-contrast, dark-mode, reduce-motion, inverted-colors]
---

## Test case 1: the setting is off

- Given high contrast is off on the television, or the television has no setting for it
- When I open the test
- Then the page shows "Current preference: Not active"
- And the panel is blue on white

## Test case 2: the setting is on

- Given high contrast is on
- When I open the test
- Then the page shows "Current preference: Forced colours active"
- And the panel and the button have the colours of the television, not blue on white
