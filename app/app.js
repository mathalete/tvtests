/*
 * The television tests app.
 *
 * One page. It reads the list of tests and the user needs from tests.json,
 * and reads each test from that test's own page (../<name>/index.html) when
 * the test is opened. Each test stays a complete page at its own address.
 *
 * The address never changes while the app is in use. Loading a new address
 * from inside BBC iPlayer has closed iPlayer on a Samsung television.
 *
 * Nothing here touches the markup inside a test case, and the app adds no
 * spoken messages of its own, so what is heard on a test is the television
 * and its screen reader alone.
 *
 * ES5 only, for older television browsers.
 */
(function () {
  "use strict";

  var main = document.getElementById("app-main");
  var menu = document.getElementById("app-menu");
  var buildLabel = document.getElementById("build-label").textContent;
  var stamp = "?v=" + encodeURIComponent(buildLabel);

  var data = null;        // tests.json
  var records = {};       // slug -> array of result records
  // What HbbTV says about the feature in a test. A test has one of these
  // in "hbbtv" in its test.md, or none.
  var HBBTV = [
    { id: "every", title: "Required by HbbTV 2.0.4 for every television" },
    { id: "feature", title: "Required by HbbTV 2.0.4 for a television that has the feature" },
    { id: "recommended", title: "Recommended by HbbTV 2.0.4" },
    { id: "none", title: "Not in HbbTV" }
  ];

  function hbbtvById(id) {
    var i;
    for (i = 0; i < HBBTV.length; i += 1) { if (HBBTV[i].id === id) { return HBBTV[i]; } }
    return HBBTV[HBBTV.length - 1];
  }

  // The platforms that do not have HbbTV, as words: "Fire TV and Google TV".
  function withoutHbbtv() {
    var names = [], i;
    for (i = 0; i < data.devices.length; i += 1) { if (data.devices[i].hbbtv === false) { names.push(data.devices[i].name); } }
    return names.length > 1 ? names.slice(0, -1).join(", ") + " and " + names[names.length - 1] : names.join("");
  }

  var compareGroup = "differ"; // the group on show in "Compare platforms"
  var allSort = "az";     // the sequence of the "All tests" list: az, za or todo
  var summaries = {};     // slug -> { platform id: a short note on the result }
  var codeOf = {};        // slug -> the code of the test, as it is in its file
  var stack = [];         // where the viewer has been: {view, param, focus}
  var lastInPage = null;  // the item focus was on before it went to the menu
  var lastKey = "None yet";
  var device = recognise(navigator.userAgent);

  var BACK_KEYS = { 10009: 1, 461: 1, 27: 1, 8: 1 };
  var WORDS = { s: "Supported", n: "Supported, with a note", p: "Partly supported", x: "Not supported", u: "Not tested", o: "No setting on the television", h: "No HbbTV on this platform", a: "Not available" };
  var COLOURS = { s: "#6fd08c", n: "#6fd08c", p: "#ffc857", x: "#ff8a80", u: "#8a8a96", o: "#8a8a96", h: "#8a8a96", a: "#8a8a96" };

  /* ---------- Small helpers ---------- */

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) { node.className = className; }
    if (text !== undefined && text !== null) { node.appendChild(document.createTextNode(text)); }
    return node;
  }

  // Text with the names from the code between backticks, as in test.md.
  // The names go in a code font; the words round them stay as they are.
  function rich(node, text) {
    var pieces = String(text).split("`"), i;
    for (i = 0; i < pieces.length; i += 1) {
      if (pieces[i]) { node.appendChild(i % 2 ? el("code", "app-name", pieces[i]) : document.createTextNode(pieces[i])); }
    }
    return node;
  }

  function elRich(tag, className, text) { return rich(el(tag, className), text); }

  // The same text with no backticks, for where only plain text can go.
  function plain(text) { return String(text).replace(/`/g, ""); }

  function add(parent) {
    var i;
    for (i = 1; i < arguments.length; i += 1) {
      if (arguments[i]) { parent.appendChild(arguments[i]); }
    }
    return parent;
  }

  function button(className, text, key, onPress) {
    var node = el("button", className, text);
    node.type = "button";
    node.setAttribute("data-key", key);
    node.addEventListener("click", onPress);
    return node;
  }

  // A small arrow at the end of a row or tile that opens something, so it
  // can be told apart from a row that only shows information.
  function arrow() {
    var ns = "http://www.w3.org/2000/svg", svg = document.createElementNS(ns, "svg"), path = document.createElementNS(ns, "path");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("class", "app-go");
    path.setAttribute("d", "M9 5l7 7-7 7");
    svg.appendChild(path);
    return svg;
  }

  function get(url, done) {
    var request = new XMLHttpRequest();
    request.onreadystatechange = function () {
      if (request.readyState !== 4) { return; }
      done(request.status === 200 ? request.responseText : null);
    };
    request.open("GET", url, true);
    request.send();
  }

  function recognise(agent) {
    if (/Tizen/i.test(agent)) { return "samsung"; }
    if (/Web0S|webOS|NetCast/i.test(agent)) { return "lg"; }
    if (/AFT/.test(agent)) { return "firetv"; }
    if (/Android/i.test(agent) && /wv-atv|Android TV|GoogleTV|BRAVIA|Chromecast/i.test(agent)) { return "googletv"; }
    return "";
  }

  function shownDevice() { return device || "samsung"; }

  function deviceById(id) {
    var i;
    for (i = 0; i < data.devices.length; i += 1) {
      if (data.devices[i].id === id) { return data.devices[i]; }
    }
    return null;
  }

  function testBySlug(slug) {
    var i;
    for (i = 0; i < data.tests.length; i += 1) {
      if (data.tests[i].slug === slug) { return data.tests[i]; }
    }
    return null;
  }

  function needById(id) {
    var i;
    for (i = 0; i < data.needs.length; i += 1) {
      if (data.needs[i].id === id) { return data.needs[i]; }
    }
    return null;
  }

  // The tests in a list: for a need, those with it as their main need and
  // then those that also serve it. For a technique, those in its category.
  function testsIn(kind, id) {
    var first = [], also = [], i, test;
    if (kind === "all") {
      first = data.tests.slice();
      first.sort(function (a, b) {
        var x = a.name.replace(/^[^a-z0-9]+/i, "").toLowerCase(), y = b.name.replace(/^[^a-z0-9]+/i, "").toLowerCase();
        var order = x < y ? -1 : (x > y ? 1 : 0), p, q;
        if (allSort === "za") { return -order; }
        if (allSort === "todo") {
          // Tests with no result on the platform come first.
          p = testResult(a.slug, shownDevice()) === "u" ? 0 : 1;
          q = testResult(b.slug, shownDevice()) === "u" ? 0 : 1;
          if (p !== q) { return p - q; }
        }
        return order;
      });
      return first;
    }
    for (i = 0; i < data.tests.length; i += 1) {
      test = data.tests[i];
      if (kind === "cat") {
        if (test.cat === id) { first.push(test); }
      } else if (kind === "hbbtv") {
        if ((test.hbbtv || "none") === id) { first.push(test); }
      } else if (test.need === id) {
        first.push(test);
      } else if (test.also.indexOf(id) !== -1) {
        also.push(test);
      }
    }
    return first.concat(also);
  }

  function formatDate(iso) {
    var months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    var parts = iso.split("-");
    return Number(parts[2]) + " " + months[Number(parts[1]) - 1] + " " + parts[0];
  }

  /* ---------- Results ---------- */

  // The result of one test case on one device, from its records. A case
  // with no record is "u", not tested.
  function caseResult(slug, deviceId, caseNumber) {
    var list = records[slug] || [], found = [], i;
    for (i = 0; i < list.length; i += 1) {
      if (list[i].device === deviceId && list[i].case === caseNumber) { found.push(list[i].result); }
    }
    // "o": the television has no setting for this test case, so it cannot
    // be run there. It is done, and it does not count in the result of
    // the test.
    // "h": the platform has no HbbTV, and the test case needs it. The same
    // rules apply.
    if (found.length && combine(found) === "u" && found.indexOf("h") > -1) { return "h"; }
    if (found.length && combine(found) === "u" && found.indexOf("o") > -1) { return "o"; }
    return combine(found);
  }

  // The test cases of a test that count in its result. A test case marked
  // "Control: yes" in test.md is a check that nothing more is said. It
  // would pass on a television that ignores the technique, so it is shown
  // and does not count.
  function countingCases(test) {
    var numbers = [], i;
    for (i = 0; i < test.cases.length; i += 1) { if (!test.cases[i].control) { numbers.push(i + 1); } }
    if (!numbers.length) { numbers.push(1); }
    return numbers;
  }

  // How many of those test cases have a result on one device.
  function runCount(slug, deviceId) {
    var test = testBySlug(slug), numbers = countingCases(test), run = 0, i;
    for (i = 0; i < numbers.length; i += 1) { if (caseResult(slug, deviceId, numbers[i]) !== "u") { run += 1; } }
    return { run: run, all: numbers.length };
  }

  // The result of a whole test on one device: the weakest result of the
  // test cases that count and have been run.
  function testResult(slug, deviceId) {
    var test = testBySlug(slug), numbers = countingCases(test), found = [], none = 0, noHbbtv = false, i, result;
    for (i = 0; i < numbers.length; i += 1) {
      result = caseResult(slug, deviceId, numbers[i]);
      if (result === "o" || result === "h") { none += 1; if (result === "h") { noHbbtv = true; } }
      if (result !== "u" && result !== "o" && result !== "h") { found.push(result); }
    }
    // Every test case that was done has no setting on the television.
    if (!found.length && none) { return noHbbtv ? "h" : "o"; }
    return combine(found);
  }

  // The weakest result. One "not supported" gives not supported. If not,
  // one "partly supported" gives partly supported. If not, one note gives
  // supported with a note. This is the rule of the HTML5 accessibility
  // tests by Steve Faulkner: a feature is as good as its weakest part.
  function combine(results) {
    var order = ["x", "p", "n", "s"], i;
    if (!results.length) { return "u"; }
    for (i = 0; i < order.length; i += 1) { if (results.indexOf(order[i]) > -1) { return order[i]; } }
    return "u";
  }

  function symbol(result) {
    var ns = "http://www.w3.org/2000/svg";
    var svg = document.createElementNS(ns, "svg");
    var colour = COLOURS[result];
    var shape = document.createElementNS(ns, "circle");
    var mark;
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("class", "app-sym");
    shape.setAttribute("cx", "12");
    shape.setAttribute("cy", "12");
    if (result === "h" || result === "a") { result = "o"; }
    if (result === "u" || result === "p" || result === "o") {
      shape.setAttribute("r", "9");
      shape.setAttribute("fill", "none");
      shape.setAttribute("stroke", colour);
      shape.setAttribute("stroke-width", "2");
      if (result === "u") { shape.setAttribute("stroke-dasharray", "3 3"); }
    } else {
      shape.setAttribute("r", "10");
      shape.setAttribute("fill", colour);
    }
    svg.appendChild(shape);
    mark = document.createElementNS(ns, "path");
    if (result === "s" || result === "n") { mark.setAttribute("d", "M7 12.5l3.2 3.2L17 9"); }
    if (result === "x") { mark.setAttribute("d", "M8 8l8 8M16 8l-8 8"); }
    if (result === "p") { mark.setAttribute("d", "M12 4a8 8 0 0 0 0 16z"); mark.setAttribute("fill", colour); }
    // No setting: a line through the ring.
    if (result === "o") { mark.setAttribute("d", "M7 12h10"); mark.setAttribute("stroke", colour); mark.setAttribute("stroke-width", "2"); svg.appendChild(mark); return svg; }
    if (result !== "u") {
      if (result !== "p") {
        mark.setAttribute("fill", "none");
        mark.setAttribute("stroke", "#0f0f14");
        mark.setAttribute("stroke-width", "2.4");
      }
      svg.appendChild(mark);
    }
    return svg;
  }

  // A result as a symbol and a word. "before" is said by a screen reader
  // ahead of the word and is not shown, such as the name of the device.
  // "short" is for the narrow columns of a list.
  function chip(result, before, after, short) {
    var node = el("span", "app-chip");
    if (before) { node.appendChild(el("span", "app-hidden app-device", before + ": ")); }
    node.appendChild(symbol(result));
    node.appendChild(document.createTextNode((short && result === "n" ? "Supported, note" : (short && result === "o" ? "No setting" : (short && result === "h" ? "No HbbTV" : WORDS[result]))) + (after || "")));
    // A full stop for the screen reader, so results in a row do not run on.
    node.appendChild(el("span", "app-hidden", ". "));
    return node;
  }

  // Words for a result that is not from every test case: " (1 of 2 run)".
  function partRun(slug, deviceId) {
    var count = runCount(slug, deviceId);
    return count.run && count.run < count.all ? " (" + count.run + " of " + count.all + " run)" : "";
  }

  // Counts for a list of tests on one device.
  function tally(tests, deviceId) {
    var counts = { s: 0, p: 0, x: 0, o: 0, u: 0, run: 0, all: tests.length }, i, result;
    for (i = 0; i < tests.length; i += 1) {
      result = testResult(tests[i].slug, deviceId);
      if (result === "n") { result = "s"; }
      if (result === "h") { result = "o"; }
      counts[result] += 1;
      if (result !== "u") { counts.run += 1; }
    }
    return counts;
  }

  function bar(counts) {
    var node = el("span", "app-bar"), order = ["s", "p", "x", "o"], i, part;
    node.setAttribute("aria-hidden", "true");
    for (i = 0; i < order.length; i += 1) {
      if (counts[order[i]]) {
        part = el("span");
        part.style.width = (100 * counts[order[i]] / counts.all) + "%";
        part.style.backgroundColor = COLOURS[order[i]];
        node.appendChild(part);
      }
    }
    return node;
  }

  // The counts of a bar as symbols and numbers, so the bar does not rely
  // on colour. Hidden from a screen reader, which is given the words.
  function marks(counts) {
    var node = el("span", "app-marks"), order = ["s", "p", "x", "o", "u"], i;
    node.setAttribute("aria-hidden", "true");
    for (i = 0; i < order.length; i += 1) {
      if (counts[order[i]]) { add(node, add(el("span", "app-mark"), symbol(order[i]), document.createTextNode(String(counts[order[i]])))); }
    }
    return node;
  }

  // The counts in words.
  function countWords(counts) {
    var names = [["s", "supported"], ["p", "partly supported"], ["x", "not supported"], ["o", "not available"], ["u", "not tested"]], parts = [], i;
    for (i = 0; i < names.length; i += 1) { if (counts[names[i][0]]) { parts.push(counts[names[i][0]] + " " + names[i][1]); } }
    return parts.join(", ");
  }

  /* ---------- Moving between pages ---------- */

  function top() { return stack[stack.length - 1]; }

  // Remember which item has focus, so Back can return to it.
  function remember() {
    var active = document.activeElement;
    if (top() && active && main.contains(active) && active.getAttribute("data-key")) {
      top().focus = active.getAttribute("data-key");
    }
  }

  function go(view, param) {
    remember();
    stack.push({ view: view, param: param, focus: null });
    draw();
  }

  // Replace the page on show, for Next test and Previous test, so Back
  // still returns to the list.
  function swap(view, param) {
    stack[stack.length - 1] = { view: view, param: param, focus: null };
    draw();
  }

  // A page chosen from the menu starts again from Home.
  function goTop(view) {
    stack = [{ view: "home", param: null, focus: view }];
    if (view !== "home") { stack.push({ view: view, param: null, focus: null }); }
    draw();
  }

  function back() {
    if (stack.length < 2) { return false; }
    // Going back from a test lands on that test's row in the list.
    if (top().view === "test") { stack[stack.length - 2].focus = (stack[stack.length - 2].view === "setting" ? "related-" : "test-") + top().param.slug; }
    stack.pop();
    draw();
    return true;
  }

  function focusFirst() {
    var wanted = top().focus, all = main.querySelectorAll("[data-key]"), i, first;
    for (i = 0; i < all.length; i += 1) {
      if (wanted && all[i].getAttribute("data-key") === wanted) { all[i].focus(); return; }
    }
    first = main.querySelector("[data-first]") || all[0];
    if (first) { first.focus(); }
  }

  function setCurrent(view) {
    var buttons = menu.getElementsByTagName("button"), i, owner;
    owner = { home: "home", tests: "tests", need: "tests", cat: "tests", hbbtv: "tests", results: "results", platforms: "results", settings: "results", setting: "results", about: "about" }[view];
    for (i = 0; i < buttons.length; i += 1) {
      if (owner && buttons[i].getAttribute("data-view") === owner) {
        buttons[i].setAttribute("aria-current", "page");
      } else {
        buttons[i].removeAttribute("aria-current");
      }
    }
  }

  function draw() {
    var state = top(), leftovers, i;
    var views = { home: drawHome, tests: drawTests, need: drawList, cat: drawList, hbbtv: drawList, code: drawCode, results: drawResults, test: drawTest, heard: drawHeard, platforms: drawPlatforms, settings: drawSettings, setting: drawSetting, about: drawAbout };
    while (main.firstChild) { main.removeChild(main.firstChild); }
    // The script of a test can put an object at the end of the page to ask
    // the television a question. It goes when the page changes.
    leftovers = document.querySelectorAll("body > object");
    for (i = 0; i < leftovers.length; i += 1) { leftovers[i].parentNode.removeChild(leftovers[i]); }
    window.scrollTo(0, 0);
    if (state.view !== "test" && state.view !== "heard" && state.view !== "code") { setCurrent(state.view); }
    views[state.view](state.param);
    if (state.view !== "test") { focusFirst(); }
  }

  // The top of every page: Back, where the page has one, and the name of
  // the page above this one. It is the same height on every page.
  function pageTop(above, withBack) {
    var node = el("div", withBack ? "app-top" : "app-top app-top-plain");
    if (withBack) { node.appendChild(button("app-btn", "Back", "back", function () { back(); })); }
    node.appendChild(elRich("p", "app-kicker", above));
    return node;
  }

  // A page in parts: a row of buttons and one part shown at a time. With a
  // remote, text below the foot of the screen cannot be reached unless
  // something there takes focus, so a long page is split into parts that
  // each fit on the screen. "list" holds {label, build}; build is given
  // the element to fill.
  function parts(list) {
    var row = el("div", "app-parts"), box = el("div"), buttons = [], i;
    function show(index) {
      var j;
      top().part = index;
      while (box.firstChild) { box.removeChild(box.firstChild); }
      list[index].build(box);
      for (j = 0; j < buttons.length; j += 1) {
        buttons[j].className = j === index ? "app-btn is-selected" : "app-btn";
        buttons[j].lastChild.textContent = j === index ? ", selected" : "";
      }
    }
    function presser(index) { return function () { show(index); }; }
    for (i = 0; i < list.length; i += 1) {
      buttons[i] = button("app-btn", list[i].label, "part-" + i, presser(i));
      buttons[i].appendChild(el("span", "app-hidden", ""));
      row.appendChild(buttons[i]);
    }
    if (buttons.length) {
      buttons[0].setAttribute("data-first", "");
      show(top().part && top().part < list.length ? top().part : 0);
    }
    add(main, row, box);
  }

  // The names above the columns of results: each television and its
  // screen reader. Hidden from a screen reader, as every row says them.
  function columns(first, opens) {
    var node = el("div", opens ? "app-cols app-cols-go" : "app-cols app-cols-static"), j, cell;
    node.setAttribute("aria-hidden", "true");
    node.appendChild(el("span", "", first));
    for (j = 0; j < data.devices.length; j += 1) {
      cell = el("span", "app-cell", data.devices[j].name);
      cell.appendChild(el("span", "app-cell-line", data.devices[j].reader));
      node.appendChild(cell);
    }
    return node;
  }

  /* ---------- Home ---------- */

  // The name of the app. It is the heading of Home, and the line above
  // the heading of the pages that Home opens.
  var HOME_NAME = "Accessibility support on televisions";

  // A platform in a few words: its type, its operating system if that is
  // recorded, and its screen reader.
  function platformLine(tv, lower) {
    var words = [];
    if (tv.kind) { words.push(lower ? tv.kind.toLowerCase() : tv.kind); }
    if (tv.osName) { words.push(tv.osName); }
    words.push(tv.reader);
    return words.join(", ");
  }

  function nextUntested() {
    var i, j, list;
    for (i = 0; i < data.needs.length; i += 1) {
      list = testsIn("need", data.needs[i].id);
      for (j = 0; j < list.length; j += 1) {
        if (list[j].need === data.needs[i].id && testResult(list[j].slug, shownDevice()) === "u") {
          return { kind: "need", id: data.needs[i].id, slug: list[j].slug };
        }
      }
    }
    return null;
  }

  function drawHome() {
    var counts = tally(data.tests, shownDevice());
    var tv = deviceById(shownDevice());
    var list = el("ul", "app-counts");
    var actions = el("div", "app-actions");
    var next = nextUntested();
    var kinds = [["s", "app-s", "Supported"], ["p", "app-p-res", "Partly supported"], ["x", "app-x", "Not supported"], ["o", "", "Not available"], ["u", "", "Not tested"]];
    var i, j, item, carry;

    add(main,
      el("h1", "app-h1", HOME_NAME),
      el("p", "app-p", "These tests show which web features each platform supports, in its browser and its screen reader. A platform is a television, or a streaming device that is connected to a television. Each test is in a group for a user need."));
    if (device) {
      // On a television the app recognises: that television's results.
      main.appendChild(el("h2", "app-h2", "Results on this platform: " + tv.name + ", " + platformLine(tv, true)));
      for (i = 0; i < kinds.length; i += 1) {
        item = el("li", "app-count " + kinds[i][1]);
        add(item, el("span", "app-count-number", String(counts[kinds[i][0]])), symbol(kinds[i][0]), document.createTextNode(kinds[i][2]));
        list.appendChild(item);
      }
      main.appendChild(list);
    } else {
      // On a computer, or a television the app does not recognise: a row
      // for every television.
      main.appendChild(el("h2", "app-h2", "Results on each platform"));
      list = el("ul", "app-list");
      for (j = 0; j < data.devices.length; j += 1) {
        counts = tally(data.tests, data.devices[j].id);
        item = el("li", "app-row app-row-static");
        item.appendChild(add(el("span", "app-row-main"),
          add(el("span", "app-row-name", data.devices[j].name), el("span", "app-hidden", ".")),
          add(el("span", "app-row-line", platformLine(data.devices[j])), el("span", "app-hidden", "."))));
        for (i = 0; i < kinds.length; i += 1) {
          item.appendChild(add(el("span", "app-cell app-cell-count"), symbol(kinds[i][0]),
            document.createTextNode(counts[kinds[i][0]] + " " + kinds[i][2].toLowerCase()), el("span", "app-hidden", ". ")));
        }
        list.appendChild(item);
      }
      main.appendChild(list);
    }

    if (next) {
      carry = button("app-btn", null, "carry", function () {
        remember();
        stack.push({ view: next.kind, param: next.id, focus: "test-" + next.slug });
        stack.push({ view: "test", param: { kind: next.kind, id: next.id, slug: next.slug }, focus: null });
        draw();
      });
      rich(carry, "Next test to run: " + testBySlug(next.slug).name);
      carry.setAttribute("data-first", "");
      actions.appendChild(carry);
    }
    add(actions,
      button("app-btn", "Tests", "tests", function () { go("tests"); }),
      button("app-btn", "Results", "results", function () { go("results"); }),
      button("app-btn", "About", "about", function () { go("about"); }));
    main.appendChild(actions);
  }

  /* ---------- Tests: by user need, by category, and all ---------- */

  function drawTests() {
    function tiles(kind, items, words) {
      return function (box) {
        var list = el("ul", "app-tiles"), i;
        box.appendChild(el("p", "app-p", words));
        for (i = 0; i < items.length; i += 1) { list.appendChild(tile(kind, items[i].id !== undefined ? items[i].id : items[i], items[i].title !== undefined ? items[i].title : items[i])); }
        box.appendChild(list);
      };
    }
    add(main, pageTop(HOME_NAME, true), el("h1", "app-h1", "Tests"));
    parts([
      { label: "User needs", build: tiles("need", data.needs, "Each test is in a group for a user need. Select a user need to see its tests.") },
      { label: "Categories", build: tiles("cat", data.cats, "The categories make a test easier to find. Select a category to see its tests.") },
      { label: "HbbTV", build: function (box) {
        var none = withoutHbbtv();
        tiles("hbbtv", HBBTV, "HbbTV is a standard for televisions. The groups show what HbbTV says about the feature in each test. HbbTV does not make a television have a screen reader or any other accessibility feature. It says what a television must tell an app, and what a feature must do where the television has it." +
          (none ? " HbbTV does not apply to " + none + ", which do not have it. A test in these groups can be done there, and its result shows what that platform does." : ""))(box);
      } },
      { label: "All tests", build: function (box) {
        var words = [], j;
        for (j = 0; j < data.devices.length; j += 1) { words.push(data.devices[j].name + " " + tally(data.tests, data.devices[j].id).run); }
        var sorts = [["az", "A to Z"], ["za", "Z to A"], ["todo", "Not tested on " + deviceById(shownDevice()).name + " first"]];
        var row = el("div", "app-actions app-sorts"), rows = el("div"), buttons = [];
        function show() {
          var k;
          while (rows.firstChild) { rows.removeChild(rows.firstChild); }
          testRows(rows, "all", null, testsIn("all"));
          for (k = 0; k < sorts.length; k += 1) {
            buttons[k].className = sorts[k][0] === allSort ? "app-btn is-selected" : "app-btn";
            buttons[k].lastChild.textContent = sorts[k][0] === allSort ? ", selected" : "";
          }
        }
        function sorter(name) { return function () { allSort = name; show(); }; }
        box.appendChild(el("p", "app-p", "Tests with a result on each platform, of " + data.tests.length + ": " + words.join(", ") + "."));
        row.appendChild(el("span", "app-small app-sorts-label", "Sequence of the list:"));
        for (j = 0; j < sorts.length; j += 1) {
          buttons[j] = button("app-btn", sorts[j][1], "sort-" + sorts[j][0], sorter(sorts[j][0]));
          buttons[j].appendChild(el("span", "app-hidden", ""));
          row.appendChild(buttons[j]);
        }
        add(box, row, rows);
        show();
      } }
    ]);
  }

  function tile(kind, id, title) {
    var tests = testsIn(kind, id), counts = tally(tests, shownDevice());
    var item = el("li");
    var node = button("app-tile", null, kind + "-" + id, function () { go(kind, id); });
    var line = tests.length ? tests.length + (tests.length === 1 ? " test, " : " tests, ") + counts.run + " run on " + deviceById(shownDevice()).name : "No tests";
    // The full stop is for the screen reader, between the name and the line.
    add(node, add(el("span", "app-row-main"),
      add(el("span", "app-tile-name", title), el("span", "app-hidden", ".")), el("span", "app-tile-line", line)), arrow());
    item.appendChild(node);
    return item;
  }

  function drawList(id) {
    var kind = top().view;
    var tests = testsIn(kind, id);
    var title = kind === "need" ? needById(id).title : (kind === "hbbtv" ? hbbtvById(id).title : id);

    add(main, pageTop(kind === "need" ? "Tests, user needs" : (kind === "hbbtv" ? "Tests, HbbTV" : "Tests, categories"), true), el("h1", "app-h1", title));
    if (kind === "need" && tests.length) {
      main.appendChild(el("p", "app-p", "These tests are for common techniques that can help with this user need. The list is not complete."));
    }
    if (!tests.length) {
      main.appendChild(el("p", "app-p", "No tests are available for this user need. The example app says each search again and repeats each code."));
      return;
    }
    testRows(main, kind, id, tests);
  }

  // Rows of tests with the result on each platform.
  function testRows(box, kind, id, tests) {
    var list = el("ul", "app-list"), i, j, item, row, cell;
    box.appendChild(columns(tests.length + (tests.length === 1 ? " test" : " tests"), true));

    for (i = 0; i < tests.length; i += 1) {
      item = el("li");
      row = button("app-row", null, "test-" + tests[i].slug, opener(kind, id, tests[i].slug));
      add(row, add(el("span", "app-row-main"),
        add(elRich("span", "app-row-name", tests[i].name), el("span", "app-hidden", ".")),
        add(el("span", "app-row-line", tests[i].line), el("span", "app-hidden", "."))));
      for (j = 0; j < data.devices.length; j += 1) {
        cell = el("span", "app-cell");
        cell.appendChild(chip(testResult(tests[i].slug, data.devices[j].id), data.devices[j].name, partRun(tests[i].slug, data.devices[j].id), true));
        row.appendChild(cell);
      }
      row.appendChild(arrow());
      item.appendChild(row);
      list.appendChild(item);
    }
    box.appendChild(list);
    if (box === main) { markFirst(list); }
  }

  // Arriving on a list, focus starts on its first item and not on Back,
  // so there is less to press past. Back is one press up.
  function markFirst(list) {
    var first = list.querySelector("button");
    if (first) { first.setAttribute("data-first", ""); }
  }

  function opener(kind, id, slug) {
    return function () { go("test", { kind: kind, id: id, slug: slug }); };
  }

  /* ---------- Results for every need ---------- */

  function drawResults() {
    var legend = el("p", "app-small"), order = ["s", "p", "x", "a", "u"], list = [], i;

    function needRows(box, devices, wide) {
      var rows = el("ul", "app-list"), n, j, item, row, cell, tests, counts, done;
      for (n = 0; n < data.needs.length; n += 1) {
        tests = testsIn("need", data.needs[n].id);
        item = el("li");
        row = button("app-row", null, "need-" + data.needs[n].id, needOpener(data.needs[n].id));
        row.appendChild(add(el("span", "app-row-main"), add(el("span", "app-row-name", data.needs[n].title), el("span", "app-hidden", "."))));
        for (j = 0; j < devices.length; j += 1) {
          cell = el("span", wide ? "app-cell app-cell-wide" : "app-cell");
          if (tests.length && wide) {
            counts = tally(tests, devices[j].id);
            add(cell, el("span", "app-hidden app-device", devices[j].name + ": "), bar(counts),
              add(el("span", "", countWords(counts)), el("span", "app-hidden", ". ")));
          } else if (tests.length) {
            // One fact for each platform: the tests that are supported, of
            // the tests that have a result of supported, partly supported
            // or not supported.
            counts = tally(tests, devices[j].id);
            done = counts.s + counts.p + counts.x;
            cell.appendChild(el("span", "app-hidden app-device", devices[j].name + ": "));
            if (done) {
              add(cell, document.createTextNode(counts.s + " of " + done + " supported"), el("span", "app-hidden", ". "), fraction(counts.s, done));
            } else {
              add(cell, document.createTextNode("Not tested"), el("span", "app-hidden", ". "));
            }
          } else if (j === 0) {
            cell.appendChild(document.createTextNode("No tests"));
          }
          row.appendChild(cell);
        }
        row.appendChild(arrow());
        item.appendChild(row);
        rows.appendChild(item);
      }
      box.appendChild(rows);
    }

    // The tests with one result on one platform, as rows that open the test.
    function testsWith(box, tv, result, heading) {
      var rows = el("ul", "app-list"), found = 0, t, item, row, got;
      for (t = 0; t < data.tests.length; t += 1) {
        got = testResult(data.tests[t].slug, tv.id);
        if (got === "h") { got = "o"; }
        if (got === result) {
          found += 1;
          item = el("li");
          row = button("app-row", null, "test-" + data.tests[t].slug, opener("need", data.tests[t].need, data.tests[t].slug));
          add(row, add(el("span", "app-row-main"),
            add(elRich("span", "app-row-name", data.tests[t].name), el("span", "app-hidden", ".")),
            add(el("span", "app-row-line", data.tests[t].line), el("span", "app-hidden", "."))), arrow());
          item.appendChild(row);
          rows.appendChild(item);
        }
      }
      if (found) { add(box, el("h2", "app-h2", heading + ": " + found + (found === 1 ? " test" : " tests")), rows); }
    }

    // The same test on each platform that has results: where the result
    // is the same and where it is different.
    function comparePart(box) {
      var tvs = [], out = [], groups = { s: [], x: [], p: [], differ: [], u: [] }, kinds, buttons = [], picks = el("div", "app-picks"), rows = el("div");
      var t, j, k, values, value, same, names;
      for (j = 0; j < data.devices.length; j += 1) {
        if (tally(data.tests, data.devices[j].id).run) { tvs.push(data.devices[j]); } else { out.push(data.devices[j].name); }
      }
      box.appendChild(el("h2", "app-h2", "The same test on each platform"));
      if (tvs.length < 2) {
        box.appendChild(el("p", "app-p", "This part needs results on two platforms or more."));
        return;
      }
      for (t = 0; t < data.tests.length; t += 1) {
        values = [];
        same = true;
        for (j = 0; j < tvs.length; j += 1) {
          value = testResult(data.tests[t].slug, tvs[j].id);
          if (value === "n") { value = "s"; }
          if (value === "h") { value = "o"; }
          values.push(value);
          if (value !== values[0]) { same = false; }
        }
        if (values.indexOf("u") !== -1) {
          groups.u.push(data.tests[t]);
        } else if (same && groups[values[0]] && values[0] !== "u") {
          groups[values[0]].push(data.tests[t]);
        } else {
          groups.differ.push(data.tests[t]);
        }
      }
      kinds = [["s", "Supported on every platform"], ["x", "Not supported on any platform"], ["p", "Partly supported on every platform"], ["differ", "Different results"], ["u", "Not done on every platform"]];
      names = [];
      for (j = 0; j < tvs.length; j += 1) { names.push(tvs[j].name); }
      box.appendChild(el("p", "app-p", "Platforms with results: " + names.join(", ") + "." + (out.length ? " " + out.join(", ") + (out.length === 1 ? " has" : " have") + " no results and " + (out.length === 1 ? "is" : "are") + " not in the comparison." : "") + " Select a group to see its tests."));

      function show() {
        var list = groups[compareGroup], head, ul, i, n, item, row, cell, label = "";
        for (i = 0; i < kinds.length; i += 1) {
          if (kinds[i][0] === compareGroup) { label = kinds[i][1]; }
          if (buttons[i]) {
            buttons[i].className = kinds[i][0] === compareGroup ? "app-btn app-pick is-selected" : "app-btn app-pick";
            buttons[i].lastChild.textContent = kinds[i][0] === compareGroup ? ", selected" : "";
          }
        }
        while (rows.firstChild) { rows.removeChild(rows.firstChild); }
        rows.appendChild(el("h2", "app-h2", label + ": " + list.length + (list.length === 1 ? " test" : " tests")));
        if (!list.length) { return; }
        head = el("div", "app-cols app-cols-go");
        head.setAttribute("aria-hidden", "true");
        head.appendChild(el("span", "", "Test"));
        for (n = 0; n < tvs.length; n += 1) { head.appendChild(el("span", "app-cell", tvs[n].name)); }
        ul = el("ul", "app-list");
        for (i = 0; i < list.length; i += 1) {
          item = el("li");
          row = button("app-row", null, "test-" + list[i].slug, opener("need", list[i].need, list[i].slug));
          row.appendChild(add(el("span", "app-row-main"), add(elRich("span", "app-row-name", list[i].name), el("span", "app-hidden", "."))));
          for (n = 0; n < tvs.length; n += 1) {
            cell = el("span", "app-cell");
            cell.appendChild(chip(testResult(list[i].slug, tvs[n].id), tvs[n].name, null, true));
            row.appendChild(cell);
          }
          row.appendChild(arrow());
          item.appendChild(row);
          ul.appendChild(item);
        }
        add(rows, head, ul);
      }
      function picker(name) { return function () { compareGroup = name; show(); }; }

      for (k = 0; k < kinds.length; k += 1) {
        // "Partly supported on every platform" shows only when it has tests.
        if (kinds[k][0] === "p" && !groups.p.length) { continue; }
        buttons[k] = button("app-btn app-pick", null, "pick-" + kinds[k][0], picker(kinds[k][0]));
        add(buttons[k], el("span", "app-pick-number", String(groups[kinds[k][0]].length)), el("span", "app-hidden", " tests. "),
          el("span", "app-pick-name", kinds[k][1]), el("span", "app-hidden", ""));
        picks.appendChild(buttons[k]);
      }
      if (!groups[compareGroup].length && compareGroup === "p") { compareGroup = "differ"; }
      add(box, picks, rows);
      show();
    }

    function platformPart(tv, index) {
      return { label: tv.name, build: function (box) {
        var counts = tally(data.tests, tv.id), date = lastTested(tv.id), boxes = el("ul", "app-counts");
        var kinds = [["s", "app-s", "Supported"], ["p", "app-p-res", "Partly supported"], ["x", "app-x", "Not supported"], ["o", "", "Not available"], ["u", "", "Not tested"]], k, item;
        box.appendChild(el("h2", "app-h2", tv.name + ", " + platformLine(tv, true)));
        box.appendChild(el("p", "app-small", (date ? "Newest result: " + formatDate(date) + ". " : "No results are recorded for this platform. ") + "A result is for this platform with the software it had on the day."));
        for (k = 0; k < kinds.length; k += 1) {
          item = el("li", "app-count " + kinds[k][1]);
          add(item, el("span", "app-count-number", String(counts[kinds[k][0]])), symbol(kinds[k][0]), document.createTextNode(kinds[k][2]), el("span", "app-hidden", ". "));
          boxes.appendChild(item);
        }
        box.appendChild(boxes);
        box.appendChild(add(el("div", "app-actions"), button("app-btn", "Details of this platform", "details-" + tv.id, function () {
          remember();
          stack.push({ view: "platforms", param: null, focus: null, part: index });
          draw();
        }), button("app-btn", "Accessibility settings", "settings-" + tv.id, function () { go("settings", tv.id); })));
        if (!counts.run) { return; }
        box.appendChild(el("h2", "app-h2", "Results by user need"));
        needRows(box, [tv], true);
        testsWith(box, tv, "x", "Not supported");
        testsWith(box, tv, "p", "Partly supported");
        testsWith(box, tv, "o", "Not available on this platform");
      } };
    }

    add(main, pageTop(HOME_NAME, true), el("h1", "app-h1", "Results"));
    legend.setAttribute("aria-hidden", "true");
    for (i = 0; i < order.length; i += 1) { legend.appendChild(chip(order[i], null, null, true)); }
    main.appendChild(legend);

    list.push({ label: "All platforms", build: function (box) {
      box.appendChild(el("p", "app-p", "Each line shows the tests that are supported, of the tests done on the platform for the user need. Select a user need to see its tests."));
      box.appendChild(columns("User need", true));
      needRows(box, data.devices, false);
    } });
    list.push({ label: "Compare platforms", build: comparePart });
    for (i = 0; i < data.devices.length; i += 1) { list.push(platformPart(data.devices[i], i)); }
    parts(list);
  }

  // A thin line that shows a part of a whole, such as 7 of 16.
  function fraction(part, whole) {
    var node = el("span", "app-frac"), fill = el("span");
    node.setAttribute("aria-hidden", "true");
    fill.style.width = (100 * part / whole) + "%";
    fill.style.backgroundColor = COLOURS.s;
    node.appendChild(fill);
    return node;
  }

  // What the coloured bar shows, in words for a screen reader.
  function summary(counts) {
    var words = countWords(counts);
    return words ? words + ". " : "No tests. ";
  }

  function needOpener(id) {
    return function () { go("need", id); };
  }

  /* ---------- One test ---------- */

  // Reads a test from its own page and shows its test cases here. The test
  // case elements are copied as they are, and nothing in them is changed.
  function relatedButton(other) {
    var node = button("app-btn", null, "related-" + other.slug, function () {
      go("test", { kind: "need", id: other.need, slug: other.slug });
    });
    rich(node, other.name);
    return node;
  }

  function drawTest(param) {
    var test = testBySlug(param.slug);
    var list = testsIn(param.kind, param.id);
    var place = 0, i;
    for (i = 0; i < list.length; i += 1) { if (list[i].slug === param.slug) { place = i; } }

    var where = (param.kind === "need" ? needById(param.id).title : (param.kind === "all" ? "All tests" : (param.kind === "hbbtv" ? hbbtvById(param.id).title : param.id))) + ", test " + (place + 1) + " of " + list.length;
    var heading = elRich("h1", "app-h1", test.name);
    var holder = el("div", "app-cases");
    var after = el("div");
    var actions = el("div", "app-actions");

    var related = el("div", "app-related");

    add(main, pageTop(where, true), heading, testedLine(test), methodLine(test), hbbtvLine(test), browserLine(test), holder, after, actions, related);

    if (place > 0) {
      actions.appendChild(button("app-btn", "Previous test", "previous", function () {
        swap("test", { kind: param.kind, id: param.id, slug: list[place - 1].slug });
      }));
    }
    if (place < list.length - 1) {
      actions.appendChild(button("app-btn", "Next test", "next", function () {
        swap("test", { kind: param.kind, id: param.id, slug: list[place + 1].slug });
      }));
    }
    if ((records[test.slug] || []).length) {
      actions.appendChild(button("app-btn", "What was recorded", "heard", function () { go("heard", param.slug); }));
    }
    actions.appendChild(button("app-btn", "Show code", "code", function () { go("code", param.slug); }));
    actions.appendChild(button("app-btn", "Load latest version", "latest", loadLatest));

    // Tests about a like technique, from "related" in test.md. Each opens
    // in the group for its own user need, and Back returns to this test.
    if ((test.related || []).length) {
      related.appendChild(el("h2", "app-h2", "Related tests"));
      related.appendChild(el("div", "app-actions"));
      for (i = 0; i < test.related.length; i += 1) {
        related.lastChild.appendChild(relatedButton(testBySlug(test.related[i])));
      }
    }

    get("../" + test.slug + "/index.html" + stamp, function (text) {
      var page, cases, styles, i, j, wrap, label, copy, scripts, found, count = 0;
      // The viewer may have moved on while the test was loading.
      if (top().view !== "test" || top().param.slug !== param.slug) { return; }
      if (!text) {
        after.appendChild(el("p", "app-p", "The app cannot load this test."));
        focusTest(holder, actions);
        return;
      }
      page = new DOMParser().parseFromString(text, "text/html");
      codeOf[test.slug] = readCode(text, page, test);
      // Styles the test's own page sets for its test case.
      styles = page.getElementsByTagName("style");
      for (i = 0; i < styles.length; i += 1) { holder.appendChild(document.importNode(styles[i], true)); }
      cases = page.querySelectorAll(".test-case");
      for (i = 0; i < cases.length; i += 1) {
        wrap = el("div", test.plainFocus ? "app-case app-case-plainfocus" : "app-case");
        if (test.arrows === false) { wrap.setAttribute("data-arrows", "off"); }
        label = cases[i].previousElementSibling;
        if (cases.length > 1) {
          wrap.appendChild(elRich("p", "app-small", test.cases[i] ? test.cases[i].title : (label && /^Test case/.test(label.textContent) ? label.textContent : "Test case " + (i + 1))));
        }
        copy = document.importNode(cases[i], true);
        // A script that comes with the markup does not run when it is put
        // in the page this way. Take each one out; it is run below.
        scripts = [];
        found = copy.getElementsByTagName("script");
        while (found.length) {
          if (!found[0].src) { scripts.push(found[0].textContent); }
          found[0].parentNode.removeChild(found[0]);
        }
        wrap.appendChild(copy);
        if (test.arrows === false) {
          wrap.appendChild(el("p", "app-small", "The arrow-button script of the app is off while focus is in this test case, as it is on the page of the test. Press Back to go out of the test case."));
        }
        // Its Given, When, Then sits straight under the test case.
        if (cases.length === 1 && test.cases.length > 1) {
          // One piece of markup with more than one test case: each set of
          // criteria has its own label.
          for (j = 0; j < test.cases.length; j += 1) {
            wrap.appendChild(elRich("p", "app-small app-case-name", test.cases[j].title));
            wrap.appendChild(criteria(test.cases[j].steps));
          }
        } else if (test.cases[i]) {
          wrap.appendChild(criteria(test.cases[i].steps));
        }
        holder.appendChild(wrap);
        // The scripts of the test case, now that its markup is in the page.
        // The same text as in the file of the test, run without change.
        for (j = 0; j < scripts.length; j += 1) {
          found = document.createElement("script");
          found.text = scripts[j];
          copy.appendChild(found);
        }
        count += 1;
      }
      count = Math.max(count, test.cases.length);
      if (test.cases.length && test.kind === "setting") {
        after.appendChild(el("p", "app-small app-outcome", "A browser can know a setting that the television does not have. If the television has no setting for a test case, the result of that test case is “No setting”. It does not count in the result of the test. An app can then give the viewer its own control."));
      }
      if (test.cases.length && test.kind === "listen") {
        after.appendChild(el("p", "app-small app-outcome", "The sequence of the words, and the words used, change between screen readers. The result shows what the screen reader tells the viewer."));
      }
      describe(after, test, page, count);
      focusTest(holder, actions);
    });
  }

  // Step one of a test: does the browser recognise the feature? The same
  // checks as on the tests' own pages, in the style of the HTML5 test.
  // A check is written in test.md as "element dialog" or
  // "idl showModal on dialog". It says what the browser recognises. It
  // does not show what reaches the screen reader.
  function detect(check) {
    var parts = /^(\S+)\s+(\S+)(?:\s+on\s+(\S+))?$/.exec(check), type, name, on, node, path, obj, i;
    if (!parts) { return null; }
    type = parts[1]; name = parts[2]; on = parts[3];
    try {
      if (type === "element") { return document.createElement(name).toString() !== "[object HTMLUnknownElement]"; }
      if (type === "inputType") { node = document.createElement("input"); node.type = name; return node.type === name; }
      if (type === "idl") { return name in document.createElement(on || "div"); }
      if (type === "api") {
        path = name.split("."); obj = window;
        for (i = 0; i < path.length; i += 1) { if (!(path[i] in obj)) { return false; } obj = obj[path[i]]; }
        return true;
      }
      // A media query that the browser does not know is not true, and its
      // opposite is not true. A newer browser keeps the text of a query
      // that it does not know, so the text does not show it.
      if (type === "mediaQuery") { return "matchMedia" in window && (window.matchMedia("(" + name + ")").matches || window.matchMedia("not all and (" + name + ")").matches); }
      // The video files of the tests are MP4 with H.264 video and AAC sound.
      if (type === "canPlay") {
        node = document.createElement("video");
        return typeof node.canPlayType === "function" && node.canPlayType('video/mp4; codecs="avc1.42E01E, mp4a.40.2"') !== "";
      }
      // A browser that does not know a selector does not accept it.
      if (type === "selector") { document.querySelector(name); return true; }
    } catch (error) {
      return false;
    }
    return null;
  }

  function checkName(check) {
    var parts = /^(\S+)\s+(\S+)(?:\s+on\s+(\S+))?$/.exec(check);
    if (!parts) { return check; }
    return {
      element: "the `<" + parts[2] + ">` element",
      inputType: "`<input type=\"" + parts[2] + "\">`",
      idl: "`" + parts[2] + "`" + (parts[3] ? " on `<" + parts[3] + ">`" : ""),
      api: "`" + parts[2] + "`",
      mediaQuery: "the `" + parts[2] + "` media query",
      selector: "the `" + parts[2] + "` selector",
      canPlay: "MP4 video (H.264 and AAC)"
    }[parts[1]] || check;
  }

  // What the test is about, with the names from the code in a code font.
  // In test.md the names are between backticks.
  function testedLine(test) {
    var line = el("p", "app-p app-tested");
    if (!test.tested) { return document.createTextNode(""); }
    line.appendChild(el("strong", "", "Tested: "));
    return rich(line, test.tested);
  }

  // What HbbTV says about the feature in the test, where it says something.
  function hbbtvLine(test) {
    var line = el("p", "app-small app-method"), none;
    if (!test.hbbtv) { return document.createTextNode(""); }
    none = withoutHbbtv();
    line.appendChild(el("strong", "", "What HbbTV says: "));
    return rich(line, test.hbbtvText + (none ? " This does not apply to " + none + ", which do not have HbbTV." : ""));
  }

  // How the test works, for a technical reader. From "method" in test.md,
  // or from the kind of test and its browser check.
  function methodLine(test) {
    var line = el("p", "app-small app-method"), words = test.method, i, parts;
    if (!words) {
      for (i = 0; i < (test.checks || []).length; i += 1) {
        parts = test.checks[i].split(" ");
        if (parts[0] === "mediaQuery") { words = "The page asks the browser with the media query `" + parts[1] + "`, and shows the answer."; }
        if (parts[0] === "api" && parts[1] === "WebSocket") { words = "The page asks the television with the HbbTV 2.0.4 accessibility messages, through a WebSocket, and shows the answers. The older HbbTV method has no setting for this."; }
      }
    }
    words = words || {
      listen: "The page has only the markup of the test. No script speaks or moves focus. The tester listens to the screen reader.",
      look: "The page has only the markup and the style of the test. The tester looks at the screen.",
      report: "The page listens for the event with JavaScript and shows what it gets.",
      setting: "The page shows what the browser or the television tells it about the setting."
    }[test.kind] || "";
    if (!words) { return document.createTextNode(""); }
    line.appendChild(el("strong", "", "How the test works: "));
    return rich(line, words);
  }

  function browserLine(test) {
    var line = el("p", "app-small app-browser"), i, found, anyNo = false;
    line.appendChild(el("strong", "", "Browser check: "));
    if (!test.checks || !test.checks.length) {
      line.appendChild(document.createTextNode("none. A page cannot ask the browser about this feature."));
      return line;
    }
    for (i = 0; i < test.checks.length; i += 1) {
      found = detect(test.checks[i]);
      if (found === false) { anyNo = true; }
      rich(line, checkName(test.checks[i]) + ": ");
      line.appendChild(add(el("span", "app-chip"), symbol(found ? "s" : "x"), document.createTextNode(found ? "Supported" : "Not supported"), el("span", "app-hidden", ". ")));
    }
    if (anyNo) { line.appendChild(document.createTextNode("The browser says that it does not support this. Do the test to make sure.")); }
    return line;
  }

  // The Given, When, Then of a test case, from its test.md, as a list with
  // the first word of each line in bold.
  function criteria(steps) {
    var list = el("ul", "app-plain app-criteria"), i, parts, item;
    for (i = 0; i < steps.length; i += 1) {
      parts = /^(Given|When|Then|And|But)\s+(.*)$/.exec(steps[i]);
      item = el("li");
      if (parts) {
        add(item, el("strong", "app-word", parts[1]), document.createTextNode(" " + parts[2]));
      } else {
        item.appendChild(document.createTextNode(steps[i]));
      }
      list.appendChild(item);
    }
    return list;
  }

  // Focus goes straight to the test case, so there is nothing to press
  // past. A test with nothing that takes focus starts on Back.
  // True for an item in a part of the page that the browser has made
  // inert. Where the browser does not know the inert attribute, the
  // attribute changes nothing, so the app does not act on it either: to
  // skip the item there would make an inert test pass when it did not.
  // The arrow script also leaves out an item that the browser does not
  // show (visibility: hidden). It takes room on the page, so the script
  // would send focus to it, and the browser would not put focus there.
  function isInert(node) {
    if (!("inert" in document.createElement("div"))) { return false; }
    while (node && node !== document) {
      if (node.inert) { return true; }
      node = node.parentNode;
    }
    return false;
  }

  function focusTest(holder, actions) {
    var wanted = top().focus, target = null, all, i;
    if (wanted) {
      all = actions.querySelectorAll("[data-key]");
      for (i = 0; i < all.length; i += 1) { if (all[i].getAttribute("data-key") === wanted) { target = all[i]; } }
    }
    // A test opens with focus on Back, and not on an item in a test case.
    // The tester moves focus into the test case, as each test case says.
    // So a screen reader does not speak an item while the page still
    // loads, and no focus event fires on an item before the tester moves.
    target = target || main.querySelector("[data-key='back']") || actions.querySelector("button");
    if (target) { target.focus(); }
  }

  // Under the test cases: the checks from the test's own page, where the
  // test has not been reworded yet, and the results so far.
  function describe(after, test, page, caseCount) {
    var list, items, i, j, text, line, devices = data.devices, tv;

    if (!test.cases.length) {
      // Not yet reworded: the checks as they are on the test's own page.
      items = page.querySelectorAll("#criteria-list li");
      list = el("ul", "app-plain");
      for (i = 0; i < items.length; i += 1) {
        if (!items[i].id) {
          text = items[i].textContent.replace(/^\s*Screen reader:\s*/, "").replace(/\s+/g, " ");
          list.appendChild(el("li", "", text.charAt(0).toUpperCase() + text.slice(1)));
        }
      }
      if (list.firstChild) {
        after.appendChild(el("h2", "app-h2", "What to check"));
        after.appendChild(list);
      }
    }

    // The same columns as a list of tests: one for each television.
    after.appendChild(el("h2", "app-h2", { listen: "Results with a screen reader", look: "Results on screen", setting: "Results with the television’s setting", report: "Results reported by the page" }[test.kind] || "Results"));
    after.appendChild(columns(caseCount > 1 ? "Test case" : ""));
    list = el("ul", "app-list");
    if (caseCount > 1) {
      // The result of the test: the weakest result of its test cases.
      line = el("li", "app-row app-row-static app-row-total");
      line.appendChild(add(el("span", "app-row-main"), add(el("span", "app-row-name", "Result of the test"), el("span", "app-row-line", "The weakest result of the test cases"), el("span", "app-hidden", "."))));
      for (j = 0; j < devices.length; j += 1) {
        text = el("span", "app-cell");
        text.appendChild(chip(testResult(test.slug, devices[j].id), devices[j].name, partRun(test.slug, devices[j].id), true));
        line.appendChild(text);
      }
      list.appendChild(line);
    }
    for (i = 1; i <= Math.max(caseCount, 1); i += 1) {
      line = el("li", "app-row app-row-static");
      line.appendChild(add(el("span", "app-row-main"),
        add(el("span", "app-row-name", caseCount > 1 ? "Test case " + i : "This test"),
          test.cases[i - 1] && test.cases[i - 1].control ? el("span", "app-row-line", "A check. It does not count in the result of the test.") : null,
          el("span", "app-hidden", "."))));
      for (j = 0; j < devices.length; j += 1) {
        tv = devices[j];
        text = el("span", "app-cell");
        text.appendChild(chip(caseResult(test.slug, tv.id, i), tv.name, null, true));
        line.appendChild(text);
      }
      list.appendChild(line);
    }
    after.appendChild(list);
    // The software that each result is for.
    for (j = 0; j < devices.length; j += 1) {
      text = softwareOf(test.slug, devices[j].id);
      if (text) { after.appendChild(el("p", "app-small", devices[j].name + ": " + text)); }
      // A short note on the result for this platform, where the results
      // file has one.
      text = (summaries[test.slug] || {})[devices[j].id];
      if (text) { after.appendChild(el("p", "app-p", devices[j].name + ": " + text)); }
    }
    waiting(after, test);
  }

  // The software and the date of the newest result of a test on a device.
  function softwareOf(slug, deviceId) {
    var list = records[slug] || [], newest = null, modes = [], found = [], text, i, parts;
    for (i = 0; i < list.length; i += 1) {
      if (list[i].device === deviceId && (!newest || list[i].date >= newest.date)) { newest = list[i]; }
    }
    if (!newest) { return ""; }
    parts = [];
    if (newest.software && newest.software !== "Not recorded") { parts.push(newest.software); }
    if (newest.browser) { parts.push(newest.browser); }
    // Results with more than one setting or mode of the screen reader, for
    // example the two modes of VoiceView: say the result with each.
    for (i = 0; i < list.length; i += 1) {
      if (list[i].device === deviceId && list[i].verbosity) {
        if (modes.indexOf(list[i].verbosity) === -1) { modes.push(list[i].verbosity); found.push([]); }
        if (list[i].result !== "o" && list[i].result !== "h") { found[modes.indexOf(list[i].verbosity)].push(list[i].result); }
      }
    }
    if (modes.length < 2 && newest.verbosity) { parts.push("verbosity " + newest.verbosity); }
    parts.push("tested " + formatDate(newest.date));
    text = parts.join(", ") + ".";
    if (modes.length > 1) {
      for (i = 0; i < modes.length; i += 1) { text += " " + modes[i] + ": " + WORDS[combine(found[i])] + "."; }
      text += " The result above is the weakest of these.";
    }
    return text;
  }

  // A test that depends on another is not worth running on a television
  // where the other is not supported. Say so, so that "Not tested" there
  // has a reason.
  function waiting(after, test) {
    var i, j, other, blocked;
    for (i = 0; i < (test.depends || []).length; i += 1) {
      other = testBySlug(test.depends[i]);
      blocked = [];
      for (j = 0; j < data.devices.length; j += 1) {
        if (other && testResult(other.slug, data.devices[j].id) === "x") { blocked.push(data.devices[j].name); }
      }
      if (other) {
        after.appendChild(rich(el("p", "app-small"), "Do the test “" + other.name + "” first." +
          (blocked.length ? " That test is not supported on " + blocked.join(", ") + ". Do not do this test on those televisions." : "")));
      }
    }
  }

  /* ---------- The code of a test ---------- */

  // Takes the shared indent off a piece of code and drops empty lines at
  // its start and end. Nothing else is changed.
  function tidy(markup) {
    var lines = markup.replace(/\t/g, "  ").split("\n"), kept = [], indent = null, i, found;
    for (i = 0; i < lines.length; i += 1) {
      if (/\S/.test(lines[i])) {
        found = /^ */.exec(lines[i])[0].length;
        if (indent === null || found < indent) { indent = found; }
        kept.push(lines[i]);
      } else if (kept.length) {
        kept.push("");
      }
    }
    while (kept.length && !kept[kept.length - 1]) { kept.pop(); }
    for (i = 0; i < kept.length; i += 1) { kept[i] = kept[i].slice(indent || 0); }
    return kept.join("\n");
  }

  // The text between the tags of each test case, cut from the file of the
  // test as it is written. The browser's own copy of the markup is not
  // used, because the browser writes some of it in a different way.
  function rawCases(text) {
    var open = /<div class="test-case">/g, tag = /<(\/?)div\b[^>]*>/g, found = [], start, depth, hit;
    while (open.exec(text)) {
      start = open.lastIndex;
      tag.lastIndex = start;
      depth = 1;
      while ((hit = tag.exec(text))) {
        depth += hit[1] ? -1 : 1;
        if (!depth) { found.push(tidy(text.slice(start, hit.index))); open.lastIndex = tag.lastIndex; break; }
      }
      if (depth) { break; }
    }
    return found;
  }

  // The JavaScript of a handler such as onclick, one statement on each
  // line. Text inside quotes or brackets is not split.
  function statements(source) {
    var out = "", quote = "", depth = 0, i, ch;
    for (i = 0; i < source.length; i += 1) {
      ch = source.charAt(i);
      if (quote) {
        out += ch;
        if (ch === "\\") { i += 1; out += source.charAt(i); } else if (ch === quote) { quote = ""; }
      } else if (ch === "'" || ch === "\"") {
        quote = ch; out += ch;
      } else if (ch === "(" || ch === "{" || ch === "[") {
        depth += 1; out += ch;
      } else if (ch === ")" || ch === "}" || ch === "]") {
        depth -= 1; out += ch;
      } else if (ch === ";" && !depth) {
        out += ";\n";
        while (/\s/.test(source.charAt(i + 1))) { i += 1; }
      } else {
        out += ch;
      }
    }
    return out.replace(/^\s+|\s+$/g, "").replace(/[ \t]+\n/g, "\n");
  }

  // All the code of a test: the markup of each test case and the CSS as
  // they are in the file, and the JavaScript that the test case runs.
  function readCode(text, page, test) {
    var found = { html: rawCases(text), css: [], js: [] }, styles, scripts, nodes, i, j, name, raw;
    styles = page.getElementsByTagName("style");
    for (i = 0; i < styles.length; i += 1) { found.css.push(tidy(styles[i].textContent)); }
    // Handlers written in the markup.
    nodes = page.querySelectorAll(".test-case *");
    for (i = 0; i < nodes.length; i += 1) {
      for (j = 0; j < nodes[i].attributes.length; j += 1) {
        name = nodes[i].attributes[j].name;
        if (/^on/.test(name)) {
          found.js.push("// " + name + " on the <" + nodes[i].tagName.toLowerCase() + "> element" +
            (nodes[i].tagName === "BUTTON" ? " “" + nodes[i].textContent.replace(/\s+/g, " ").replace(/^ | $/g, "") + "”" : "") +
            "\n" + statements(nodes[i].attributes[j].value));
        }
      }
    }
    // Scripts written in the page. The script that does the browser check
    // and the shared scripts are not part of the test case.
    scripts = page.getElementsByTagName("script");
    for (i = 0; i < scripts.length; i += 1) {
      raw = scripts[i].textContent;
      if (!scripts[i].src && /\S/.test(raw) && !/^\s*(SupportCheck\.[\s\S]*?;\s*)+$/.test(raw)) { found.js.push(tidy(raw)); }
    }
    return found;
  }

  /* Colours for code. Each piece of code is cut into tokens: a kind and
     its text. The kinds are tag, attr, str, key, prop, num, com, fn and
     "" for plain text. */

  var JS_WORDS = /^(var|function|return|if|else|for|while|do|new|this|typeof|true|false|null|undefined|const|let|in|of|break|continue|switch|case|default|try|catch|finally|throw|delete|instanceof|void)$/;

  function tokensJs(source, out) {
    var find = /(\/\/[^\n]*|\/\*[\s\S]*?\*\/)|('(?:\\.|[^'\\\n])*'|"(?:\\.|[^"\\\n])*")|(\d+(?:\.\d+)?)|([A-Za-z_$][\w$]*)|(\s+)|([\s\S])/g, hit, rest;
    while ((hit = find.exec(source))) {
      if (hit[1]) { out.push(["com", hit[1]]); }
      else if (hit[2]) { out.push(["str", hit[2]]); }
      else if (hit[3]) { out.push(["num", hit[3]]); }
      else if (hit[4]) {
        rest = source.slice(find.lastIndex);
        out.push([JS_WORDS.test(hit[4]) ? "key" : (/^\s*\(/.test(rest) ? "fn" : ""), hit[4]]);
      }
      else { out.push(["", hit[0]]); }
    }
    return out;
  }

  // "property: value" pairs, as in a style attribute or inside { }.
  function tokensCssPairs(source, out) {
    var find = /(\/\*[\s\S]*?\*\/)|([^:;{}\/]+)(:)|('(?:[^'\\]|\\.)*'|"(?:[^"\\]|\\.)*")|(-?\d*\.?\d+(?:%|[a-z]+)?)|(#[0-9a-fA-F]{3,8}\b)|([\s\S])/g, hit, inValue = false, lead;
    while ((hit = find.exec(source))) {
      if (hit[1]) { out.push(["com", hit[1]]); }
      else if (hit[3] && !inValue) {
        lead = /^\s*/.exec(hit[2])[0];
        if (lead) { out.push(["", lead]); }
        out.push(["prop", hit[2].slice(lead.length)], ["", ":"]);
        inValue = true;
      }
      else if (hit[3]) { find.lastIndex = hit.index + 1; out.push(["", source.charAt(hit.index)]); }
      else if (hit[4]) { out.push(["str", hit[4]]); }
      else if (hit[5] && inValue) { out.push(["num", hit[5]]); }
      else if (hit[6] && inValue) { out.push(["num", hit[6]]); }
      else {
        if (hit[0] === ";") { inValue = false; }
        out.push(["", hit[0]]);
      }
    }
    return out;
  }

  function tokensCss(source, out) {
    var find = /(\/\*[\s\S]*?\*\/)|([{}])|((?:[^{}\/]|\/(?!\*))+)/g, hit, next;
    while ((hit = find.exec(source))) {
      if (hit[1]) { out.push(["com", hit[1]]); }
      else if (hit[2]) { out.push(["", hit[2]]); }
      else {
        // Text before "{" is a selector or an @ rule. Other text is pairs.
        next = /^(?:\s|\/\*[\s\S]*?\*\/)*\{/.test(source.slice(find.lastIndex));
        if (next) { out.push([/^\s*@/.test(hit[3]) ? "key" : "tag", hit[3]]); } else { tokensCssPairs(hit[3], out); }
      }
    }
    return out;
  }

  function tokensHtml(source, out) {
    var at = 0, end, hit, name, tagName, value, quote;
    while (at < source.length) {
      if (source.substr(at, 4) === "<!--") {
        end = source.indexOf("-->", at);
        end = end < 0 ? source.length : end + 3;
        out.push(["com", source.slice(at, end)]);
        at = end;
      } else if ((hit = /^<\/?[A-Za-z][\w-]*/.exec(source.slice(at)))) {
        tagName = hit[0].replace(/^<\/?/, "");
        out.push(["", hit[0].slice(0, hit[0].length - tagName.length)], ["tag", tagName]);
        at += hit[0].length;
        // Inside the tag: attributes, to the closing ">".
        while (at < source.length) {
          if ((hit = /^\s+/.exec(source.slice(at)))) { out.push(["", hit[0]]); at += hit[0].length; }
          else if ((hit = /^\/?>/.exec(source.slice(at)))) { out.push(["", hit[0]]); at += hit[0].length; break; }
          else if ((hit = /^[^\s=>\/]+/.exec(source.slice(at)))) {
            name = hit[0];
            out.push(["attr", name]);
            at += name.length;
            if ((hit = /^\s*=\s*/.exec(source.slice(at)))) {
              out.push(["", hit[0]]);
              at += hit[0].length;
              quote = source.charAt(at);
              if (quote === "\"" || quote === "'") {
                end = source.indexOf(quote, at + 1);
                if (end < 0) { end = source.length - 1; }
                value = source.slice(at + 1, end);
                out.push(["str", quote]);
                if (/^on/i.test(name)) { tokensJs(value, out); }
                else if (name.toLowerCase() === "style") { tokensCssPairs(value, out); }
                else { out.push(["str", value]); }
                out.push(["str", quote]);
                at = end + 1;
              } else if ((hit = /^[^\s>]+/.exec(source.slice(at)))) {
                out.push(["str", hit[0]]);
                at += hit[0].length;
              }
            }
          } else { out.push(["", source.charAt(at)]); at += 1; }
        }
        // The text of a script or a style element is not markup.
        if (/^(script|style)$/i.test(tagName) && source.charAt(at - 2) !== "/") {
          end = source.toLowerCase().indexOf("</" + tagName.toLowerCase(), at);
          if (end > at) {
            if (tagName.toLowerCase() === "script") { tokensJs(source.slice(at, end), out); } else { tokensCss(source.slice(at, end), out); }
            at = end;
          }
        }
      } else {
        end = source.indexOf("<", at + 1);
        if (end < 0) { end = source.length; }
        out.push(["", source.slice(at, end)]);
        at = end;
      }
    }
    return out;
  }

  // A box of code that can take focus, with a number on each line. "marks"
  // holds, for each test case, the pieces of code that the test case is
  // about. A line that holds one starts with the number of the test case.
  function codeBox(language, source, marks) {
    var cut = { HTML: tokensHtml, CSS: tokensCss, JavaScript: tokensJs }[language];
    var tokens = cut(source, []), plainLines = source.split("\n");
    var box = el("div", "app-code"), pre = el("pre"), holder = el("code"), line, text, i, j, k, pieces, indent, owners, gutter, any = false;
    var lines = [[]];

    // The tokens, one list for each line.
    for (i = 0; i < tokens.length; i += 1) {
      pieces = tokens[i][1].split("\n");
      for (j = 0; j < pieces.length; j += 1) {
        if (j) { lines.push([]); }
        if (pieces[j]) { lines[lines.length - 1].push([tokens[i][0], pieces[j]]); }
      }
    }

    for (i = 0; i < lines.length; i += 1) {
      owners = [];
      for (j = 0; j < marks.length; j += 1) {
        for (k = 0; k < (marks[j] || []).length; k += 1) {
          if (plainLines[i].indexOf(marks[j][k]) > -1 && owners.indexOf(j + 1) === -1) { owners.push(j + 1); }
        }
      }
      line = el("span", owners.length ? "app-line is-marked" : "app-line");
      gutter = el("span", "app-line-number", String(i + 1));
      gutter.setAttribute("aria-hidden", "true");
      line.appendChild(gutter);
      gutter = el("span", "app-line-case");
      if (owners.length) {
        any = true;
        text = el("span", "app-line-mark", "\u25B6\u00A0");
        text.setAttribute("aria-hidden", "true");
        gutter.appendChild(text);
        gutter.appendChild(el("span", "app-hidden", "Test case "));
        gutter.appendChild(document.createTextNode(owners.join(" and ")));
        gutter.appendChild(el("span", "app-hidden", ": "));
      }
      line.appendChild(gutter);
      // The indent is set as space at the left, so a long line that goes
      // on to the next row of the screen starts further in.
      indent = /^ */.exec(plainLines[i])[0].length;
      text = el("span", "app-line-text");
      text.style.paddingLeft = (indent + 2) + "ch";
      text.style.textIndent = "-2ch";
      k = true;
      for (j = 0; j < lines[i].length; j += 1) {
        pieces = lines[i][j][1];
        // The spaces at the start of the line are the indent, set above.
        if (k) { pieces = pieces.replace(/^ +/, ""); }
        if (pieces) { k = false; }
        if (pieces) { text.appendChild(lines[i][j][0] ? el("span", "hl-" + lines[i][j][0], pieces) : document.createTextNode(pieces)); }
      }
      line.appendChild(text);
      holder.appendChild(line);
      holder.appendChild(document.createTextNode("\n"));
    }
    pre.appendChild(holder);
    box.appendChild(pre);
    box.tabIndex = 0;
    box.setAttribute("role", "group");
    box.setAttribute("aria-label", language + ", " + lines.length + (lines.length === 1 ? " line" : " lines"));
    box.setAttribute("data-key", "codebox");
    box.marked = any;
    return box;
  }

  function drawCode(slug) {
    var test = testBySlug(slug);
    add(main, pageTop(test.name, true), el("h1", "app-h1", "Code"));
    if (codeOf[slug]) { codeParts(test, codeOf[slug]); return; }
    // A test that is not run in the app: its page is read only for its code.
    get("../" + slug + "/index.html" + stamp, function (text) {
      if (top().view !== "code" || top().param !== slug) { return; }
      if (text === null) { main.appendChild(el("p", "app-p", "The app cannot load the code of this test.")); focusFirst(); return; }
      codeOf[slug] = readCode(text, new DOMParser().parseFromString(text, "text/html"), test);
      codeParts(test, codeOf[slug]);
      focusFirst();
    });
  }

  function codeParts(test, found) {
    var shown = [], marks = [], i, has = [], perCase = found.html.length > 1, anyMarks = false, note;
    for (i = 0; i < test.cases.length; i += 1) {
      marks.push(test.cases[i].marks || []);
      if (marks[i].length) { anyMarks = true; }
    }
    function part(label, language, source, which) {
      return {
        label: label,
        build: function (box) {
          var block = codeBox(language, source, which);
          if (block.marked) {
            box.appendChild(el("p", "app-small", "A number at the start of a line shows the test case that the line is for."));
          } else if (!perCase && test.cases.length > 1 && language === "HTML") {
            box.appendChild(el("p", "app-small", "The code is the same for each test case."));
          }
          box.appendChild(block);
        }
      };
    }
    // One part for each test case that has its own markup. Markup that
    // more than one test case uses is shown one time, with the lines for
    // each test case marked.
    for (i = 0; i < found.html.length; i += 1) {
      shown.push(part(perCase ? "Test case " + (i + 1) : "HTML", "HTML", found.html[i], perCase ? [] : marks));
    }
    if (found.html.length) { has.push("HTML"); }
    if (found.css.length) { shown.push(part("CSS", "CSS", found.css.join("\n\n"), marks)); has.push("CSS"); }
    if (found.js.length) { shown.push(part("JavaScript", "JavaScript", found.js.join("\n\n"), marks)); has.push("JavaScript"); }
    note = "This is the " + (has.length > 1 ? has.slice(0, -1).join(", ") + " and " + has[has.length - 1] : has[0] || "code") +
      " of the test, as it is in the file of the test.";
    if (found.js.length && found.html.length) { note += " The JavaScript part shows the script from the HTML again, with one statement on each line where the script is in an attribute."; }
    main.appendChild(el("p", "app-p", note + " To read more of a long piece of code, move focus to the code and press the Down arrow button."));
    parts(shown);
  }

  /* ---------- What was heard ---------- */

  function drawHeard(slug) {
    var test = testBySlug(slug), list = records[slug] || [], shown = [], i;
    add(main, pageTop(test.name, true), el("h1", "app-h1", "What was recorded"),
      el("p", "app-p", "This is the record of each test case: the words of the screen reader, and the things that the page showed."));
    for (i = 0; i < list.length; i += 1) { shown.push(heardPart(list[i], i, list)); }
    parts(shown);
  }

  // One part of a record, with a label that says what kind of thing it is.
  function said(text, label) {
    if (!text) { return null; }
    return add(el("div", "app-said"), el("p", "app-small", label), el("blockquote", "app-quote", text));
  }

  // The mode of the screen reader for a record, in a few words, where the
  // platform has records with more than one mode for the test. The words
  // that all the modes start with are left out, and so is a part in
  // brackets: "Default settings, Review Mode" gives "Review Mode".
  function modeOf(record, list) {
    var modes = [], i, same, text;
    if (!record.verbosity) { return ""; }
    for (i = 0; i < list.length; i += 1) {
      if (list[i].device === record.device && list[i].verbosity && modes.indexOf(list[i].verbosity) === -1) { modes.push(list[i].verbosity); }
    }
    if (modes.length < 2) { return ""; }
    same = modes[0];
    for (i = 1; i < modes.length; i += 1) {
      while (same && modes[i].indexOf(same) !== 0) { same = same.slice(0, -1); }
    }
    same = same.slice(0, same.lastIndexOf(", ") + 1 ? same.lastIndexOf(", ") + 2 : 0);
    text = record.verbosity.slice(same.length).replace(/\s*\([^)]*\)\s*$/, "");
    return text || record.verbosity;
  }

  function heardPart(record, index, list) {
    var tv = deviceById(record.device), mode = modeOf(record, list || []);
    return {
      label: (index + 1) + ". " + tv.name + ", case " + record.case + (mode ? ", " + mode : ""),
      build: function (box) {
        var facts = [formatDate(record.date), record.browser];
        if (record.verbosity) { facts.push("verbosity " + record.verbosity); }
        if (record.software && record.software !== "Not recorded") { facts.push(record.software); }
        add(box,
          el("h2", "app-h2", "Test case " + record.case + ", " + tv.name + " with " + tv.reader + (mode ? ", " + mode : "")),
          add(el("p", "app-small"), chip(record.result), document.createTextNode(facts.join(", ") + ".")),
          said(record.heard, "The screen reader said:"),
          said(record.sound, "The sound of the video:"),
          said(record.showed, "The page showed:"),
          said(record.seen, "Seen on the screen:"),
          record.note ? el("p", "app-p", "Note: " + record.note) : null,
          el("p", "app-small", record.source));
      }
    };
  }

  /* ---------- Device details ---------- */

  function deviceFacts(box) {
    var agent = navigator.userAgent, hbbtv = /HbbTV\/([\d.]+)/.exec(agent);
    var versions = { "1.2.1": "HbbTV 1.5", "1.3.1": "HbbTV 2.0", "1.4.1": "HbbTV 2.0.1", "1.5.1": "HbbTV 2.0.2", "1.6.1": "HbbTV 2.0.3", "1.7.1": "HbbTV 2.0.4" };
    var list = el("dl", "app-facts app-facts-two");
    var facts = [
      ["Recognised as", device ? deviceById(device).name : "This device is not a television in these tests"],
      ["Platform string", agent],
      ["Browser versions, from the browser", brandsText()],
      ["Screen", window.screen.width + " by " + window.screen.height + ", page " + window.innerWidth + " by " + window.innerHeight],
      ["HbbTV", hbbtv ? hbbtv[1] + (versions[hbbtv[1]] ? ", which is " + versions[hbbtv[1]] : "") : "No version in the platform string"],
      ["Last remote button pressed", lastKey],
      ["Build", buildLabel]
    ], i;
    add(box, el("h2", "app-h2", "This device"),
      el("p", "app-p", "Record these details with each result. The television, its software and the verbosity setting of the screen reader can change the result."));
    for (i = 0; i < facts.length; i += 1) {
      // Each name and its value in one block, so the two columns do not
      // divide them.
      list.appendChild(add(el("div"), el("dt", "", facts[i][0]), el("dd", "", facts[i][1])));
    }
    box.appendChild(list);
  }

  // A newer browser gives its name and version apart from the platform
  // string, which an app can set to something else.
  function brandsText() {
    var data = navigator.userAgentData, brands = data && data.brands, words = [], i;
    if (!brands || !brands.length) { return "The browser does not give them. Use the platform string."; }
    for (i = 0; i < brands.length; i += 1) {
      // Browsers add a made-up brand, such as "Not A Brand", on purpose.
      if (!/not.?a.?brand/i.test(brands[i].brand)) { words.push(brands[i].brand + " " + brands[i].version); }
    }
    return words.length ? words.join(", ") : "The browser does not give them. Use the platform string.";
  }

  /* ---------- Platforms tested ---------- */

  // The newest date in the results of one platform, and how many tests
  // have a result there.
  function lastTested(deviceId) {
    var newest = "", slug, list, i;
    for (slug in records) {
      if (Object.prototype.hasOwnProperty.call(records, slug)) {
        list = records[slug] || [];
        for (i = 0; i < list.length; i += 1) {
          if (list[i].device === deviceId && list[i].date > newest) { newest = list[i].date; }
        }
      }
    }
    return newest;
  }

  // One part for each platform, with all the details that a result
  // depends on. A detail that is not in config.json shows "Not recorded".
  function drawPlatforms() {
    var list = [], i;
    function partFor(tv) {
      return { label: tv.name, build: function (box) {
        var facts = el("dl", "app-facts app-facts-two"), counts = tally(data.tests, tv.id), date = lastTested(tv.id), rows, j, pair;
        var none = "Not recorded";
        rows = [["Type", tv.kind || none], ["Model", tv.model || none]];
        if (tv.connected) { rows.push(["Connected to", tv.connected]); }
        rows.push(["Operating system", tv.os || none], ["Browser", tv.browser || none]);
        if (tv.hbbtv) { rows.push(["HbbTV", tv.hbbtv]); }
        rows.push(
          ["Screen reader", tv.readerVersion || tv.reader + ". The version is not recorded."],
          ["Settings of the screen reader", tv.setup || none],
          ["Where the tests were run", tv.where || none],
          ["Tests with a result", counts.run + " of " + counts.all],
          ["Date of the newest result", date ? formatDate(date) : "No results"]);
        box.appendChild(el("h2", "app-hidden", tv.name));
        for (j = 0; j < rows.length; j += 1) {
          pair = el("div");
          add(pair, el("dt", "", rows[j][0]), el("dd", "", rows[j][1]));
          facts.appendChild(pair);
        }
        box.appendChild(facts);
      } };
    }
    add(main, pageTop("Results", true), el("h1", "app-h1", "Platforms tested"),
      el("p", "app-p", "A result is for the platform and the versions on this page. A new version of the software can change a result."));
    for (i = 0; i < data.devices.length; i += 1) { list.push(partFor(data.devices[i])); }
    parts(list);
  }

  /* ---------- The accessibility settings of a platform ---------- */

  // Can an app find out that a setting is on? The result symbol and the
  // words for each answer in app/settings/<id>.json.
  var ANSWERS = {
    hbbtv: ["s", "Yes, with the HbbTV 2.0.4 setting"],
    older: ["p", "Yes, with the older HbbTV setting only"],
    query: ["s", "Yes, with a media query"],
    no: ["x", "No"],
    none: ["o", "An app has no way to ask"],
    apart: ["o", "Not about apps"],
    untested: ["u", "Not tested"]
  };

  function answer(setting) {
    var found = ANSWERS[setting.answer] || ANSWERS.untested, node = el("span", "app-chip");
    add(node, symbol(found[0]), document.createTextNode(found[1]), el("span", "app-hidden", ". "));
    return node;
  }

  function drawSettings(id) {
    var tv = deviceById(id), all = (data.settings || {})[id], list = [], g;
    function groupPart(group, index) {
      return { label: group.name, build: function (box) {
        var rows = el("ul", "app-list"), head = el("div", "app-cols app-cols-go"), i, item, row, cell;
        head.setAttribute("aria-hidden", "true");
        add(head, el("span", "", group.settings.length + (group.settings.length === 1 ? " setting" : " settings")),
          el("span", "app-cell app-cell-answer", "Can an app find out that it is on?"));
        box.appendChild(head);
        for (i = 0; i < group.settings.length; i += 1) {
          item = el("li");
          row = button("app-row", null, "setting-" + index + "-" + i, (function (place) {
            return function () { go("setting", { device: id, group: index, place: place }); };
          }(i)));
          cell = el("span", "app-cell app-cell-answer");
          add(cell, el("span", "app-hidden", "Can an app find out that it is on? "), answer(group.settings[i]));
          add(row, add(el("span", "app-row-main"),
            add(el("span", "app-row-name", group.settings[i].name), el("span", "app-hidden", ".")),
            add(el("span", "app-row-line", group.settings[i].says || "The description on the television is not recorded."), el("span", "app-hidden", " "))),
            cell, arrow());
          item.appendChild(row);
          rows.appendChild(item);
        }
        box.appendChild(rows);
      } };
    }
    add(main, pageTop("Results, " + tv.name, true), el("h1", "app-h1", "Accessibility settings: " + tv.name));
    if (!all) {
      main.appendChild(el("p", "app-p", "The accessibility settings of this platform are not recorded."));
      return;
    }
    main.appendChild(el("p", "app-small", "From: " + all.from + " The line under each name is the description that the television shows."));
    for (g = 0; g < all.groups.length; g += 1) { list.push(groupPart(all.groups[g], g)); }
    parts(list);
  }

  function drawSetting(param) {
    var tv = deviceById(param.device), group = data.settings[param.device].groups[param.group], setting = group.settings[param.place];
    var tests = setting.tests || [], facts, row, i;
    add(main, pageTop("Accessibility settings: " + tv.name + ", " + group.name.toLowerCase(), true), el("h1", "app-h1", setting.name));
    main.appendChild(el("h2", "app-h2", "What the television says"));
    main.appendChild(setting.says ? el("blockquote", "app-quote", setting.says) : el("p", "app-p", "The description on the television is not recorded."));
    if (setting.parts) {
      facts = el("dl", "app-facts app-facts-two");
      for (i = 0; i < setting.parts.length; i += 1) {
        facts.appendChild(add(el("div"), el("dt", "", setting.parts[i].name), el("dd", "", setting.parts[i].says)));
      }
      main.appendChild(facts);
    }
    main.appendChild(el("h2", "app-h2", "Can an app find out that it is on?"));
    main.appendChild(add(el("p", "app-p"), answer(setting)));
    if (setting.observed) { main.appendChild(elRich("p", "app-p", setting.observed)); }
    if (setting.answer === "none") { main.appendChild(el("p", "app-p", "HbbTV 2.0.4 has no setting for this, and there is no media query for it.")); }
    if (setting.answer === "apart") { main.appendChild(el("p", "app-p", "This setting is for the television and its remote. It is not about apps.")); }
    main.appendChild(el("h2", "app-h2", tests.length === 1 ? "Test" : "Tests"));
    if (tests.length) {
      row = el("div", "app-actions");
      for (i = 0; i < tests.length; i += 1) { row.appendChild(relatedButton(testBySlug(tests[i]))); }
      main.appendChild(row);
    } else {
      main.appendChild(el("p", "app-p", setting.answer === "none" || setting.answer === "apart" ? "No test." : "No test yet."));
    }
  }

  /* ---------- About ---------- */

  function drawAbout() {
    function text(box, heading, paragraphs) {
      var i;
      box.appendChild(el("h2", "app-h2", heading));
      for (i = 0; i < paragraphs.length; i += 1) { box.appendChild(el("p", "app-p", paragraphs[i])); }
    }
    function listOf(tag, items) {
      var list = el(tag, tag === "ol" ? "app-steps" : "app-bullets"), i;
      for (i = 0; i < items.length; i += 1) { list.appendChild(el("li", "", items[i])); }
      return list;
    }
    add(main, pageTop(HOME_NAME, true), el("h1", "app-h1", "About these tests"));
    parts([
      { label: "Overview", build: function (box) {
        text(box, "What this is", [
          "BBC iPlayer on a television is a web app. Each platform has its own browser and its own accessibility features. These tests show what each platform supports: what its screen reader says, and which of the viewer's settings reach the app.",
          "Each test is for one feature. You can compare the results for different platforms. A platform is a television, or a streaming device that is connected to a television. A result is about the platform in the test. It is not about iPlayer.",
          "The method comes from the HTML5 accessibility tests by Steve Faulkner."
        ]);
      } },
      { label: "Where tests run", build: function (box) {
        text(box, "Where the tests run", [
          "The results in this app are from tests inside BBC iPlayer on each platform.",
          "On a television with HbbTV, an app starts from a broadcast signal that a broadcaster controls. A web server alone cannot start an HbbTV app. So the tests ran inside the app of a broadcaster, on televisions in a home.",
          "On Fire TV and Google TV the tests run in the web view of iPlayer, without HbbTV."
        ]);
      } },
      { label: "What is tested", build: function (box) {
        var features;
        text(box, "What is tested", ["The tests are for these features:"]);
        box.appendChild(features = listOf("ul", [
          "HTML semantics, for example headings, lists and landmarks",
          "WAI-ARIA roles, properties and states",
          "Focus and movement on a page",
          "The buttons on the remote",
          "Forms and controls",
          "Video, captions and sound that starts automatically",
          "The settings for reduced motion, contrast and dark mode",
          "The settings that an HbbTV television gives to an app"
        ]));
        features.className += " app-bullets-two";
        box.appendChild(el("p", "app-p", "Most tests are about a feature of HTML or WAI-ARIA that a television is expected to support. The tests in the category \"Custom techniques\" are about something that an app makes with its own script. A result there shows that the technique worked on the television. It does not show that the television obeys a standard."));
      } },
      { label: "Running a test", build: function (box) {
        box.appendChild(el("h2", "app-h2", "How to do a test"));
        box.appendChild(listOf("ol", [
          "Open this app on the television. The results in this app are from BBC iPlayer. If you use the browser of the television, record that.",
          "Turn on the screen reader. Record its settings.",
          "Select a test. Focus starts on Back. Move down into the test case.",
          "Read “How the test works” and the browser check below the name of the test.",
          "Do the steps in the test case. Listen to the screen reader, or look at the screen, as the test case says.",
          "Compare the result with the lines that start with “Then” and “And”.",
          "Record the result, with the words that you hear. Record the details from “This device” in About."
        ]));
      } },
      { label: "Two steps", build: function (box) {
        text(box, "The two steps", [
          "Each test has two steps.",
          "Step 1 is the browser check. The page uses JavaScript to ask the browser if it recognises the feature. The answer shows only what the browser says about itself. It does not show what the screen reader gets or says. A page cannot ask about most WAI-ARIA attributes.",
          "Step 2 is the test case. In most tests, you listen to the screen reader. In some tests, you look at the screen, change a setting on the television, or read a report on the page.",
          "If the answer in step 1 is “No”, do step 2 also. The browser did not show support in that check, and the test case can give a different result."
        ]);
      } },
      { label: "Screen readers", build: function (box) {
        text(box, "How screen readers move", [
          "A television can have two types of focus. Keyboard focus moves when you use the remote. It moves to items that take focus, which are usually controls such as buttons, links and fields.",
          "Some screen readers also have their own focus, which can move to other items, such as headings and pictures. TalkBack on Google TV did this in these tests. VoiceView on Fire TV has two modes: standard mode moves only to items that take focus, and Review Mode moves to other items also.",
          "Voice Guide on the Samsung said only the item that had keyboard focus. With a screen reader that works this way, a viewer does not hear a heading or a picture on its own, although the markup is correct. Audio Guidance on LG is not tested."
        ]);
      } },
      { label: "Settings", build: function (box) {
        var list = el("dl", "app-facts app-facts-two"), i;
        text(box, "Settings used", ["The words that a screen reader says can change with its settings, for example its verbosity setting. The results in this app used these settings. They are a record, not advice."]);
        for (i = 0; i < data.devices.length; i += 1) {
          list.appendChild(add(el("div"), el("dt", "", data.devices[i].name + " with " + data.devices[i].reader), el("dd", "", data.devices[i].setup || "The settings are not in the record.")));
        }
        box.appendChild(list);
      } },
      { label: "Results", build: function (box) {
        var list = el("ul", "app-plain"), order = ["s", "n", "p", "x", "o", "h", "u"], i, item;
        var meanings = {
          s: ". The expected result was heard or seen in full.",
          n: ". The necessary part was heard or seen, with something to note, such as a long pause or a missing line with “should”.",
          p: ". Only some of the necessary part was heard or seen, for example one of the two parts of a name.",
          x: ". The necessary part of the expected result was not heard or seen.",
          o: ". The television does not have the setting, so the test cannot be run there.",
          h: ". The test needs HbbTV, and the platform does not have it.",
          u: ". No result yet, or not done because a test it depends on is not supported."
        };
        box.appendChild(el("h2", "app-h2", "What the results mean"));
        for (i = 0; i < order.length; i += 1) {
          item = el("li");
          add(item, symbol(order[i]), el("strong", "", WORDS[order[i]]), document.createTextNode(meanings[order[i]]));
          list.appendChild(item);
        }
        box.appendChild(list);

      } },
      { label: "What a result means", build: function (box) {
        text(box, "What a result means", [
          "A result is for the television, the browser and the screen reader together. It is not approval or criticism of a manufacturer or a product.",
          "The expected result of each test comes from the specification for its feature, such as HTML, WAI-ARIA, CSS or HbbTV, and from the purpose of the test. “Not supported” means that the expected result was not seen or heard. It does not show which part of the platform gave the result. It does not say how a platform should work.",
          "A result shows that a platform supports one technique in the conditions of the test. It does not show that an app supplies a user need. The example app “What good looks like” shows how the techniques help with user needs."
        ]);
      } },
      { label: "Result of a test", build: function (box) {
        text(box, "The result of a test", [
          "Each test case has its own result. The result of a test is the weakest result of the test cases that have a result. From weakest to strongest: Not supported, Partly supported, Supported with a note, Supported.",
          "Some test cases are checks, for example that a link that is not current is not said as current. A check has its own result. It does not count in the result of the test.",
          "A line with “should” helps the viewer and is not necessary for the technique. If it is not said, the result is “Supported, with a note”.",
          "“Supported (1 of 2 run)” means that one of the two test cases has a result. Each result is for one platform with the software it had on the day. The page of the test shows that software."
        ]);
      } },
      { label: "This device", build: deviceFacts }
    ]);
  }

  /* ---------- Load latest version ---------- */

  // Fetches this page again and, if its build label is newer, writes the
  // new page into the document that is already open. The address does not
  // change and the page is not reloaded: both have caused trouble inside
  // BBC iPlayer on a Samsung television. Where the viewer was is kept.
  function loadLatest() {
    var pressed = this;
    setWords(pressed, "Wait a moment");
    get(window.location.pathname + "?t=" + new Date().getTime(), function (text) {
      var found = /id="build-label">([^<]*)</.exec(text || ""), id;
      if (!found) { setWords(pressed, "The update check failed. Try again."); return; }
      if (found[1] === buildLabel) { setWords(pressed, "This is the latest build: " + buildLabel); return; }
      // On a test, focus goes back to the test case after the new build is in.
      if (top().view === "test") { top().focus = null; } else { remember(); }
      id = window.setTimeout(function () {}, 0);
      while (id > 0) { window.clearTimeout(id); window.clearInterval(id); id -= 1; }
      window.SpatialNavigation.uninit();
      window.keptPlace = stack;
      document.open();
      document.write(text);
      document.close();
    });
  }

  // The words of a button: its last text node, or the span in a menu button.
  function setWords(node, text) {
    var holder = node.getElementsByTagName("span")[0] || node;
    holder.textContent = text;
  }

  /* ---------- The menu and the remote ---------- */

  function menuButtons() { return menu.getElementsByTagName("button"); }

  // The menu is open while focus is in it, or while a mouse pointer moves
  // over it.
  var menuFocus = false, menuPointer = false;
  function menuClass() {
    menu.className = (menuFocus ? "is-open" : "") + (menuPointer ? (menuFocus ? " " : "") + "is-pointer" : "");
  }

  /* A test case where the arrow script of the app is off. Inside it, the
     television moves focus with the arrow buttons by itself: that is what
     the test is about. Where there is nothing further that way inside the
     test case, the television would send focus to whatever it found
     nearest, and that was the menu or the last button on the page. So at
     that edge the app stops the television's move and takes focus out
     itself: Down goes to the first button under the test, Up to Back, and
     Left opens the menu. It does this when the button is released, so the
     keydown and the keyup of the press still go to the item in the test
     case. */
  var leaving = null, leavingTimer = null, leavingFrom = null;

  function arrowsOffCase(node) {
    while (node && node !== main) {
      if (node.getAttribute && node.getAttribute("data-arrows") === "off") { return node; }
      node = node.parentNode;
    }
    return null;
  }

  function somethingThatWay(wrap, from, code) {
    var all = wrap.querySelectorAll("button, a[href], input, select, textarea"), here = from.getBoundingClientRect(), i, r;
    for (i = 0; i < all.length; i += 1) {
      if (all[i] === from || all[i].disabled || isInert(all[i])) { continue; }
      r = all[i].getBoundingClientRect();
      if (!r.width && !r.height) { continue; }
      if (code === 40 && r.top >= here.bottom - 1) { return true; }
      if (code === 38 && r.bottom <= here.top + 1) { return true; }
      if (code === 39 && r.left >= here.right - 1 && r.bottom > here.top && r.top < here.bottom) { return true; }
      if (code === 37 && r.right <= here.left + 1 && r.bottom > here.top && r.top < here.bottom) { return true; }
    }
    return false;
  }

  function leaveCase() {
    var code = leaving, first, all, i;
    leaving = null;
    window.clearTimeout(leavingTimer);
    if (code === 40) {
      first = main.querySelector(".app-actions button");
      if (first) { first.focus(); }
    } else if (code === 38) {
      first = main.querySelector("[data-key='back']");
      if (first) { first.focus(); }
    } else if (code === 37) {
      // A test case to the left comes before the menu.
      all = main.querySelectorAll(".app-case");
      first = null;
      for (i = 1; i < all.length; i += 1) {
        if (leavingFrom && all[i].contains(leavingFrom)) { first = all[i - 1].querySelector("button, a[href], [tabindex='0']"); }
      }
      if (first) { first.focus(); } else { openMenu(); }
    }
  }

  function onKeyUp(event) {
    if (leaving !== null && keyNumber(event) === leaving) { leaveCase(); }
  }

  function openMenu() {
    var buttons = menuButtons(), i;
    for (i = 0; i < buttons.length; i += 1) {
      if (buttons[i].getAttribute("aria-current") === "page") { buttons[i].focus(); return; }
    }
    buttons[0].focus();
  }

  function leaveMenu() {
    if (lastInPage && main.contains(lastInPage)) { lastInPage.focus(); } else { focusFirst(); }
  }

  function isField(node) {
    var tag = node && node.tagName ? node.tagName.toLowerCase() : "";
    return tag === "input" || tag === "textarea" || tag === "select" || (node && node.isContentEditable);
  }

  // The number for a button. A device gives it in keyCode. A device that
  // has no keyCode gives a name in key, and the name is changed to the number.
  var KEY_NAMES = {
    "ArrowLeft": 37, "Left": 37, "ArrowUp": 38, "Up": 38,
    "ArrowRight": 39, "Right": 39, "ArrowDown": 40, "Down": 40,
    "Enter": 13, " ": 32, "Spacebar": 32,
    "Backspace": 8, "Escape": 27, "Esc": 27,
    "GoBack": 461, "BrowserBack": 461, "XF86Back": 10009
  };

  function keyNumber(event) {
    if (event.keyCode) { return event.keyCode; }
    return KEY_NAMES[event.key] || 0;
  }

  function onKey(event) {
    var code = keyNumber(event), active = document.activeElement, buttons, i, at = -1, open, box;
    lastKey = String(code);

    // In the menu: Up and Down stay inside it and stop at the ends, Right
    // and Back return to the page, and Left does nothing.
    if (menu.contains(active)) {
      if (code >= 37 && code <= 40 || BACK_KEYS[code]) {
        event.preventDefault();
        event.stopPropagation();
        buttons = menuButtons();
        for (i = 0; i < buttons.length; i += 1) { if (buttons[i] === active) { at = i; } }
        if (code === 38 && at > 0) { buttons[at - 1].focus(); }
        if (code === 40 && at < buttons.length - 1) { buttons[at + 1].focus(); }
        if (code === 39 || BACK_KEYS[code]) { leaveMenu(); }
      }
      return;
    }

    // While a test case has a dialog open, the browser stops the page behind
    // it. The arrow buttons move between the dialog's own controls and stop
    // at the ends, so focus cannot be sent to an item that cannot take it.
    open = main.querySelector("dialog[open]");
    if (open && code >= 37 && code <= 40) {
      event.preventDefault();
      event.stopPropagation();
      buttons = open.querySelectorAll("button, a[href], input, select, textarea");
      for (i = 0; i < buttons.length; i += 1) { if (buttons[i] === active) { at = i; } }
      if (at < 0 && buttons.length) { buttons[0].focus(); }
      if ((code === 37 || code === 38) && at > 0) { buttons[at - 1].focus(); }
      if ((code === 39 || code === 40) && at > -1 && at < buttons.length - 1) { buttons[at + 1].focus(); }
      return;
    }

    // A box of code that is longer than the screen: Down and Up move the
    // page until the end of the box is in view. Then they move focus on.
    if (active && active.className === "app-code" && (code === 38 || code === 40)) {
      box = active.getBoundingClientRect();
      if (code === 40 && box.bottom > window.innerHeight - 8) {
        event.preventDefault(); event.stopPropagation();
        window.scrollBy(0, Math.round(window.innerHeight / 2));
        return;
      }
      if (code === 38 && box.top < 0) {
        event.preventDefault(); event.stopPropagation();
        window.scrollBy(0, -Math.round(window.innerHeight / 2));
        return;
      }
    }

    // At the edge of a test case where the arrow script is off. The event
    // still goes on to the item, so the test sees it.
    if (code >= 37 && code <= 40 && arrowsOffCase(active) && !somethingThatWay(arrowsOffCase(active), active, code)) {
      event.preventDefault();
      if (code !== 39 && leaving === null) {
        leaving = code;
        leavingFrom = arrowsOffCase(active);
        // A television that sends no keyup for the button.
        leavingTimer = window.setTimeout(leaveCase, 500);
      }
      return;
    }

    // Back on the remote goes back a page. On Home it is left alone, so the
    // television can deal with it. Backspace is left alone in a field.
    if (BACK_KEYS[code] && !(code === 8 && isField(active))) {
      // A dialog that a test case opened closes first. Escape does that
      // without help; the Back button on a remote does not.
      open = main.querySelector("dialog[open]");
      if (open) {
        if (code !== 27) {
          event.preventDefault();
          event.stopPropagation();
          open.close();
        }
        return;
      }
      if (stack.length > 1) {
        event.preventDefault();
        event.stopPropagation();
        back();
      }
    }
  }

  function start() {
    var buttons = menuButtons(), i;

    for (i = 0; i < buttons.length; i += 1) {
      if (buttons[i].getAttribute("data-view")) {
        buttons[i].addEventListener("click", function () { goTop(this.getAttribute("data-view")); });
      }
    }
    document.getElementById("app-latest").addEventListener("click", loadLatest);

    // The menu shows icons until focus is inside it.
    menu.addEventListener("focusin", function () { menuFocus = true; menuClass(); });
    menu.addEventListener("focusout", function () { menuFocus = false; menuClass(); });
    menu.addEventListener("mousemove", function () { if (!menuPointer) { menuPointer = true; menuClass(); } });
    menu.addEventListener("mouseleave", function () { menuPointer = false; menuClass(); });
    // A remote button ends the pointer's hold on the menu.
    document.addEventListener("keydown", function () { if (menuPointer) { menuPointer = false; menuClass(); } }, true);
    document.addEventListener("keyup", onKeyUp, true);
    main.addEventListener("focusin", function (event) { lastInPage = event.target; });

    // Arrow keys in the page use the same script as the tests' own pages,
    // so moving around a test case is the same in both places. Left with
    // nothing further left opens the menu.
    window.SpatialNavigation.clear();
    window.SpatialNavigation.add({ selector: "#app-main button, #app-main a[href], #app-main [tabindex=\"0\"], #app-main input, #app-main select, #app-main textarea, #app-main video[controls], #app-main .app-code", navigableFilter: function (node) { return !isInert(node) && window.getComputedStyle(node).visibility !== "hidden"; } });
    // Some tests are about what the television does with the arrow buttons
    // when a page has no script for them. While focus is in the test case
    // of such a test, the arrow script of the app is off.
    document.addEventListener("focusin", function (event) {
      var node = event.target, off = false;
      while (node && node !== main) {
        if (node.getAttribute && node.getAttribute("data-arrows") === "off") { off = true; }
        node = node.parentNode;
      }
      if (off) { window.SpatialNavigation.pause(); } else { window.SpatialNavigation.resume(); }
    });
    main.addEventListener("sn:navigatefailed", function (event) {
      if (event.detail && event.detail.direction === "left") { openMenu(); }
    });
    // Before the arrow key script, which listens on the window.
    document.addEventListener("keydown", onKey, true);

    if (window.keptPlace && window.keptPlace.length) {
      stack = window.keptPlace;
      window.keptPlace = null;
    } else {
      stack = [{ view: "home", param: null, focus: null }];
    }
    draw();
  }

  // Read the list of tests, then the results of each test that has some.
  get("tests.json" + stamp, function (text) {
    var waiting = 0, i;
    if (!text) { main.appendChild(el("p", "app-p", "The app cannot load the tests.")); return; }
    data = JSON.parse(text);
    function one(slug) {
      waiting += 1;
      get("../" + slug + "/results.json" + stamp, function (body) {
        if (body) { body = JSON.parse(body); records[slug] = body.records; summaries[slug] = body.summary || {}; }
        waiting -= 1;
        if (!waiting) { start(); }
      });
    }
    for (i = 0; i < data.tests.length; i += 1) { if (data.tests[i].results) { one(data.tests[i].slug); } }
    if (!waiting) { start(); }
  });
}());
