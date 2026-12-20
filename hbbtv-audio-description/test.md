---
name: HbbTV setting: audio description
line: The app can read the TV's audio description setting.
tested: The HbbTV 2.0.4 messages `org.hbbtv.af.featureSupportInfo` and `org.hbbtv.af.featureSettingsQuery` for `"audioDescription"`, and the older `configuration.audioDescriptionEnabled` property
method: The test queries the TV in two ways: with the HbbTV 2.0.4 accessibility framework, whose messages travel over a WebSocket, and with the older `audioDescriptionEnabled` property of the Configuration object, introduced in HbbTV 2.0.1 (2016).
needs: [4, 10]
technique: Device accessibility settings
kind: setting
browser_check: [api WebSocket]
related: [audio-description, hbbtv-subtitles, hbbtv-screen-reader, hbbtv-dialogue-enhancement, hbbtv-signing]
hbbtv: every
hbbtv_text: HbbTV 2.0.4, clause 15.2. Mandatory requirement: every TV with HbbTV 2.0.4 must respond to the messages of the accessibility framework. A TV that does not have the feature responds "notSupported". The `audioDescriptionEnabled` property is older and comes from HbbTV 2.0.1, clause A.2.20.3.
---

## Test case 1: the setting is on

Code: `org.hbbtv.af.featureSettingsQuery` `audioDescriptionEnabled`

- Given audio description is on in the TV's menu
- When I select "Ask the television again"
- Then the line "Is it on?" shows "On"
- And the line "The older HbbTV setting" shows "On"

## Test case 2: the setting is off

Code: `org.hbbtv.af.featureSettingsQuery` `audioDescriptionEnabled`

- Given audio description is off in the TV's menu
- When I select "Ask the television again"
- Then the line "Is it on?" shows "Off"
- And the line "The older HbbTV setting" shows "Off"
