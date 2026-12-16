---
name: `<track>` element
line: The video shows captions, and the page can turn them off.
tested: The `<track>` element with `kind="captions"`, on a video that a button in the page starts
needs: [10]
technique: Media
kind: look
browser_check: [element track, idl textTracks on video, canPlay mp4]
related: [video, hbbtv-subtitles, autoplay]
---

## Test case 1: captions show

Code: `<track` `.play();`

- Given the screen reader is off
- When I select "Play the video"
- Then the video shows "This is the first caption."
- And then the video shows "This is the second caption."

## Test case 2: a button in the page turns captions off

Code: `track.mode = showing ? 'hidden' : 'showing';`

- Given the screen reader is off
- And the video plays with captions
- When I select "Turn captions off"
- Then the video shows no captions
- And the button reads "Turn captions on"
