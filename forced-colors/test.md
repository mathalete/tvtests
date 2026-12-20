---
name: `forced-colors` media query
line: The app can detect the TV's high contrast setting.
tested: The `forced-colors` media query
needs: [9]
technique: Display preferences
kind: setting
browser_check: [mediaQuery forced-colors]
related: [prefers-contrast, dark-mode, reduce-motion, inverted-colors, hbbtv-high-contrast, reduced-transparency]
---

## Test case 1: the setting is off

Control: yes

- Given high contrast is off on the TV, or the TV has no setting for it
- When I open the test
- Then the test displays "Current preference: Not active"
- And the panel is blue on white

## Test case 2: the setting is on

- Given the TV has a setting that replaces the colours of an app, and it is on
- When I open the test
- Then the test displays "Current preference: Forced colours active"
- And the panel and the button have the TV's colours, not blue on white
