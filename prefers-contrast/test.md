---
name: `prefers-contrast` media query
line: The app can detect the viewer's preference for more contrast.
tested: The `prefers-contrast` media query
needs: [9]
technique: Display preferences
kind: setting
browser_check: [mediaQuery prefers-contrast]
related: [forced-colors, dark-mode, reduce-motion, inverted-colors, hbbtv-high-contrast, reduced-transparency]
---

## Test case 1: the setting is off

- Given the setting for more contrast is off, or the TV has no setting for it
- When I open the test
- Then the page shows "Current preference: Default"
- And the panel has a thin grey border

## Test case 2: the setting is on

- Given the setting for more contrast is on
- When I open the test
- Then the page shows "Current preference: More contrast"
- And the panel has a thick black border
