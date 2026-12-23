# tvtests

A collection of simple HTML pages for testing accessibility support in TV browsers, HbbTV applications and assistive technologies.

All content in this repository follows [CONTENT-GUIDE.md](CONTENT-GUIDE.md).

Each test has its own folder and is available at a short URL, for example:

    https://bbc.github.io/tvtests/headings/

Open the page inside an HbbTV application running on a TV. The page is loaded in the application’s built-in web view. Use the relevant assistive technology or accessibility feature. Observe the behaviour and perform the listed checks. The home page lists all tests, grouped by category.

## Page structure

Every test page follows the same layout:

- A level 1 heading with the test name.
- A short description explaining what the feature is and why it matters.
- The test inside a bordered container.
- A generated **Code** section showing the HTML being tested.
- A **Checks** section explaining what to verify.
- An example announcement, where relevant.
- A **Back to test index** link.

Most pages also include the spatial navigation script (see below).

The layout is based on Steve Faulkner's HTML5 Accessibility project (html5accessibility.com) and The Paciello Group's assistive technology browser tests.

Each page includes a list of checks:

- **Supported** or **Not supported** checks are detected automatically when the page loads. These show whether the browser supports the feature.
- **Manually test** checks must be verified by listening to the screen reader.

Comparing the automatic and manual results helps identify where support is missing. For example, if the browser supports a feature but the screen reader does not announce it, the issue is likely with the screen reader rather than the browser.

The **Code** section is generated directly from the live test markup, so it always matches the code being tested.

## Rules for test pages

1. Keep each page as simple as possible. Every extra element can affect how a screen reader behaves. Apart from the back button, avoid additional navigation, analytics and external requests.

2. Use plain HTML, CSS and JavaScript only. Do not use frameworks, libraries or package managers. The pages are written by hand and are not built. The one script in `tools/` only makes the app's list of tests, and needs nothing but Node. Inline event handlers are acceptable where needed. Each test should work as a single HTML file using the shared assets in this repository.

3. `tests.css` only styles the page layout, focus indicators and back button. Do not add CSS that changes the appearance of elements inside the test container. Default browser rendering is part of the test.

4. Every page must include:

   ```html
   <meta name="robots" content="noindex">
   ```

   The site is publicly available so it can be opened on TVs without signing in, but it is not intended to appear in search results.

5. There is no build process. Files are served exactly as they are committed. The `.nojekyll` file prevents GitHub Pages from modifying the output.

6. Results are kept beside the test they belong to, in a `results.json` file in the test's folder. The file can also hold a `summary`: one short note for a platform, as in `"summary": { "firetv": "..." }`. The app shows it under the results of the test. Use it where the records alone do not explain the result, such as a screen reader with two modes. It says what happened and not why. Each record holds what was observed and the conditions. What was observed goes in up to four fields, and a record has only the ones that apply: `heard` (the words of the screen reader, word for word), `sound` (sound from a video), `showed` (text that the page showed, such as a count) and `seen` (what the tester saw on the screen, such as a focus outline). `note` holds the rest. The conditions are: the device, the screen reader and its verbosity, the browser version and the date. Write a record for a reader who sees the test for the first time: what was tested, the conditions, and what was heard or seen. Do not write about the history of a test, an earlier version of a page, an earlier day, or how the result was recorded. The `result` of a record is one letter: `s` supported, `n` supported with a note, `p` partly supported, `x` not supported, or `o` where the television has no setting for the test case, so it cannot be run there. A test case with `o` is shown as "No setting on the television", is counted as done, and does not count in the result of the test. Use `h` where the test case needs HbbTV and the platform does not have it: it is shown as "No HbbTV on this platform" and follows the same rules. The counts show both as "Not available". Analysis and findings that go beyond a single test do not belong in this repository.

7. Documentation should be complete on its own. Do not assume readers know the project's history or refer to previous discussions or versions.

## The app

`app/` is one page that runs the tests like a television app, for use with a remote: a menu on the left, the tests grouped by user need, and the results so far. It is at `/tvtests/app/`.

