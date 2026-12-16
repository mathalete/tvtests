---
name: `<track>` element
line: The video shows captions.
tested: The `<track>` element with `kind="captions"`, on a video that a button in the page starts
needs: [10]
technique: Media
kind: look
browser_check: [element track, canPlay mp4]
related: [video, hbbtv-subtitles, autoplay]
---

## Test case 1

Code: `<track` `.play();`

- Given the screen reader is off
- When I select "Play the video"
- Then the video shows "This is the first caption."
- And then the video shows "This is the second caption."
