---
name: HbbTV setting: subtitles
line: The app can read the TV's subtitles setting.
tested: The HbbTV 2.0.4 messages `org.hbbtv.af.featureSupportInfo` and `org.hbbtv.af.featureSettingsQuery` for `"subtitles"`, and the older `configuration.subtitlesEnabled` property
method: The page queries the TV in two ways: with the HbbTV 2.0.4 accessibility framework, whose messages travel over a WebSocket, and with the older `subtitlesEnabled` property of the Configuration object, introduced in HbbTV 2.0 (2015).
needs: [10]
technique: Device accessibility settings
kind: setting
browser_check: [api WebSocket]
related: [captions, hbbtv-screen-reader, hbbtv-audio-description, hbbtv-signing, audio-description, hbbtv-dialogue-enhancement]
hbbtv: every
hbbtv_text: HbbTV 2.0.4, clause 15.2. Mandatory requirement: every TV with HbbTV 2.0.4 must respond to the messages of the accessibility framework. A TV that does not have the feature responds "notSupported". The `subtitlesEnabled` property is older and comes from HbbTV 2.0, clause A.2.20.1.
---

## Test case 1: the TV has the setting

Code: `"subtitles"` `org.hbbtv.af.featureSupportInfo`

- Given the app is open on a TV with HbbTV 2.0.4
- When I open the test
- Then the line "Does the television have this setting?" shows "Yes"

## Test case 2: the setting is on

Code: `org.hbbtv.af.featureSettingsQuery`

- Given subtitles are on in the TV's menu
- When I select "Ask the television again"
- Then the line "Is it on?" shows "On"
- And the line "The older HbbTV setting" shows "On"

## Test case 3: the setting is off

Code: `org.hbbtv.af.featureSettingsQuery`

- Given subtitles are off in the TV's menu
- When I select "Ask the television again"
- Then the line "Is it on?" shows "Off"
- And the line "The older HbbTV setting" shows "Off"