- It reads the list of tests, their user needs and their technique groups from `app/tests.json`. That file is built from the `test.md` in each test's folder and is not edited by hand.
- It reads each test from the test's own page when the test is opened, and copies the test case as it is. A test is written once, in its own folder, and keeps its own address.
- The address never changes while the app is in use. Loading a new address from inside BBC iPlayer has closed iPlayer on a Samsung television.
- The app adds no spoken messages and does not change the markup of a test case. It does style the test case to match the rest of the app. Those rules, in `app/app.css`, only change how the test looks (colour, font, spacing, borders) and never what a screen reader is given, so they do not set `display`, `visibility`, `content` or `list-style`. The test's own page stays unstyled, as rule 3 says.
- "Load latest version" fetches the page again and, if the build label is newer, puts the new page in place of the one that is open. Every published change needs a new build label: run `node tools/build-tests.js --stamp`, which also changes the `?v=` numbers.
- The type sizes, the spacing steps and the colours are listed at the top of `app/app.css`. Use only those values, so the pages stay consistent.
- Scripts are ES5, for older television browsers. Check with `npx -y acorn --ecma5 --silent app/app.js`.

### Adding a test

1. Make a folder named after the test, in lower case with hyphens.
2. Add the test page to it as `index.html`, following the rules above.
3. Add a `test.md` beside it:

   ```markdown
   ---
   name: aria-labelledby
   line: Whether other text on the page supplies the name
   tested: The `aria-labelledby` attribute
   needs: [5, 2]
   technique: Semantics
   kind: listen
   browser_check: none
   ---

   ## Test case 1: the button points only at the heading

   - Given a screen reader is on
   - When I move to Play under Most Popular
   - Then I hear "Most Popular" as the button's name
   - And I do not hear "Play"
   ```

   - `name` and `line` are what the app shows for the test.
   - `needs` are numbers from `app/config.json`, with the main need first.
   - `tested` is what the test is about, in a few words. Put names from the code between backticks; the app shows them in a code font. It can be left out.
   - `technique` is the group it appears under on the Categories part of the Tests page. Use `Custom techniques` for a test of something that an app makes with its own script, such as a name that the page builds on focus, and not of a feature of HTML or WAI-ARIA.
   - `kind` is how the test is judged: `listen` (with a screen reader), `look` (seen on screen), `setting` (a television setting that should reach the page) or `report` (the page says what it received).
   - `browser_check` is what the page asks the browser, or `none`. It can ask about an element (`element dialog`), an input type (`inputType search`), a property (`idl showModal on dialog`), an object (`api matchMedia`), a media query (`mediaQuery forced-colors`), a selector (`selector :focus-visible`), or if it can play the video files of the tests (`canPlay mp4`). Ask about the thing the test is about: the element, input type, property or query that the test uses. The answer is shown as Supported or Not supported, so a result from an old television shows if its browser has the feature. There is no check for an event, because a browser can send an event and have no property named for it.
   - In `name` and in the heading of a test case, put a name from the code between backticks, as in `` `click` event ``. The app shows it in a code font. Spell it as it is in the code.
   - `method` says how the test works, in one or two sentences for a technical reader: what the page asks the browser or the television, and with which object, event, media query or message. The app shows it as "How the test works". It can be left out: the app then writes the line from `kind` and `browser_check`.
   - `hbbtv` says what HbbTV says about the feature in the test: `every` (every television with HbbTV must do it), `feature` (a television that has the feature, such as a screen reader, must do it) or `recommended`. With it, `hbbtv_text` gives the version, the clause and the rule in one or two sentences. The app shows the text on the test and puts the test in a group on the HbbTV part of the Tests page. Leave both out for a test with no link to HbbTV. In `app/platforms/<id>.json`, `"hbbtv": false` says that the platform does not have HbbTV.
   - `related` lists the folders of tests about a like technique, as in `related: [aria-label, aria-labelledby]`. The app shows a button for each under the test. It can be left out. A value cannot contain a comma, because a comma separates the items of a list.
   - Name a test for the element, attribute, selector, class, event or media query that it is about, followed by that word, as in `` `<dialog>` element `` or `` `aria-current` attribute ``. A name that shows a value needs no word after it, as in `` `role="alert"` ``. Give a plain name to a test of a behaviour, such as "Custom long press".
   - `arrow_script: off` keeps the app's arrow-button script off while focus is in the test case. Use it where the test's own page does not load `js/spatial-nav.js`, so the test is the same in both places.
   - To keep the arrow-button script off for one test case only, put `data-arrows="off"` on its `<div class="test-case">`. The app and the test's own page both obey it.
   - `app_focus_style: off` stops the app adding its own focus style in the test case. Use it for a test about focus styles.
   - A `Control: yes` line under the heading of a test case marks a check: a test case that makes sure the screen reader does not say something. It would pass on a television that ignores the technique, so the app shows it and does not count it in the result of the test. The result of a test is the weakest result of its other test cases.
   - A `Code:` line under the heading of a test case names, between backticks, the pieces of code that the test case is about. "Show code" marks each line that holds one with the number of the test case.
   - A test that needs a script puts it in a `<script>` element inside its `<div class="test-case">`, with every element the script writes to. The app runs that script when it shows the test. A script that listens on `document` or `window` must add its listeners one time only, because the app can show the test more than once.
   - Each `##` heading is a test case, in the order they are on the page, with its Given, When, Then.

