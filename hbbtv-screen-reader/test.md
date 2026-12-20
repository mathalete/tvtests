---
name: HbbTV setting: screen reader
line: The app can read whether the TV's screen reader is on.
tested: The HbbTV 2.0.4 messages `org.hbbtv.af.featureSupportInfo` and `org.hbbtv.af.featureSettingsQuery` for `"screenReader"`
needs: [10, 7]
technique: Device accessibility settings
kind: setting
browser_check: [api WebSocket]
related: [hbbtv-subtitles, hbbtv-high-contrast, hbbtv-magnification, hbbtv-audio-description, hbbtv-button-response]
hbbtv: every
hbbtv_text: HbbTV 2.0.4, clause 15.2. Mandatory requirement: every TV with HbbTV 2.0.4 must respond to the messages of the accessibility framework. A TV that does not have the feature responds "notSupported".
---

## Test case 1: the TV has the setting

Code: `"screenReader"` `org.hbbtv.af.featureSupportInfo`

- Given the app is open on a TV with HbbTV 2.0.4
- When I open the test
- Then the line "Does the television have this setting?" shows "Yes"

## Test case 2: the setting is on

Code: `org.hbbtv.af.featureSettingsQuery`

- Given the screen reader is on in the TV's menu
- When I select "Ask the television again"
- Then the line "Is it on?" shows "On"

## Test case 3: the setting is off

Code: `org.hbbtv.af.featureSettingsQuery`

- Given the screen reader is off in the TV's menu
- When I select "Ask the television again"
- Then the line "Is it on?" shows "Off"
