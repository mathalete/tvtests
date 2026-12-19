---
name: Audio description setting in the app
line: The app has its own setting for audio description, and the setting changes the sound.
tested: A setting in the page that changes the `src` of a `<video>` between the main sound and a described version, and starts in the same state as the setting of the television
method: The page asks the television for its audio description setting, with the older HbbTV setting and the HbbTV 2.0.4 setting, to set its own button. The button changes the video between a file with audio description and a file without.
needs: [4, 10]
technique: Platform
kind: setting
browser_check: [api WebSocket, canPlay mp4]
related: [hbbtv-audio-description, hbbtv-subtitles, video, captions]
hbbtv: every
hbbtv_text: HbbTV 2.0.4, clause 15.2. A television that has HbbTV must answer the messages of the accessibility framework. It answers "notSupported" for a feature that it does not have. The property `audioDescriptionEnabled` is older: HbbTV 2.0.1, clause A.2.20.3.
---

## Test case 1: the setting in the app starts with the setting of the television

Code: `follow(value, "HbbTV 2.0.4 setting");` `follow(basic, "older HbbTV setting");`

- Given audio description is on in the menu of the television
- When I open the test and select "Play the video"
- Then the button shows "Audio description in the app: On"
- And I hear "Sound with audio description"

## Test case 2: the setting in the app changes the sound in the app only

Code: `setSound(!on, "The viewer changed it in the app.");`

- Given the video plays
- When I select the "Audio description in the app" button
- Then the button changes between "On" and "Off"
- And the sound changes between "Main sound. There is no audio description." and "Sound with audio description."
- And the "Television setting" line does not change
