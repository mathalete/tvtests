---
name: `role="tablist"` and `role="tab"`
line: The screen reader says which tab is selected.
tested: The `role="tab"` and `aria-selected` attributes
needs: [2, 6]
technique: Semantics
kind: listen
browser_check: none
related: [headings, landmarks, lists, aria-owns]
---

## Test case 1: the selected tab

Code: `aria-selected="true"`

- Given the screen reader is on
- When I move focus to the "General" tab
- Then the screen reader says "General"
- And the screen reader says that it is selected
- And the screen reader says that it is a tab
- And the screen reader should say that it is 1 of 3
- And the screen reader says the name of the tab list, "Settings"

## Test case 2: a tab that is not selected

Control: yes

Code: `id="tab-privacy"`

- Given the screen reader is on
- When I move focus to the "Privacy" tab
- Then the screen reader says "Privacy"
- And the screen reader does not say that it is selected
