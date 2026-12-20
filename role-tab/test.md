---
name: `role="tablist"`, `role="tab"`, `role="tabpanel"` and `aria-selected`
line: The screen reader announces which tab is selected, and the name of its panel.
tested: The `role="tablist"`, `role="tab"`, `aria-selected` and `role="tabpanel"` attributes
needs: [2, 6]
technique: Semantics
kind: listen
browser_check: none
related: [aria-selected, role-grid]
hbbtv: feature
hbbtv_text: HbbTV 2.0.4, clause 15.3.6.6 and 15.3.6.7. Conditional requirement: a TV with HbbTV that provides a screen reader must provide a spoken description for a tab, a tab list and a tab panel, and convey the state of `aria-selected`. HbbTV does not require a position in the tab list.
---

## Test case 1: the selected tab

Code: `aria-selected="true"`

- Given the screen reader is on
- When I move focus to the "General" tab
- Then the screen reader announces "General"
- And the screen reader announces that it is selected
- And the screen reader announces that it is a tab
- And the screen reader should announce that it is 1 of 3
- And the screen reader announces the name of the tab list, "Settings"

## Test case 2: a tab that is not selected

Control: yes

Code: `id="tab-privacy"`

- Given the screen reader is on
- When I move focus to the "Privacy" tab
- Then the screen reader announces "Privacy"
- And the screen reader does not announce that it is selected

## Test case 3: the panel of the selected tab

Code: `role="tabpanel"`

- Given the screen reader is on
- When I press the Down arrow button on the "General" tab
- Then focus moves to the panel
- And the screen reader announces "General" as the name of the panel
- And the screen reader announces that it is a tab panel or a panel
