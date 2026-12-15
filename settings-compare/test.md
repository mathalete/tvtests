---
name: Television settings and media queries
line: The page shows each setting of the television next to the media query that a page can ask.
tested: The HbbTV 2.0.4 accessibility framework with `org.hbbtv.af.featureSettingsQuery`, next to the media queries `forced-colors`, `prefers-contrast`, `inverted-colors`, `prefers-color-scheme`, `prefers-reduced-motion` and `prefers-reduced-transparency`
needs: [9, 10]
technique: Platform
kind: setting
browser_check: none
---

## Test case 1: no setting is on

- Given no accessibility setting is on in the menu of the television
- When I select "Read the settings again"
- Then no line shows "on" in its "Television" part
- And each "Page" part shows "none", "no-preference" or "light"

## Test case 2: high contrast

Code: `"highContrastUI"` `"forced-colors"` `"prefers-contrast"`

- Given high contrast is on in the menu of the television
- When I select "Read the settings again"
- Then the "High contrast" line shows "Television: on"
- And the "High contrast" line shows "forced-colors: active" or "prefers-contrast: more"

## Test case 3: a different setting

- Given I turned on colour inversion, greyscale, less motion, magnification or a different setting in the menu of the television
- When I select "Read the settings again"
- Then the line for that setting shows the change in its "Television" part, in its "Page" part, or in the two parts
