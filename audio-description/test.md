---
name: Audio description setting in the app
line: The app's own audio description setting starts in the same state as the TV's setting, and switches the audio that plays.
tested: A setting in the page that switches the `src` of a `<video>` between the main audio and an audio described version, and starts in the same state as the TV's setting
method: The page reads the TV's audio description setting in two ways, with the HbbTV 2.0.4 accessibility framework and with the older `audioDescriptionEnabled` property, and uses the answer to set its own button. The button switches the video between a file with audio description and a file without.
needs: [4, 10]
technique: Device accessibility settings
kind: setting
browser_check: [api WebSocket, canPlay mp4]
related: [hbbtv-audio-description, hbbtv-subtitles, video, captions, autoplay]
hbbtv: every
hbbtv_text: HbbTV 2.0.4, clause 15.2. Mandatory requirement: every TV with HbbTV 2.0.4 must respond to the messages of the accessibility framework. A TV that does not have the feature responds "notSupported". The `audioDescriptionEnabled` property is older and comes from HbbTV 2.0.1, clause A.2.20.3.
---

## Test case 1: the app's setting starts in the same state as the TV's setting

Code: `follow(value, "HbbTV 2.0.4 setting");` `follow(basic, "older HbbTV setting");`

- Given audio description is on in the TV's menu
- When I open the test and select "Play the video"
- Then the button shows "Audio description in the app: On"
- And I hear "Sound with audio description"

## Test case 2: the app's setting changes the audio in the app only

Code: `setSound(!on, "The viewer changed it in the app.");`

- Given the video plays
- When I select the "Audio description in the app" button
- Then the button changes between "On" and "Off"
- And the audio changes between "Main sound. There is no audio description." and "Sound with audio description."
- And the "Television setting" line does not change
