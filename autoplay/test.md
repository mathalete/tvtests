---
name: `autoplay` attribute
line: A muted video starts when the page opens.
tested: The `autoplay` attribute on a `<video>` that has `muted`
needs: [7, 10]
technique: Media
kind: look
browser_check: [idl autoplay on video, canPlay mp4]
related: [video, captions, audio-description, progressbar]
depends_on: [video]
---

## Test case 1: a muted video

- Given the screen reader is off
- When I open the test
- Then the video plays, and I did not press a button
