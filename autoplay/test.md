---
name: `autoplay` and `muted` attributes on a `<video>`
line: A muted video starts playing when the test opens.
tested: The `autoplay` attribute on a `<video>` that has `muted`
needs: [7, 10]
technique: Audio and video
kind: look
browser_check: [idl autoplay on video, canPlay mp4]
related: [video, captions, audio-description]
---

## Test case 1: a muted video

- Given the screen reader is off
- When I open the test
- Then the video plays, and I did not press a button
