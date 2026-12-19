---
name: HbbTV setting: subtitles
line: The app gets the setting for subtitles from the television.
tested: The HbbTV 2.0.4 messages `org.hbbtv.af.featureSupportInfo` and `org.hbbtv.af.featureSettingsQuery` for `"subtitles"`, and the older setting `configuration.subtitlesEnabled`
method: The page asks the television in two ways. The HbbTV 2.0.4 setting: accessibility messages through a WebSocket. The older HbbTV setting: `subtitlesEnabled` in the Configuration object, from HbbTV 2.0 (2015).
needs: [10]
technique: Platform
kind: setting
browser_check: [api WebSocket]
related: [captions, hbbtv-screen-reader, hbbtv-audio-description, hbbtv-signing]
hbbtv: every
hbbtv_text: HbbTV 2.0.4, clause 15.2. A television that has HbbTV must answer the messages of the accessibility framework. It answers "notSupported" for a feature that it does not have. The property `subtitlesEnabled` is older: HbbTV 2.0, clause A.2.20.1.
---

## Test case 1: the television has the setting

Code: `"subtitles"` `org.hbbtv.af.featureSupportInfo`

- Given the app is open on a television that has HbbTV 2.0.4
- When I open the test
- Then the line "Does the television have this setting?" shows "Yes"

## Test case 2: the setting is on

Code: `org.hbbtv.af.featureSettingsQuery`

- Given subtitles are on in the menu of the television
- When I select "Ask the television again"
- Then the line "Is it on?" shows "On"
- And the line "The older HbbTV setting" shows "On"

## Test case 3: the setting is off

Code: `org.hbbtv.af.featureSettingsQuery`

- Given subtitles are off in the menu of the television
- When I select "Ask the television again"
- Then the line "Is it on?" shows "Off"
- And the line "The older HbbTV setting" shows "Off"