4. Push. A GitHub Action runs `node tools/build-tests.js`, rebuilds `app/tests.json` and gives the app a new build label. To do the same by hand, run `node tools/build-tests.js --stamp`.

The user needs and the order of the platforms are in `app/config.json`. A platform is a TV, or a streaming device connected to a TV.

### Platforms, set-ups and inputs

`app/platforms/<id>.json` describes one platform:

- `id`, `name` and `reader` (the name of its screen reader) are required.
- `kind`: "TV" or "Streaming device".
- `setup` and `setupItems`: the settings of the screen reader, as a sentence and as a list.
- `where`: where the tests were run, such as in BBC iPlayer.
- `hbbtv`: `false` if the platform does not have HbbTV.
- `inputs`: the input methods used to operate the device. Each has an `id`, a `type` (`remote`, `keyboard` or `switch`) and a `name`. `model` is optional. Use the manufacturer's name for a remote, such as "Chromecast Voice Remote". For a keyboard or a switch, say how it connects, such as "Bluetooth keyboard". An input appears on "Platforms tested" once a result uses it.
- `setups`: each device and software version tested.

A set-up has:

- `id`: a short name that does not change, such as `s90f-tizen-10`.
- `version`: the software version in a few words, such as `Tizen 10.0`. Name the part that changed, such as `Android WebView 159`. The app shows it wherever it compares versions.
- `firstTested`: the date of the first test on it, such as `2026-12-15`.
- `model`, `connected`, `osName`, `os`, `browser`, `readerVersion` and `hbbtv`: the details shown on "Platforms tested". One that is missing shows "Not recorded".
- `record`: the `software`, `browser` and `reader` shown with each result.
- `summary`: use `false` to keep a set-up out of the summary pages, such as a second device of the same platform. Its results still appear in "Recorded observations".

### Adding results

Results go in `results.json` in the test's folder. Each item in `records` has:

- `setup`: the `id` of a set-up.
- `input`: the `id` of an input. Use a list if more than one input of the same type was used.
- `reader`: whether the screen reader was `on`, `off` or `on and off`. Leave it out only if it was not recorded.
- `verbosity`: the screen reader's mode or verbosity, where it matters.
- `date`, `case` (the number of the test case) and `result`.
- `source`, `note`, and what was observed: `heard`, `sound`, `showed` or `seen`.

`result` is `s` (supported), `n` (supported, with a note), `p` (partly supported), `x` (not supported), `u` (not tested), `o` (no setting on the TV) or `h` (no HbbTV on this platform).

`summary` and `brief` hold short notes about the result, each under the `id` of a set-up.

### Which result is shown

- The app shows the result from the newest set-up where every test case that counts has been run with a remote. If there is none, it uses the newest set-up with a record.
- The app never combines results from two software versions or two types of input.
- Where a result is not from the newest version, lists show its version under the result.
- "Changes in support", on a platform's part of Results, compares only the tests completed on both versions.
- All other results are in "Recorded observations", under "Other software versions", "Other input methods" or "Other devices".

### Adding a new software version

1. Add a set-up to the end of `setups` in the platform's file. Do not change the old one.
2. Run the tests, and add records with the new set-up's `id`. Do not change or remove the old records.

A test keeps its earlier result until every test case has been run on the new version.

### Adding a new TV or streaming device

1. If the platform has no file, add `app/platforms/<id>.json` and add its `id` to `platforms` in `app/config.json`. LG has a file with no remote or set-ups yet.
2. Add its inputs and its first set-up.
3. For a new platform, add its user agent string to `recognise` in `app/app.js`, so the app can detect it.

For a second device of a platform that is already listed, add a set-up with `"summary": false`.

### Adding a keyboard or a switch

1. If the platform's file does not list it, add an input with the type `keyboard` or `switch`. A Bluetooth keyboard is already listed for each platform. Add its `model` when you know it.
2. Add records that use its `id`, separate from the records made with a remote. If a test case names a button on the remote, say in `note` which key or switch was used.

A Bluetooth keyboard and a USB keyboard are two inputs, because the device may handle them differently.

The GitHub Action stops if a record names a set-up, input, test case or result that does not exist.

### What a result means

A result is one of: supported; supported, with a note; partly supported; not supported; not tested. A test judges the television, not the page.

### The accessibility settings of a platform

