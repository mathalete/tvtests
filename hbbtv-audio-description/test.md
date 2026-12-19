---
name: HbbTV setting: audio description
line: The app gets the setting for audio description from the television.
tested: The HbbTV 2.0.4 messages `org.hbbtv.af.featureSupportInfo` and `org.hbbtv.af.featureSettingsQuery` for `"audioDescription"`, and the older setting `configuration.audioDescriptionEnabled`
method: The page asks the television in two ways. The HbbTV 2.0.4 setting: accessibility messages through a WebSocket. The older HbbTV setting: `audioDescriptionEnabled` in the Configuration object, from HbbTV 2.0.1 (2016).
needs: [4, 10]
technique: Platform
kind: setting
browser_check: [api WebSocket]
related: [audio-description, hbbtv-subtitles, hbbtv-screen-reader, hbbtv-dialogue-enhancement]
hbbtv: every
hbbtv_text: HbbTV 2.0.4, clause 15.2. A television that has HbbTV must answer the messages of the accessibility framework. It answers "notSupported" for a feature that it does not have. The property `audioDescriptionEnabled` is older: HbbTV 2.0.1, clause A.2.20.3.
---

## Test case 1: the setting is on

Code: `org.hbbtv.af.featureSettingsQuery` `audioDescriptionEnabled`

- Given audio description is on in the menu of the television
- When I select "Ask the television again"
- Then the line "Is it on?" shows "On"
- And the line "The older HbbTV setting" shows "On"

## Test case 2: the setting is off

Code: `org.hbbtv.af.featureSettingsQuery` `audioDescriptionEnabled`

- Given audio description is off in the menu of the television
- When I select "Ask the television again"
- Then the line "Is it on?" shows "Off"
- And the line "The older HbbTV setting" shows "Off"
