---
name: `<track>` element with `kind="captions"`
line: The video displays captions from a `<track>` element.
tested: The `<track>` element with `kind="captions"`, on a video started by a button in the test
needs: [10]
technique: Audio and video
kind: look
browser_check: [element track, canPlay mp4]
related: [video, hbbtv-subtitles, autoplay, audio-description]
---

## Test case 1: captions on a video

Code: `<track` `.play();`

- Given the screen reader is off
- When I select "Play the video"
- Then the video shows "This is the first caption."
- And the video then shows "This is the second caption."
