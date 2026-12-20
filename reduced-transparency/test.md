---
name: `prefers-reduced-transparency` media query
line: The app can detect the viewer's preference for reduced transparency.
tested: The `prefers-reduced-transparency` media query
needs: [9]
technique: Display preferences
kind: setting
browser_check: [mediaQuery prefers-reduced-transparency]
related: [reduce-motion, prefers-contrast, forced-colors]
---

## Test case 1: the setting is off

Control: yes

- Given the setting for less transparency is off, or the TV has no setting for it
- When I open the test
- Then the test displays "Current preference: No preference"
- And the panel has a thin border

## Test case 2: the setting is on

- Given the TV has a setting for less transparency, and it is on
- When I open the test
- Then the test displays "Current preference: Reduce transparency"
- And the panel has a thick border and a solid background
