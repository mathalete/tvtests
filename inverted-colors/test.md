---
name: `inverted-colors` media query
line: The app can detect the TV's colour inversion setting.
tested: The `inverted-colors` media query
needs: [9]
technique: Display preferences
kind: setting
browser_check: [mediaQuery inverted-colors]
related: [forced-colors, prefers-contrast, dark-mode, hbbtv-high-contrast, reduce-motion]
---

## Test case 1: the setting is off

Control: yes

- Given the setting for colour inversion is off, or the TV has no setting for it
- When I open the test
- Then the test displays "Current preference: Not inverted"
- And the panel has a thin border

## Test case 2: the setting is on

- Given the TV has a setting for colour inversion, and it is on
- When I open the test
- Then the test displays "Current preference: Inverted"
- And the panel has a thick dashed border
