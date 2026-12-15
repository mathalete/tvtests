---
name: Progress bar
line: The screen reader says the progress through a programme.
tested: The `role="progressbar"` attribute with `aria-valuetext`
needs: [2, 3]
technique: Media
kind: listen
browser_check: none
---

## Test case 1: the position in the programme

Code: `role="progressbar"`

- Given the screen reader can move to items that cannot get keyboard focus
- When I move to the progress bar
- Then the screen reader says "Playback position"
- And the screen reader says "12 minutes of 58 minutes"
- And the screen reader does not say only "12 / 58", "12" or a percentage
- And the screen reader should say that it is a progress bar

## Test case 2: the position changes

Code: `onclick=`

- Given the screen reader can move to items that cannot get keyboard focus
- When I select "Skip forward 5 minutes"
- And I move to the progress bar again
- Then the screen reader says "17 minutes of 58 minutes"