`app/settings/<id>.json` lists the accessibility settings of one platform, where `<id>` is the id of the platform. The app shows them from "Accessibility settings" on the platform's part of Results. A platform with no file shows "not recorded".

- `from` says where the list comes from: the menu, the model, the software and the date.
- `groups` is a list of groups. Each has a `name` and its `settings`.
- A setting has a `name`, as the menu of the platform shows it, and `says`, the description that the platform shows for it, word for word. Use `null` for `says` when the description is not recorded. Do not write a description of your own.
- `answer` says if an app can find out that the setting is on: `hbbtv` (the HbbTV 2.0.4 setting), `older` (the older HbbTV setting only), `query` (a media query), `no` (it was tested and the app was not told), `none` (an app has no way to ask), `apart` (the setting is for the television and its remote, and is not about apps) or `untested`.
- `observed` is what was seen in the tests, in one or two sentences. `tests` lists the folders of the tests behind the answer. `parts` lists settings inside this setting, each with a `name` and `says`.

## Spatial navigation

`js/spatial-nav.js` uses the **js-spatial-navigation** library (Luke Chang, MPL 2.0). It enables arrow key navigation between interactive elements on TV browsers that do not support spatial navigation themselves. It does not change the test content.

Five tests deliberately do **not** include this script:

- `spatial-nav`
- `keydown`
- `keyup`
- `remote-keys`
- `focus-visible`

These tests measure native focus movement or raw key events, and the library would affect their behaviour.

If a test is specifically checking arrow keys or native focus movement, do not include the spatial navigation script.

## Going back to the index

Each page has a **Back to test index** link. It is a plain link, so the browser does the move. No script on a test page sets a new address: in the BBC iPlayer web view on a Samsung television, an address set from a script has closed iPlayer.

For the same reason, the pages have no script for the remote's back button. What that button does on a test's own page is up to the television. In the app (`app/`), the back button goes back one page and the address never changes.

## Adding a test

Create a new folder using the feature name in lowercase with no spaces. Add a single `index.html` file:

```html
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="robots" content="noindex">
  <title>Feature name</title>
  <link rel="stylesheet" href="../tests.css">
</head>
<body>
  <h1>Feature name</h1>
  <p class="about">One or two sentences on what the feature does and why it matters to screen reader users.</p>

  <div class="test-case">
    <!-- test markup -->
  </div>

  <h2>Checks</h2>
  <p>Items marked Supported or Not supported are detected automatically in this browser and show whether it implements the feature. Items marked Manually test are verified by listening to the screen reader. If the browser implements the feature but the screen reader does not announce it, the gap is likely on the screen reader side.</p>
  <ul id="criteria-list">
    <li id="auto-0">Browser recognises the &lt;feature&gt; element</li>
    <li>Screen reader: what a correct announcement includes</li>
  </ul>

  <p><strong>Example announcement:</strong></p>
  <blockquote>What a correct announcement sounds like</blockquote>

  <a class="back" href="../">Back to test index</a>
  <script src="../js/support-check.js"></script>
  <script>
    SupportCheck.printCode();
    SupportCheck.run([
      { "id": "auto-0", "type": "element", "name": "feature" }
    ]);
  </script>
  <script src="../js/spatial-nav.js"></script>
</body>
</html>
```

`SupportCheck.run()` adds badges to the **Checks** list.

- Every automatic check must have an `id` that matches a list item.
- List items without a matching check are automatically marked **Manually test**.

Supported check types are:

- `element` – checks whether `createElement()` recognises an HTML element.
- `inputType` – checks whether an input type is supported.
- `idl` – checks whether a property exists on an element. Use `on` to specify the element.
- `attribute` – checks whether an attribute can be set and read back. Optionally provide a `value`.
- `event` – checks whether an `on<event>` handler exists on an element, `document` or `window`.
- `api` – checks whether a JavaScript API exists on `window`.

`SupportCheck.printCode()` generates the code example directly from each `.test-case`.

Finally, add a link to the new test in the appropriate section of the root `index.html`.

Images used by tests should be stored in `images/` and referenced using relative paths, for example:

```text
../images/name.svg
```

## Deployment

The site is hosted with GitHub Pages from the root of the `main` branch.

Push to `main` to publish changes.

## The sound in the audio description test

`media/ad-main.mp4` and `media/ad-described.mp4` are two versions of one six-second video, for the "Audio description setting in the app" test. The first says "Main sound. There is no audio description." The second says "Sound with audio description." The speech is computer speech from eSpeak, made with the meSpeak package, and the video was made with ffmpeg. To replace them, keep the two file names and the same length.
