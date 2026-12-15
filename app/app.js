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
  var sources = {};       // slug -> the markup of each test case, as text
  var stack = [];         // where the viewer has been: {view, param, focus}
  var lastInPage = null;  // the item focus was on before it went to the menu
  var lastKey = "None yet";
  var device = recognise(navigator.userAgent);

  var BACK_KEYS = { 10009: 1, 461: 1, 27: 1, 8: 1 };
  var WORDS = { s: "Supported", n: "Supported, with a note", p: "Partly supported", x: "Not supported", f: "No keyboard focus", u: "Not tested" };
  var COLOURS = { s: "#6fd08c", n: "#6fd08c", p: "#ffc857", x: "#ff8a80", f: "#9db8ff", u: "#8a8a96" };

  /* ---------- Small helpers ---------- */

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) { node.className = className; }
    if (text !== undefined && text !== null) { node.appendChild(document.createTextNode(text)); }
    return node;
  }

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
        var x = a.name.toLowerCase(), y = b.name.toLowerCase();
        return x < y ? -1 : (x > y ? 1 : 0);
      });
      return first;
    }
    for (i = 0; i < data.tests.length; i += 1) {
      test = data.tests[i];
      if (kind === "cat") {
        if (test.cat === id) { first.push(test); }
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
  // with no record is "u", not tested. Where records disagree it is "p".
  function caseResult(slug, deviceId, caseNumber) {
    var list = records[slug] || [], found = [], i;
    for (i = 0; i < list.length; i += 1) {
      if (list[i].device === deviceId && list[i].case === caseNumber) { found.push(list[i].result); }
    }
    return combine(found);
  }

  // The result of a whole test on one device: every case that has been run.
  function testResult(slug, deviceId) {
    var list = records[slug] || [], found = [], i;
    for (i = 0; i < list.length; i += 1) {
      if (list[i].device === deviceId) { found.push(list[i].result); }
    }
    return combine(found);
  }

  // All supported gives supported, with a note if any had one. None
  // supported gives not supported. Anything else is partly supported.
  function combine(results) {
    var good = 0, noted = 0, bad = 0, part = 0, none = 0, i;
    if (!results.length) { return "u"; }
    for (i = 0; i < results.length; i += 1) {
      if (results[i] === "s") { good += 1; }
      if (results[i] === "n") { good += 1; noted += 1; }
      if (results[i] === "x") { bad += 1; }
      if (results[i] === "p") { part += 1; }
      if (results[i] === "f") { none += 1; }
    }
    // "No keyboard focus" stands when it is the only result. With others,
    // the test is partly supported.
    if (none && !good && !bad && !part) { return "f"; }
    if (part || none || (good && bad)) { return "p"; }
    if (bad) { return "x"; }
    return noted ? "n" : "s";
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
    if (result === "u" || result === "p" || result === "f") {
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
    if (result === "f") { mark.setAttribute("d", "M7 12h10"); mark.setAttribute("fill", "none"); mark.setAttribute("stroke", colour); mark.setAttribute("stroke-width", "2.4"); }
    if (result !== "u") {
      if (result !== "p" && result !== "f") {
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
    node.appendChild(document.createTextNode((short && result === "n" ? "Supported, note" : WORDS[result]) + (after || "")));
    // A full stop for the screen reader, so results in a row do not run on.
    node.appendChild(el("span", "app-hidden", ". "));
    return node;
  }

  // Counts for a list of tests on one device.
  function tally(tests, deviceId) {
    var counts = { s: 0, p: 0, x: 0, f: 0, u: 0, run: 0, all: tests.length }, i, result;
    for (i = 0; i < tests.length; i += 1) {
      result = testResult(tests[i].slug, deviceId);
      if (result === "n") { result = "s"; }
      counts[result] += 1;
      if (result !== "u") { counts.run += 1; }
    }
    return counts;
  }

  function bar(counts) {
    var node = el("span", "app-bar"), order = ["s", "p", "x", "f"], i, part;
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
    if (top().view === "test") { stack[stack.length - 2].focus = "test-" + top().param.slug; }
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
    owner = { home: "home", needs: "needs", need: "needs", cats: "cats", cat: "cats", all: "all", results: "results", device: "device", about: "about" }[view];
    for (i = 0; i < buttons.length; i += 1) {
      if (owner && buttons[i].getAttribute("data-view") === owner) {
        buttons[i].setAttribute("aria-current", "page");
      } else {
        buttons[i].removeAttribute("aria-current");
      }
    }
  }

  function draw() {
    var state = top();
    var views = { home: drawHome, needs: drawNeeds, cats: drawCats, need: drawList, cat: drawList, all: drawList, code: drawCode, results: drawResults, test: drawTest, heard: drawHeard, device: drawDevice, about: drawAbout };
    while (main.firstChild) { main.removeChild(main.firstChild); }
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
    node.appendChild(el("p", "app-kicker", above));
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
    var node = el("div", opens ? "app-cols app-cols-go" : "app-cols"), j, cell;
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

  function nextUntested() {
    var i, j, list;
    for (i = 0; i < data.needs.length; i += 1) {
      list = testsIn("need", data.needs[i].id);
      for (j = 0; j < list.length; j += 1) {
        if (!list[j].own && list[j].need === data.needs[i].id && testResult(list[j].slug, shownDevice()) === "u") {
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
    var kinds = [["s", "app-s", "Supported"], ["p", "app-p-res", "Partly supported"], ["x", "app-x", "Not supported"], ["f", "app-f", "No keyboard focus"], ["u", "", "Not tested"]];
    var i, j, item, carry;

    add(main,
      pageTop("BBC television accessibility", false),
      el("h1", "app-h1", "Television tests"),
      el("p", "app-p", "Check what this television and its screen reader support. Tests are grouped by what viewers with sight loss need."));
    if (device) {
      // On a television the app recognises: that television's results.
      main.appendChild(el("h2", "app-h2", tv.name + " with " + tv.reader));
      for (i = 0; i < kinds.length; i += 1) {
        item = el("li", "app-count " + kinds[i][1]);
        add(item, el("span", "app-count-number", String(counts[kinds[i][0]])), symbol(kinds[i][0]), document.createTextNode(kinds[i][2]));
        list.appendChild(item);
      }
      main.appendChild(list);
    } else {
      // On a computer, or a television the app does not recognise: a row
      // for every television.
      main.appendChild(el("h2", "app-h2", "Results on each television"));
      list = el("ul", "app-list");
      for (j = 0; j < data.devices.length; j += 1) {
        counts = tally(data.tests, data.devices[j].id);
        item = el("li", "app-row app-row-static");
        item.appendChild(add(el("span", "app-row-main"),
          add(el("span", "app-row-name", data.devices[j].name), el("span", "app-hidden", ".")),
          add(el("span", "app-row-line", data.devices[j].reader), el("span", "app-hidden", "."))));
        for (i = 0; i < kinds.length; i += 1) {
          item.appendChild(add(el("span", "app-cell app-cell-count"), symbol(kinds[i][0]),
            document.createTextNode(counts[kinds[i][0]] + " " + kinds[i][2].toLowerCase()), el("span", "app-hidden", ". ")));
        }
        list.appendChild(item);
      }
      main.appendChild(list);
    }

    if (next) {
      carry = button("app-btn", "Next test to run: " + testBySlug(next.slug).name, "carry", function () {
        remember();
        stack.push({ view: next.kind, param: next.id, focus: "test-" + next.slug });
        stack.push({ view: "test", param: { kind: next.kind, id: next.id, slug: next.slug }, focus: null });
        draw();
      });
      carry.setAttribute("data-first", "");
      actions.appendChild(carry);
    }
    add(actions,
      button("app-btn", "Tests by user need", "needs", function () { go("needs"); }),
      button("app-btn", "All tests", "all", function () { go("all"); }),
      button("app-btn", "All results", "results", function () { go("results"); }),
      button("app-btn", "About these tests", "about", function () { go("about"); }));
    main.appendChild(actions);
  }

  /* ---------- Lists of needs and techniques ---------- */

  function drawNeeds() {
    var list = el("ul", "app-tiles"), i;
    add(main, pageTop("Television tests", true), el("h1", "app-h1", "User needs"),
      el("p", "app-p", "Choose a need to see the tests for it."));
    for (i = 0; i < data.needs.length; i += 1) { list.appendChild(tile("need", data.needs[i].id, data.needs[i].title)); }
    main.appendChild(list);
    markFirst(list);
  }

  function drawCats() {
    var list = el("ul", "app-tiles"), i;
    add(main, pageTop("Television tests", true), el("h1", "app-h1", "Techniques"),
      el("p", "app-p", "Choose a technique to see its tests."));
    for (i = 0; i < data.cats.length; i += 1) { list.appendChild(tile("cat", data.cats[i], data.cats[i])); }
    main.appendChild(list);
    markFirst(list);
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
    var title = kind === "need" ? needById(id).title : (kind === "all" ? "All tests" : id);
    var list = el("ul", "app-list"), i, j, item, row, cell;

    add(main, pageTop(kind === "need" ? "User needs" : (kind === "all" ? "Television tests" : "Techniques"), true), el("h1", "app-h1", title));
    if (!tests.length) {
      main.appendChild(el("p", "app-p", "There are no tests for this need yet. The example app reads back searches and repeats codes."));
      return;
    }
    main.appendChild(columns(tests.length + (tests.length === 1 ? " test" : " tests"), true));

    for (i = 0; i < tests.length; i += 1) {
      item = el("li");
      row = button("app-row", null, "test-" + tests[i].slug, opener(kind, id, tests[i].slug));
      add(row, add(el("span", "app-row-main"),
        add(el("span", "app-row-name", tests[i].name), el("span", "app-hidden", ".")),
        add(el("span", "app-row-line", tests[i].line), el("span", "app-hidden", "."))));
      for (j = 0; j < data.devices.length; j += 1) {
        cell = el("span", "app-cell");
        cell.appendChild(chip(testResult(tests[i].slug, data.devices[j].id), data.devices[j].name, null, true));
        row.appendChild(cell);
      }
      row.appendChild(arrow());
      item.appendChild(row);
      list.appendChild(item);
    }
    main.appendChild(list);
    markFirst(list);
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
    var legend = el("p", "app-small"), list = el("ul", "app-list");
    var order = ["s", "p", "x", "f", "u"], i, j, item, row, cell, tests, counts;

    add(main, pageTop("Television tests", true), el("h1", "app-h1", "Results"));
    legend.setAttribute("aria-hidden", "true");
    for (i = 0; i < order.length; i += 1) { legend.appendChild(chip(order[i])); }
    main.appendChild(legend);

    main.appendChild(columns("User need", true));

    for (i = 0; i < data.needs.length; i += 1) {
      tests = testsIn("need", data.needs[i].id);
      item = el("li");
      row = button("app-row", null, "need-" + data.needs[i].id, needOpener(data.needs[i].id));
      row.appendChild(add(el("span", "app-row-main"), add(el("span", "app-row-name", data.needs[i].title), el("span", "app-hidden", "."))));
      for (j = 0; j < data.devices.length; j += 1) {
        cell = el("span", "app-cell");
        if (tests.length) {
          counts = tally(tests, data.devices[j].id);
          add(cell, el("span", "app-hidden app-device", data.devices[j].name + ": "), bar(counts),
            document.createTextNode(counts.run + " of " + counts.all + " run"),
            el("span", "app-hidden", summary(counts)));
        } else if (j === 0) {
          cell.appendChild(document.createTextNode("No tests"));
        }
        row.appendChild(cell);
      }
      row.appendChild(arrow());
      item.appendChild(row);
      list.appendChild(item);
    }
    main.appendChild(list);
    markFirst(list);
  }

  // What the coloured bar shows, in words for a screen reader.
  function summary(counts) {
    var parts = [];
    if (counts.s) { parts.push(counts.s + " supported"); }
    if (counts.p) { parts.push(counts.p + " partly supported"); }
    if (counts.x) { parts.push(counts.x + " not supported"); }
    if (counts.f) { parts.push(counts.f + " with no keyboard focus"); }
    return parts.length ? ", " + parts.join(", ") + ". " : ". ";
  }

  function needOpener(id) {
    return function () { go("need", id); };
  }

  /* ---------- One test ---------- */

  // Reads a test from its own page and shows its test cases here. The test
  // case elements are copied as they are, and nothing in them is changed.
  function drawTest(param) {
    var test = testBySlug(param.slug);
    var list = testsIn(param.kind, param.id);
    var place = 0, i;
    for (i = 0; i < list.length; i += 1) { if (list[i].slug === param.slug) { place = i; } }

    var where = (param.kind === "need" ? needById(param.id).title : (param.kind === "all" ? "All tests" : param.id)) + ", test " + (place + 1) + " of " + list.length;
    var heading = el("h1", "app-h1", test.name);
    var holder = el("div", "app-cases");
    var after = el("div");
    var actions = el("div", "app-actions");

    add(main, pageTop(where, true), heading, browserLine(test), holder, after, actions);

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
      actions.appendChild(button("app-btn", "What was heard", "heard", function () { go("heard", param.slug); }));
    }
    if (!test.own) {
      actions.appendChild(button("app-btn", "Show code", "code", function () { go("code", param.slug); }));
    }
    actions.appendChild(button("app-btn", "Load latest version", "latest", loadLatest));

    if (test.own) {
      after.appendChild(el("p", "app-p", "Open this test separately at tvtests/" + test.slug + "/."));
      focusTest(holder, actions);
      return;
    }

    get("../" + test.slug + "/index.html" + stamp, function (text) {
      var page, cases, styles, i, wrap, label, count = 0;
      // The viewer may have moved on while the test was loading.
      if (top().view !== "test" || top().param.slug !== param.slug) { return; }
      if (!text) {
        after.appendChild(el("p", "app-p", "Could not load this test."));
        focusTest(holder, actions);
        return;
      }
      page = new DOMParser().parseFromString(text, "text/html");
      // Styles the test's own page sets for its test case.
      styles = page.getElementsByTagName("style");
      for (i = 0; i < styles.length; i += 1) { holder.appendChild(document.importNode(styles[i], true)); }
      cases = page.querySelectorAll(".test-case");
      sources[test.slug] = [];
      for (i = 0; i < cases.length; i += 1) {
        sources[test.slug].push(tidy(cases[i].innerHTML));
        wrap = el("div", "app-case");
        label = cases[i].previousElementSibling;
        if (cases.length > 1) {
          wrap.appendChild(el("p", "app-small", label && /^Test case/.test(label.textContent) ? label.textContent : "Test case " + (i + 1)));
        }
        wrap.appendChild(document.importNode(cases[i], true));
        // Its Given, When, Then sits straight under the test case.
        if (test.cases[i]) { wrap.appendChild(criteria(test.cases[i].steps)); }
        holder.appendChild(wrap);
        count += 1;
      }
      if (test.cases.length) {
        after.appendChild(el("p", "app-small app-outcome", "The order and the exact words depend on the screen reader. The result is about what the viewer is told."));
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
      if (type === "event") {
        if (on === "window") { return ("on" + name) in window; }
        if (on === "document") { return ("on" + name) in document; }
        return ("on" + name) in document.createElement(on || "div");
      }
      if (type === "api") {
        path = name.split("."); obj = window;
        for (i = 0; i < path.length; i += 1) { if (!(path[i] in obj)) { return false; } obj = obj[path[i]]; }
        return true;
      }
      if (type === "mediaQuery") { return "matchMedia" in window && window.matchMedia("(" + name + ")").media !== "not all"; }
      if (type === "selector") { return "CSS" in window && typeof window.CSS.supports === "function" && window.CSS.supports("selector(" + name + ")"); }
    } catch (error) {
      return false;
    }
    return null;
  }

  function checkName(check) {
    var parts = /^(\S+)\s+(\S+)(?:\s+on\s+(\S+))?$/.exec(check);
    if (!parts) { return check; }
    return {
      element: "the <" + parts[2] + "> element",
      inputType: "input type “" + parts[2] + "”",
      idl: parts[2] + (parts[3] ? " on <" + parts[3] + ">" : ""),
      event: "the " + parts[2] + " event",
      api: parts[2],
      mediaQuery: "the " + parts[2] + " media query",
      selector: "the " + parts[2] + " selector"
    }[parts[1]] || check;
  }

  function browserLine(test) {
    var line = el("p", "app-small app-browser"), i, found, anyNo = false;
    line.appendChild(el("strong", "", "Browser check: "));
    if (!test.checks || !test.checks.length) {
      line.appendChild(document.createTextNode("none for this test. A page cannot ask the browser whether it supports this."));
      return line;
    }
    for (i = 0; i < test.checks.length; i += 1) {
      found = detect(test.checks[i]);
      if (found === false) { anyNo = true; }
      line.appendChild(document.createTextNode("recognises " + checkName(test.checks[i]) + ": "));
      line.appendChild(add(el("span", "app-chip"), symbol(found ? "s" : "x"), document.createTextNode(found ? "Yes" : "No"), el("span", "app-hidden", ". ")));
    }
    if (anyNo) { line.appendChild(document.createTextNode("The browser does not recognise this, so the rest of the test tells you little.")); }
    return line;
  }

  // The Given, When, Then of a test case, from its test.md, as a list with
  // the first word of each line in bold.
  function criteria(steps) {
    var list = el("ul", "app-plain app-hear"), i, parts, item;
    for (i = 0; i < steps.length; i += 1) {
      parts = /^(Given|When|Then|And|But)\s+(.*)$/.exec(steps[i]);
      item = el("li");
      if (parts) {
        add(item, el("strong", "", parts[1]), document.createTextNode(" " + parts[2]));
      } else {
        item.appendChild(document.createTextNode(steps[i]));
      }
      list.appendChild(item);
    }
    return list;
  }

  // Focus goes straight to the test case, so there is nothing to press
  // past. A test with nothing that takes focus starts on the buttons.
  function focusTest(holder, actions) {
    var wanted = top().focus, target = null, all, i;
    if (wanted) {
      all = actions.querySelectorAll("[data-key]");
      for (i = 0; i < all.length; i += 1) { if (all[i].getAttribute("data-key") === wanted) { target = all[i]; } }
    }
    target = target || holder.querySelector(".test-case button, .test-case a[href], .test-case input, .test-case select, .test-case textarea, .test-case video[controls]") ||
      actions.querySelector("[data-key='next']") || actions.querySelector("button");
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
    for (i = 1; i <= Math.max(caseCount, 1); i += 1) {
      line = el("li", "app-row app-row-static");
      line.appendChild(add(el("span", "app-row-main"),
        add(el("span", "app-row-name", caseCount > 1 ? "Test case " + i : "This test"), el("span", "app-hidden", "."))));
      for (j = 0; j < devices.length; j += 1) {
        tv = devices[j];
        text = el("span", "app-cell");
        text.appendChild(chip(caseResult(test.slug, tv.id, i), tv.name, null, true));
        line.appendChild(text);
      }
      list.appendChild(line);
    }
    after.appendChild(list);
    waiting(after, test);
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
        after.appendChild(el("p", "app-small", "This test depends on “" + other.name + "”." +
          (blocked.length ? " That is not supported on " + blocked.join(", ") + ", so this test is not run there." : "")));
      }
    }
  }

  /* ---------- The code of a test ---------- */

  // The markup of a test case as it is written on the test's own page,
  // with the shared indent taken off.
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

  function drawCode(slug) {
    var test = testBySlug(slug), list = sources[slug] || [], shown = [], i;
    function part(source, index) {
      return {
        label: "Test case " + (index + 1),
        build: function (box) { box.appendChild(el("pre", "app-code", source)); }
      };
    }
    add(main, pageTop(test.name, true), el("h1", "app-h1", "Code"),
      el("p", "app-p", "The markup inside the test case, as it is written on the test’s own page."));
    for (i = 0; i < list.length; i += 1) { shown.push(part(list[i], i)); }
    parts(shown);
  }

  /* ---------- What was heard ---------- */

  function drawHeard(slug) {
    var test = testBySlug(slug), list = records[slug] || [], shown = [], i;
    add(main, pageTop(test.name, true), el("h1", "app-h1", "What was heard"),
      el("p", "app-p", "This is a transcript of what the television said. Spelling and punctuation come from the transcription."));
    for (i = 0; i < list.length; i += 1) { shown.push(heardPart(list[i], i)); }
    parts(shown);
  }

  function heardPart(record, index) {
    var tv = deviceById(record.device);
    return {
      label: (index + 1) + ". " + tv.name + ", case " + record.case,
      build: function (box) {
        var facts = [formatDate(record.date), record.browser];
        if (record.verbosity) { facts.push("verbosity " + record.verbosity); }
        if (record.software && record.software !== "Not recorded") { facts.push(record.software); }
        add(box,
          el("h2", "app-h2", "Test case " + record.case + ", " + tv.name + " with " + tv.reader),
          add(el("p", "app-small"), chip(record.result), document.createTextNode(facts.join(", ") + ".")),
          el("blockquote", "app-quote", record.heard),
          record.note ? el("p", "app-p", "Note: " + record.note) : null,
          el("p", "app-small", record.source));
      }
    };
  }

  /* ---------- Device details ---------- */

  function drawDevice() {
    var agent = navigator.userAgent, hbbtv = /HbbTV\/([\d.]+)/.exec(agent);
    var versions = { "1.2.1": "HbbTV 1.5", "1.3.1": "HbbTV 2.0", "1.4.1": "HbbTV 2.0.1", "1.5.1": "HbbTV 2.0.2", "1.6.1": "HbbTV 2.0.3", "1.7.1": "HbbTV 2.0.4" };
    var list = el("dl", "app-facts");
    var facts = [
      ["Recognised as", device ? deviceById(device).name : "Not one of the televisions tested"],
      ["Platform string", agent],
      ["Screen", window.screen.width + " by " + window.screen.height + ", page " + window.innerWidth + " by " + window.innerHeight],
      ["HbbTV", hbbtv ? hbbtv[1] + (versions[hbbtv[1]] ? ", which is " + versions[hbbtv[1]] : "") : "No version in the platform string"],
      ["Last remote button pressed", lastKey],
      ["Build", buildLabel]
    ], i;
    add(main, pageTop("Television tests", true), el("h1", "app-h1", "Device details"),
      el("p", "app-p", "Record these details with each result. The television, its software and the screen reader’s verbosity setting can affect what you hear."));
    for (i = 0; i < facts.length; i += 1) {
      add(list, el("dt", "", facts[i][0]), el("dd", "", facts[i][1]));
    }
    main.appendChild(list);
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
    add(main, pageTop("Television tests", true), el("h1", "app-h1", "About these tests"));
    parts([
      { label: "Overview", build: function (box) {
        text(box, "What this is", [
          "These tests check the web features that television apps use. Apps such as BBC iPlayer use HTML pages, often delivered through HbbTV. The television’s screen reader reads those pages aloud.",
          "Each test checks one feature. Use the results to compare what different televisions support.",
          "A result shows whether a television supports one technique. To see how those techniques can help meet user needs, try the example app “What good looks like”."
        ]);
      } },
      { label: "What is tested", build: function (box) {
        text(box, "What is tested", ["The tests cover common features of television apps."]);
        box.appendChild(listOf("ul", [
          "HTML semantics, such as headings, lists and landmarks",
          "WAI-ARIA roles, properties and states",
          "Focus and moving around a page",
          "The buttons on the remote",
          "Forms and controls",
          "Video, captions and sound that plays automatically",
          "Reduced motion, contrast and dark mode",
          "Settings a television shares with an HbbTV app, such as subtitles and audio description"
        ]));
      } },
      { label: "Running a test", build: function (box) {
        box.appendChild(el("h2", "app-h2", "How a test is run"));
        box.appendChild(listOf("ol", [
          "Open the app on the television. The current results were recorded in BBC iPlayer. The television’s browser can behave differently. Record where you ran the test.",
          "Turn on the screen reader. Record its verbosity setting.",
          "Choose a test. Focus starts in the test case.",
          "Move to the item named in the test. Listen to what the screen reader says.",
          "Compare what you hear with “What you should hear”.",
          "Record exactly what you hear. Include the information from Device details."
        ]));
      } },
      { label: "Two steps", build: function (box) {
        text(box, "The two steps", [
          "Step 1 is the browser check. The page uses JavaScript to ask the browser whether it recognises the feature, such as an HTML element or an event. The answer is under the test’s name. It does not show what reaches the screen reader, and most WAI-ARIA attributes cannot be checked this way.",
          "Step 2 is the test itself. For most tests you listen to the screen reader. For some you look at the screen, change a setting on the television, or read what the page reports. Each test case says what should happen, as Given, When, Then.",
          "If the browser does not recognise a feature, step 2 tells you little. If it does and the screen reader stays silent, the gap is more likely to be in the screen reader."
        ]);
      } },
      { label: "Screen readers", build: function (box) {
        text(box, "How screen readers move", [
          "A television has two kinds of focus. Keyboard focus is where the remote is. Only controls such as buttons, links and fields can get it. Some screen readers also have a focus of their own, which can move to anything on the page.",
          "TalkBack on Google TV and VoiceView on Fire TV can move through all of the page, in page order. They can get to headings, lists and pictures.",
          "Voice Guide on Samsung and Audio Guidance on LG read the item that has keyboard focus. They do not get to anything else.",
          "So a heading or a picture can go unheard on those televisions when the page marks it up correctly. The result for that is “No keyboard focus”. It is not a fault in the screen reader. The information needs to be on something that gets keyboard focus."
        ]);
      } },
      { label: "Settings", build: function (box) {
        var list = el("dl", "app-facts"), i;
        text(box, "Settings used", ["What a screen reader says depends on its settings, most of all its verbosity. These are the settings used for the results here."]);
        for (i = 0; i < data.devices.length; i += 1) {
          add(list, el("dt", "", data.devices[i].name + " with " + data.devices[i].reader), el("dd", "", data.devices[i].setup || "Not recorded yet."));
        }
        box.appendChild(list);
      } },
      { label: "Results", build: function (box) {
        var list = el("ul", "app-plain"), order = ["s", "n", "p", "x", "f", "u"], i, item;
        var meanings = {
          s: ". The viewer is told everything expected on reaching the item.",
          n: ". As above, with a problem such as a long pause.",
          p: ". Told only some of it, or only at some settings. For example, the name is said but not that it is a button.",
          x: ". The screen reader gets to the item and the viewer is not told what is expected.",
          f: ". The item cannot get keyboard focus, and this screen reader reads only what has it.",
          u: ". No result yet. A test is not run where a test it depends on is not supported."
        };
        box.appendChild(el("h2", "app-h2", "What the results mean"));
        for (i = 0; i < order.length; i += 1) {
          item = el("li");
          add(item, symbol(order[i]), el("strong", "", WORDS[order[i]]), document.createTextNode(meanings[order[i]]));
          list.appendChild(item);
        }
        box.appendChild(list);
        box.appendChild(el("p", "app-p", "A result is about the television as a whole: its browser and its screen reader together."));
      } }
    ]);
  }

  /* ---------- Load latest version ---------- */

  // Fetches this page again and, if its build label is newer, writes the
  // new page into the document that is already open. The address does not
  // change and the page is not reloaded: both have caused trouble inside
  // BBC iPlayer on a Samsung television. Where the viewer was is kept.
  function loadLatest() {
    var pressed = this;
    setWords(pressed, "Checking for updates");
    get(window.location.pathname + "?t=" + new Date().getTime(), function (text) {
      var found = /id="build-label">([^<]*)</.exec(text || ""), id;
      if (!found) { setWords(pressed, "Update check failed. Try again."); return; }
      if (found[1] === buildLabel) { setWords(pressed, "You have the latest build, " + buildLabel); return; }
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

  function onKey(event) {
    var code = event.keyCode, active = document.activeElement, buttons, i, at = -1;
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

    // Back on the remote goes back a page. On Home it is left alone, so the
    // television can deal with it. Backspace is left alone in a field.
    if (BACK_KEYS[code] && !(code === 8 && isField(active))) {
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
    menu.addEventListener("focusin", function () { menu.className = "is-open"; });
    menu.addEventListener("focusout", function () { menu.className = ""; });
    main.addEventListener("focusin", function (event) { lastInPage = event.target; });

    // Arrow keys in the page use the same script as the tests' own pages,
    // so moving around a test case is the same in both places. Left with
    // nothing further left opens the menu.
    window.SpatialNavigation.clear();
    window.SpatialNavigation.add({ selector: "#app-main button, #app-main a, #app-main input, #app-main select, #app-main textarea" });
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
    if (!text) { main.appendChild(el("p", "app-p", "Could not load the tests.")); return; }
    data = JSON.parse(text);
    function one(slug) {
      waiting += 1;
      get("../" + slug + "/results.json" + stamp, function (body) {
        if (body) { records[slug] = JSON.parse(body).records; }
        waiting -= 1;
        if (!waiting) { start(); }
      });
    }
    for (i = 0; i < data.tests.length; i += 1) { if (data.tests[i].results) { one(data.tests[i].slug); } }
    if (!waiting) { start(); }
  });
}());
