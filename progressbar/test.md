---
name: `<progress>` element and `role="progressbar"`
line: The screen reader says the progress through a programme.
tested: The `<progress>` element with a `<label>`, and the `role="progressbar"` attribute with `aria-valuetext`
needs: [2, 3]
technique: Media
kind: listen
browser_check: [element progress]
related: [range, video]
---

## Test case 1: the `<progress>` element

Code: `<progress`

- Given the screen reader can move to items that cannot get keyboard focus
- When I move to the first progress bar
- Then the screen reader says "Programme position"
- And the screen reader says a value for the position, for example "20 percent"
- And the screen reader should say that it is a progress bar

## Test case 2: the `<progress>` element changes

Code: `pg.value = v;`

- Given the screen reader can move to items that cannot get keyboard focus
- When I select "Skip forward 5 minutes"
- And I move to the first progress bar again
- Then the screen reader says a larger value than before

## Test case 3: the `progressbar` role

Code: `role="progressbar"`

- Given the screen reader can move to items that cannot get keyboard focus
- When I move to the second progress bar
- Then the screen reader says "Playback position"
- And the screen reader says "12 minutes of 58 minutes"
- And the screen reader does not say only "12 / 58", "12" or a percentage
- And the screen reader should say that it is a progress bar

## Test case 4: the `progressbar` role changes

Code: `pb.setAttribute("aria-valuetext"`

- Given the screen reader can move to items that cannot get keyboard focus
- When I select "Skip forward 5 minutes"
- And I move to the second progress bar again
- Then the screen reader says "17 minutes of 58 minutes"
