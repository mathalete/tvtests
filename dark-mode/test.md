---
name: `prefers-color-scheme` media query
line: The app can detect whether the TV is set to a light or dark appearance.
tested: The `prefers-color-scheme` media query
needs: [9]
technique: Display preferences
kind: setting
browser_check: [mediaQuery prefers-color-scheme]
related: [forced-colors, prefers-contrast, reduce-motion, inverted-colors]
---

## Test case 1: the setting is off

Control: yes

- Given the TV is set to a light appearance, or has no setting for it
- When I open the test
- Then the test displays "Current preference: Light"
- And the panel is white with dark text

## Test case 2: the setting is on

- Given the TV has a setting for a dark appearance, and it is on
- When I open the test
- Then the test displays "Current preference: Dark"
- And the panel is dark with light text
