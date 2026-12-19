---
name: HbbTV setting: magnification
line: The app can read the TV's magnification setting.
tested: The HbbTV 2.0.4 messages `org.hbbtv.af.featureSupportInfo` and `org.hbbtv.af.featureSettingsQuery` for `"uiMagnifier"`
needs: [9, 10]
technique: Device accessibility settings
kind: setting
browser_check: [api WebSocket]
related: [hbbtv-high-contrast, prefers-contrast, hbbtv-screen-reader]
hbbtv: every
hbbtv_text: HbbTV 2.0.4, clause 15.2. Mandatory requirement: every TV with HbbTV 2.0.4 must respond to the messages of the accessibility framework. A TV that does not have the feature responds "notSupported".
---

## Test case 1: the TV has the setting

Code: `"uiMagnifier"` `org.hbbtv.af.featureSupportInfo`

- Given the app is open on a TV with HbbTV 2.0.4
- When I open the test
- Then the line "Does the television have this setting?" shows "Yes"

## Test case 2: the setting is on

Code: `org.hbbtv.af.featureSettingsQuery`

- Given a setting that makes the screen or its text larger is on in the TV's menu
- When I select "Ask the television again"
- Then the line "Is it on?" shows "On"

## Test case 3: the setting is off

Code: `org.hbbtv.af.featureSettingsQuery`

- Given no setting that makes the screen or its text larger is on in the TV's menu
- When I select "Ask the television again"
- Then the line "Is it on?" shows "Off"
