---
name: Audio description, read and switch
line: The app reads the audio description setting of the television, and its own switch changes the sound.
tested: The audio description setting, from the older HbbTV setting `configuration.audioDescriptionEnabled` and the HbbTV 2.0.4 message `org.hbbtv.af.featureSettingsQuery`, and a switch in the page that changes the `src` of a `<video>`
needs: [4, 10]
technique: Platform
kind: setting
browser_check: [api WebSocket, canPlay mp4]
related: [hbbtv-subtitles, hbbtv-screen-reader, hbbtv-dialogue-enhancement, video]
---

## Test case 1: the page reads the setting when it is on

Code: `audioDescriptionEnabled` `"audioDescription"`

- Given audio description is on in the menu of the television
- When I select "Ask the television again"
- Then the "Television setting" line shows "on"

## Test case 2: the page reads the setting when it is off

Code: `audioDescriptionEnabled` `"audioDescription"`

- Given audio description is off in the menu of the television
- When I select "Ask the television again"
- Then the "Television setting" line shows "off"

## Test case 3: the switch of the page starts with the setting of the television

Code: `follow(value, "HbbTV 2.0.4 setting");` `follow(basic, "older HbbTV setting");`

- Given audio description is on in the menu of the television
- When I open the test and select "Play the video"
- Then the switch shows "Audio description in this page: On"
- And I hear "Sound with audio description"

## Test case 4: the switch changes the sound in the page only

Code: `setSound(!on, "The viewer changed it in this page.");`

- Given the video plays
- When I select the "Audio description in this page" switch
- Then the switch changes between "On" and "Off"
- And the sound changes between "Main sound. There is no audio description." and "Sound with audio description."
- And the "Television setting" line does not change
