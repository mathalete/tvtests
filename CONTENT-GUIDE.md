# Content guide

This guide is a rule for all content in this repository: test names, descriptions, test cases, result notes, summaries, the text of the app and the tests' own pages.

## Who the content is for

Write for someone who understands digital products but may be unfamiliar with TV accessibility: designers, engineers, accessibility specialists, testers and product managers.

## Principles

- Use natural, professional, conversational British English.
- Use plain English without sacrificing technical accuracy.
- Retain established accessibility and engineering terminology.
- Explain unfamiliar concepts when they first appear.
- Use active verbs and identify what performs each action.
- Describe observable behaviour precisely.
- Keep sentences concise and comfortable to read on a TV.
- Remove unnecessary repetition.
- Use sentence case for headings and labels.
- Do not use em dashes.
- Keep terminology consistent across the whole application.

## Name what performs each action

Distinguish the browser, the operating system, the screen reader, the device, the app, a script, the test and the viewer. Use the technically correct subject and verb for each interaction.

| Write | Not |
|---|---|
| The browser fires a `keydown` event | The page gets a signal |
| The app can read the setting | The page gets the setting |
| The TV makes the setting available to the app | The television gives the setting to an app |
| A script moves focus | The page moves focus |
| The test displays each event the browser fires | The page shows what it gets |
| The screen reader announces | The screen reader says |
| The screen reader ignores, or does not announce | The screen reader does not say |

## Terms

| Use | Not |
|---|---|
| TV | Television |
| image | picture |
| position | place |
| screen reader announcements | the words that a screen reader says |
| the order of announcements | the sequence of the words |
| a test was run | a test was done |
| the software version tested | the software it had on the day |

Apply these with judgement. Do not make a blanket find and replace.

## What stays as it is

- The exact wording of the user needs, which comes from research.
- Recorded results, observations, device details and software versions.
- Screen reader announcements, quoted as heard.
- Text inside a test case where that text is what the test checks.
- Text that a TV shows for one of its own settings.

## Titles of tests

Name every element and attribute that a test checks in its title, for example `role="tablist"`, `role="tab"`, `role="tabpanel"` and `aria-selected`.

## Related tests

Link two tests when one of these is true:

- They are the HTML and ARIA ways of doing the same thing, such as `disabled` and `aria-disabled`.
- They are parts of the same pattern, such as a roving `tabindex` and `role="toolbar"`.
- One test uses the feature that the other tests, such as `<label>` and `<input type="search">`.

Every link goes both ways. Do not link two tests only because they are in the same category.

## Results

- Report what was observed. Do not give a cause unless it was checked.
- Do not generalise from one device to a manufacturer or a platform.
- Write a record so that a reader with no history of the test can follow it.
- A test case that passes on a TV that ignores the feature is a control case, such as a media query test with the TV's setting off. It is shown and does not count.
- A test case that depends on a setting of the TV can be "Not supported" only where the TV has a setting whose own description says that it does the same thing. Where the TV has no such setting, record "No setting on the TV", and name the nearest setting and what was observed.
- Where the TV has such a setting, the browser recognises the feature and the setting does not change it, record "Partly supported". The browser supports the feature and an app can use it, and the TV's setting does not reach it. Record "Not supported" where the browser does not recognise the feature.

## Check what a change affects

Before changing content, list what else depends on it, and make those changes in the same piece of work. Say in the report what was checked and what was left.

| When this changes | Check these |
|---|---|
| A test's title, description or test cases | The test's own page, the old index, the tests that link to it, the TV settings mapped to it, its HbbTV line |
| A result, or a rule for results | The other tests the rule applies to, the notes and summaries that describe the result, the observations on TV settings, the counts on Home, Results and Compare platforms |
| A TV setting or its mapping | The tests it maps to, their test case conditions and notes, the answer to "Can an app detect that it is on?" |
| A category or a user need | The category summary, the "Mainly supports" line, the tests listed under it |
| An HbbTV group or clause | The test's HbbTV line, the page numbers, the tests in the same group |
| A term or a rule in this guide | Every place that uses the old term or the old rule |

## Before publishing

Draft new or changed content for review before it is built or published.
