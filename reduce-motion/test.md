---
name: `prefers-reduced-motion` media query
line: The app can detect the viewer's preference for reduced motion.
tested: The `prefers-reduced-motion` media query
needs: [9]
technique: Display preferences
kind: setting
browser_check: [mediaQuery prefers-reduced-motion]
related: [forced-colors, prefers-contrast, dark-mode, inverted-colors, reduced-transparency]
---

## Test case 1: the setting is off

Control: yes

- Given the setting for less motion is off, or the TV has no setting for it
- When I open the test
- Then the test displays "Current preference: Reduce motion off"
- And the box moves from side to side

## Test case 2: the setting is on

- Given the TV has a setting for less motion, and it is on
- When I open the test
- Then the test displays "Current preference: Reduce motion on"
- And the box does not move
