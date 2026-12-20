---
name: `<progress>` element, and `role="progressbar"` with `aria-valuetext`
line: The screen reader announces progress through a programme.
tested: The `<progress>` element with a `<label>`, and the `role="progressbar"` attribute with `aria-valuetext`
needs: [2, 3]
technique: Audio and video
kind: listen
browser_check: [element progress]
related: [range, video]
---

## Test case 1: the `<progress>` element

Code: `<progress`

- Given the screen reader can move to items that cannot take keyboard focus
- When I move to the first progress bar
- Then the screen reader announces "Programme position"
- And the screen reader announces a value for the position, for example "20 percent"
- And the screen reader should announce that it is a progress bar

## Test case 2: the value of the `<progress>` element changes

Code: `pg.value = v;`

- Given the screen reader can move to items that cannot take keyboard focus
- When I select "Skip forward 5 minutes"
- And I move to the first progress bar again
- Then the screen reader announces a larger value than before

## Test case 3: the `progressbar` role

Code: `role="progressbar"`

- Given the screen reader can move to items that cannot take keyboard focus
- When I move to the second progress bar
- Then the screen reader announces "Playback position"
- And the screen reader announces "12 minutes of 58 minutes"
- And the screen reader does not announce only "12 / 58", "12" or a percentage
- And the screen reader should announce that it is a progress bar

## Test case 4: the value of the `progressbar` role changes

Code: `pb.setAttribute("aria-valuetext"`

- Given the screen reader can move to items that cannot take keyboard focus
- When I select "Skip forward 5 minutes"
- And I move to the second progress bar again
- Then the screen reader announces "17 minutes of 58 minutes"
