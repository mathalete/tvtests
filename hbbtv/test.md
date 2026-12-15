---
name: HbbTV settings
line: The app gets the accessibility settings of the television.
tested: The HbbTV configuration object, and the HbbTV 2.0.4 accessibility framework with `org.hbbtv.af.featureSupportInfo` and `org.hbbtv.af.featureSettingsQuery`
needs: [4, 10]
technique: Platform
kind: setting
browser_check: [api WebSocket]
---

## Test case 1: the screen reader is on

Code: `"screenReader"`

- Given the screen reader of the television is on
- When I select "Ask the television again"
- Then the "Screen reader" line shows "On"

## Test case 2: the screen reader is off

Code: `"screenReader"`

- Given the screen reader of the television is off
- When I select "Ask the television again"
- Then the "Screen reader" line shows "Off"

## Test case 3: subtitles are on

Code: `subtitlesEnabled` `"subtitles"`

- Given subtitles are on in the menu of the television
- When I select "Ask the television again"
- Then "Reported values" shows "subtitles: true"
- And the "Subtitles" line shows "On"

## Test case 4: a different setting

- Given I changed a setting for high contrast, magnification, audio description, dialogue enhancement or signing in the menu of the television
- When I select "Ask the television again"
- Then the line for that setting shows the new value
