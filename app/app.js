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
  var stack = [];         // where the viewer has been: {view, param, focus}
  var lastInPage = null;  // the item focus was on before it went to the menu
  var lastKey = "none yet";
  var device = recognise(navigator.userAgent);

  var BACK_KEYS = { 10009: 1, 461: 1, 27: 1, 8: 1 };
  var WORDS = { s: "Supported", n: "Supported, with a note", p: "Partly supported", x: "Not supported", u: "Not tested" };
  var COLOURS = { s: "#6fd08c", n: "#6fd08c", p: "#ffc857", x: "#ff8a80", u: "#8a8a96" };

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
    var good = 0, noted = 0, bad = 0, part = 0, i;
    if (!results.length) { return "u"; }
    for (i = 0; i < results.length; i += 1) {
      if (results[i] === "s") { good += 1; }
      if (results[i] === "n") { good += 1; noted += 1; }
      if (results[i] === "x") { bad += 1; }
      if (results[i] === "p") { part += 1; }
    }
    if (part || (good && bad)) { return "p"; }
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
    if (result === "u" || result === "p") {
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
    node.appendChild(document.createTextNode((short && result === "n" ? "Supported, note" : WORDS[result]) + (after || "")));
    // A full stop for the screen reader, so results in a row do not run on.
    node.appendChild(el("span", "app-hidden", ". "));
    return node;
  }

  // Counts for a list of tests on one device.
  function tally(tests, deviceId) {
    var counts = { s: 0, p: 0, x: 0, u: 0, run: 0, all: tests.length }, i, result;
    for (i = 0; i < tests.length; i += 1) {
      result = testResult(tests[i].slug, deviceId);
      if (result === "n") { result = "s"; }
      counts[result] += 1;
      if (result !== "u") { counts.run += 1; }
    }
    return counts;
  }

  function bar(counts) {
    var node = el("span", "app-bar"), order = ["s", "p", "x"], i, part;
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
    owner = { home: "home", needs: "needs", need: "needs", cats: "cats", cat: "cats", results: "results", device: "device", about: "about" }[view];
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
    var views = { home: drawHome, needs: drawNeeds, cats: drawCats, need: drawList, cat: drawList, results: drawResults, test: drawTest, heard: drawHeard, device: drawDevice, about: drawAbout };
    while (main.firstChild) { main.removeChild(main.firstChild); }
    window.scrollTo(0, 0);
    if (state.view !== "test" && state.view !== "heard") { setCurrent(state.view); }
    views[state.view](state.param);
    if (state.view !== "test") { focusFirst(); }
  }

  // The top of every page: Back, where the page has one, and the name of
  // the page above this one. It is the same height on every page.
  function pageTop(above, withBack) {
    var node = el("div", "app-top");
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
  function columns(first) {
    var node = el("div", "app-cols"), j, cell;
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
    var kinds = [["s", "app-s", "Supported"], ["p", "app-p-res", "Partly supported"], ["x", "app-x", "Not supported"], ["u", "", "Not tested"]];
    var i, item, carry;

    add(main,
      pageTop("BBC television accessibility", false),
      el("h1", "app-h1", "Television tests"),
      el("p", "app-p", "Small tests of what this television and its screen reader support, grouped by what viewers with sight loss need."),
      el("h2", "app-h2", device ? "This television: " + tv.name + " with " + tv.reader : "Results for " + tv.name + " with " + tv.reader));
    if (!device) {
      main.appendChild(el("p", "app-small", "This device is not one of the three televisions tested, so the Samsung’s results are shown."));
    }
    for (i = 0; i < kinds.length; i += 1) {
      item = el("li", "app-count " + kinds[i][1]);
      add(item, el("span", "app-count-number", String(counts[kinds[i][0]])), symbol(kinds[i][0]), document.createTextNode(kinds[i][2]));
      list.appendChild(item);
    }
    main.appendChild(list);

    if (next) {
      carry = button("app-btn", "Carry on: " + testBySlug(next.slug).name, "carry", function () {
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
      button("app-btn", "All results", "results", function () { go("results"); }),
      button("app-btn", "About these tests", "about", function () { go("about"); }));
    main.appendChild(actions);
  }

  /* ---------- Lists of needs and techniques ---------- */

  function drawNeeds() {
    var list = el("ul", "app-tiles"), i;
    add(main, pageTop("Television tests", true), el("h1", "app-h1", "User needs"),
      el("p", "app-p", "Choose a need to see the tests it depends on."));
    for (i = 0; i < data.needs.length; i += 1) { list.appendChild(tile("need", data.needs[i].id, data.needs[i].title)); }
    main.appendChild(list);
    markFirst(list);
  }

  function drawCats() {
    var list = el("ul", "app-tiles"), i;
    add(main, pageTop("Television tests", true), el("h1", "app-h1", "Techniques"),
      el("p", "app-p", "The same tests, grouped by the kind of technique."));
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
    add(node, add(el("span", "app-tile-name", title), el("span", "app-hidden", ".")), el("span", "app-tile-line", line));
    item.appendChild(node);
    return item;
  }

  function drawList(id) {
    var kind = top().view;
    var tests = testsIn(kind, id);
    var title = kind === "need" ? needById(id).title : id;
    var list = el("ul", "app-list"), i, j, item, row, cell;

    add(main, pageTop(kind === "need" ? "User needs" : "Techniques", true), el("h1", "app-h1", title));
    if (!tests.length) {
      main.appendChild(el("p", "app-p", "No tests depend on this need yet. In the example app it is met by design: the search is read back, and codes are repeated."));
      return;
    }
    main.appendChild(columns(tests.length + (tests.length === 1 ? " test" : " tests")));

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
    var legend = el("p", "app-small"), list = el("ul", "app-list app-even");
    var order = ["s", "p", "x", "u"], i, j, item, row, cell, tests, counts;

    add(main, pageTop("Television tests", true), el("h1", "app-h1", "Results"));
    legend.setAttribute("aria-hidden", "true");
    for (i = 0; i < order.length; i += 1) { legend.appendChild(chip(order[i])); }
    main.appendChild(legend);

    main.appendChild(columns("User need"));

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

    var where = (param.kind === "need" ? needById(param.id).title : param.id) + ", test " + (place + 1) + " of " + list.length;
    var heading = el("h1", "app-h1", test.name);
    var holder = el("div", "app-cases");
    var after = el("div");
    var actions = el("div", "app-actions");

    add(main, pageTop(where, false), heading, holder, after, actions);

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
    actions.appendChild(button("app-btn", "Load latest version", "latest", loadLatest));
    actions.appendChild(button("app-btn", "Back to list", "back", function () {
      // Back lands on this test's row in the list.
      stack[stack.length - 2].focus = "test-" + param.slug;
      back();
    }));

    if (test.own) {
      after.appendChild(el("p", "app-p", "This test runs a script of its own and is not in the app yet. Open it at its own address: tvtests/" + test.slug + "/"));
      focusTest(holder, actions);
      return;
    }

    get("../" + test.slug + "/index.html" + stamp, function (text) {
      var page, cases, styles, i, wrap, label, count = 0;
      // The viewer may have moved on while the test was loading.
      if (top().view !== "test" || top().param.slug !== param.slug) { return; }
      if (!text) {
        after.appendChild(el("p", "app-p", "This test could not be loaded."));
        focusTest(holder, actions);
        return;
      }
      page = new DOMParser().parseFromString(text, "text/html");
      // Styles the test's own page sets for its test case.
      styles = page.getElementsByTagName("style");
      for (i = 0; i < styles.length; i += 1) { holder.appendChild(document.importNode(styles[i], true)); }
      cases = page.querySelectorAll(".test-case");
      for (i = 0; i < cases.length; i += 1) {
        wrap = el("div", "app-case");
        label = cases[i].previousElementSibling;
        if (cases.length > 1) {
          wrap.appendChild(el("p", "app-small", label && /^Test case/.test(label.textContent) ? label.textContent : "Test case " + (i + 1)));
        }
        wrap.appendChild(document.importNode(cases[i], true));
        // What should be heard sits straight under the test case it is about.
        if (test.hear && test.hear[i]) { wrap.appendChild(el("p", "app-p app-hear", test.hear[i])); }
        holder.appendChild(wrap);
        count += 1;
      }
      describe(after, test, page, count);
      focusTest(holder, actions);
    });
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
    var list, items, i, j, text, line, devices = data.devices, tv, note;

    if (!test.hear) {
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
    after.appendChild(el("h2", "app-h2", "Results"));
    after.appendChild(columns(caseCount > 1 ? "Test case" : ""));
    list = el("ul", "app-list");
    for (i = 1; i <= Math.max(caseCount, 1); i += 1) {
      line = el("li", "app-row");
      line.appendChild(add(el("span", "app-row-main"),
        add(el("span", "app-row-name", caseCount > 1 ? "Test case " + i : "This test"), el("span", "app-hidden", "."))));
      for (j = 0; j < devices.length; j += 1) {
        tv = devices[j];
        note = latestDate(test.slug, tv.id, i);
        text = el("span", "app-cell");
        text.appendChild(chip(caseResult(test.slug, tv.id, i), tv.name, null, true));
        if (note) { text.appendChild(el("span", "app-cell-line", note)); }
        line.appendChild(text);
      }
      list.appendChild(line);
    }
    after.appendChild(list);
  }

  function latestDate(slug, deviceId, caseNumber) {
    var list = records[slug] || [], i, date = "";
    for (i = 0; i < list.length; i += 1) {
      if (list[i].device === deviceId && list[i].case === caseNumber && list[i].date > date) { date = list[i].date; }
    }
    return date ? formatDate(date) : "";
  }

  /* ---------- What was heard ---------- */

  function drawHeard(slug) {
    var test = testBySlug(slug), list = records[slug] || [], shown = [], i;
    add(main, pageTop(test.name, true), el("h1", "app-h1", "What was heard"),
      el("p", "app-p", "The words are a recording of the television, turned into text. Spelling and full stops come from that, not from the screen reader."));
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
      ["Recognised as", device ? deviceById(device).name : "Not one of the three televisions tested"],
      ["Platform string", agent],
      ["Screen", window.screen.width + " by " + window.screen.height + ", page " + window.innerWidth + " by " + window.innerHeight],
      ["HbbTV", hbbtv ? hbbtv[1] + (versions[hbbtv[1]] ? ", which is " + versions[hbbtv[1]] : "") : "Not named in the platform string"],
      ["Last button pressed on the remote", lastKey],
      ["Build", buildLabel]
    ], i;
    add(main, pageTop("Television tests", true), el("h1", "app-h1", "Device details"),
      el("p", "app-p", "Note these down with every result. A result depends on the television, its software, the screen reader and its verbosity setting."));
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
      { label: "What this is", build: function (box) {
        text(box, "What this is", [
          "These tests record how televisions support the web technologies that television apps are built from. Apps such as BBC iPlayer are HTML pages shown inside an app, often as an HbbTV application, and read aloud by the television\u2019s own screen reader.",
          "Each test isolates one feature, so a result describes one thing and can be compared between televisions. A result describes what the television supports. It does not describe iPlayer.",
          "A test tells you whether a television supports one technique. It does not tell you whether a user need has been met. The example app, \u201cWhat good looks like\u201d, shows the user needs met on realistic pages, and these tests show which techniques it can rely on."
        ]);
      } },
      { label: "What is tested", build: function (box) {
        text(box, "What is tested", ["The features that television apps commonly use:"]);
        box.appendChild(listOf("ul", [
          "HTML semantics, such as headings, lists and landmarks",
          "WAI-ARIA roles, properties and states",
          "Focus and moving around a page",
          "The buttons on the remote",
          "Forms and controls",
          "Video, captions and sound that starts by itself",
          "Settings such as reduced motion, contrast and dark mode",
          "What an HbbTV television shares with an app, such as its subtitles and audio description settings"
        ]));
      } },
      { label: "How a test is run", build: function (box) {
        box.appendChild(el("h2", "app-h2", "How a test is run"));
        box.appendChild(listOf("ol", [
          "Open this app on the television. Results so far were recorded inside BBC iPlayer. The television\u2019s own web browser can behave differently, so note which was used.",
          "Turn on the television\u2019s screen reader and note its verbosity setting.",
          "Choose a test. Focus starts in the test case.",
          "Move to the item the test names, and listen.",
          "Compare what is said with \u201cWhat you should hear\u201d.",
          "Record what was said, word for word, with the facts on the Device details page."
        ]));
      } },
      { label: "How screen readers move", build: function (box) {
        text(box, "How screen readers move", [
          "The largest difference between televisions is how the screen reader moves through a page.",
          "Some follow the order of the page, so they can reach everything, including headings, lists and landmarks. Google TV with TalkBack and Fire TV with VoiceView work this way.",
          "Others move between the items that can take focus, using the arrows on the remote. Anything that cannot take focus is never reached. Samsung with Voice Guide and LG with Audio Guidance work this way.",
          "So a feature that relies on content that cannot take focus, such as a heading, may not be heard on those televisions however correctly it is written."
        ]);
      } },
      { label: "What the results mean", build: function (box) {
        var list = el("ul", "app-plain"), order = ["s", "n", "p", "x", "u"], i, item;
        var meanings = {
          s: ": all of it was heard on landing on the item, with no extra presses.",
          n: ": heard, with something that harms the experience, such as a long pause.",
          p: ": heard only in some conditions, such as at one verbosity setting.",
          x: ": not heard, or something wrong was heard.",
          u: ": no record yet."
        };
        box.appendChild(el("h2", "app-h2", "What the results mean"));
        for (i = 0; i < order.length; i += 1) {
          item = el("li");
          add(item, symbol(order[i]), el("strong", "", WORDS[order[i]]), document.createTextNode(meanings[order[i]]));
          list.appendChild(item);
        }
        box.appendChild(list);
        box.appendChild(el("p", "app-p", "A test judges the television, not the page. Results are observations of how a television behaves. They are not endorsements or criticisms of any manufacturer or product."));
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
    setWords(pressed, "Checking");
    get(window.location.pathname + "?t=" + new Date().getTime(), function (text) {
      var found = /id="build-label">([^<]*)</.exec(text || ""), id;
      if (!found) { setWords(pressed, "Could not check. Load latest version"); return; }
      if (found[1] === buildLabel) { setWords(pressed, "This is the latest: " + buildLabel); return; }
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
        if (top().view === "test") { stack[stack.length - 2].focus = "test-" + top().param.slug; }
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
    if (!text) { main.appendChild(el("p", "app-p", "The list of tests could not be loaded.")); return; }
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
