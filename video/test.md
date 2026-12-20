---
name: `<video>` element with `controls`
line: The viewer can play and stop a video with the remote.
tested: The `<video>` element with the `controls` attribute, which shows the browser's own play and pause controls
needs: [3, 10]
technique: Audio and video
kind: listen
browser_check: [element video, canPlay mp4]
related: [autoplay, captions, audio-description, progressbar]
---

## Test case 1: focus moves to the video

- Given the screen reader is on
- When I move focus to the video
- Then the screen reader announces that it is a video, or how to play it

## Test case 2: the Select button plays the video

- Given the screen reader is on
- And focus is on the video
- When I press the Select button
- Then the video plays

## Test case 3: the Select button stops the video

- Given the screen reader is on
- And the video plays
- When I press the Select button
- Then the video stops
