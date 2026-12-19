---
name: HbbTV setting: high contrast
line: The app gets the setting for high contrast from the television.
tested: The HbbTV 2.0.4 messages `org.hbbtv.af.featureSupportInfo` and `org.hbbtv.af.featureSettingsQuery` for `"highContrastUI"`
needs: [9, 10]
technique: Platform
kind: setting
browser_check: [api WebSocket]
related: [prefers-contrast, forced-colors, inverted-colors, hbbtv-magnification]
hbbtv: every
hbbtv_text: HbbTV 2.0.4, clause 15.2. A television that has HbbTV must answer the messages of the accessibility framework. It answers "notSupported" for a feature that it does not have.
---

## Test case 1: the television has the setting

Code: `"highContrastUI"` `org.hbbtv.af.featureSupportInfo`

- Given the app is open on a television that has HbbTV 2.0.4
- When I open the test
- Then the line "Does the television have this setting?" shows "Yes"

## Test case 2: the setting is on

Code: `org.hbbtv.af.featureSettingsQuery`

- Given high contrast is on in the menu of the television
- When I select "Ask the television again"
- Then the line "Is it on?" shows "On"

## Test case 3: the setting is off

Code: `org.hbbtv.af.featureSettingsQuery`

- Given high contrast is off in the menu of the television
- When I select "Ask the television again"
- Then the line "Is it on?" shows "Off"
