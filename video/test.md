---
name: `<video>` element
line: The viewer can play and stop a video with the remote.
tested: The `<video>` element with the `controls` attribute, which shows the play and pause controls of the browser
needs: [3, 10]
technique: Media
kind: listen
browser_check: [element video, idl canPlayType on video]
---

## Test case 1: focus on the video

- Given the screen reader is on
- When I move focus to the video
- And the screen reader should say that it is a video, or say how to play it

## Test case 2: play

- Given the screen reader is on
- And focus is on the video
- When I press the Select button
- Then the video plays

## Test case 3: stop

- Given the screen reader is on
- And the video plays
- When I press the Select button
- Then the video stops
