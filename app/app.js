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
  var records = {};       // slug -> the records that decide the results shown
  var allRecords = {};    // slug -> every record, with other software and other inputs
  var notes = {};         // slug -> the results file, for its notes on each set-up
  // What HbbTV says about the feature in a test. A test has one of these
  // in "hbbtv" in its test.md, or none.
  var HBBTV = [
    { id: "every", title: "Mandatory for every TV with HbbTV 2.0.4" },
    { id: "feature", title: "Required by HbbTV 2.0.4 where the TV provides the feature" },
    { id: "recommended", title: "Recommended by HbbTV 2.0.4" },
    { id: "none", title: "Not specified by HbbTV" }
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
  var briefs = {};        // slug -> { platform id: a few words shown under the result in a list }
  var summaries = {};     // slug -> { platform id: a short note on the result }
  var codeOf = {};        // slug -> the code of the test, as it is in its file
  var stack = [];         // where the viewer has been: {view, param, focus}
  var lastInPage = null;  // the item focus was on before it went to the menu
  var lastKey = "No input detected yet";
  var device = recognise(navigator.userAgent);

  var BACK_KEYS = { 10009: 1, 461: 1, 27: 1, 8: 1 };
  var WORDS = { s: "Supported", n: "Supported, with a note", p: "Partly supported", x: "Not supported", u: "Not tested", o: "No setting on the TV", h: "No HbbTV on this platform", a: "Not available" };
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

  /* ---------- Set-ups and inputs ---------- */

  // A set-up is a device with one version of its software. This puts the
  // set-ups of each platform in the order they were first tested.
  function sortSetups() {
    var i;
    function byDate(a, b) { return a.firstTested < b.firstTested ? -1 : (a.firstTested > b.firstTested ? 1 : 0); }
    for (i = 0; i < data.devices.length; i += 1) { data.devices[i].setups.sort(byDate); }
  }

  // Where a set-up is: its platform, and its place in the list.
  function findSetup(id) {
    var i, j;
    for (i = 0; i < data.devices.length; i += 1) {
      for (j = 0; j < data.devices[i].setups.length; j += 1) {
        if (data.devices[i].setups[j].id === id) { return { tv: data.devices[i], setup: data.devices[i].setups[j], place: j }; }
      }
    }
    return null;
  }

  // Adds the details of its set-up and its input to each record.
  function readRecords(slug, body) {
    var list = body.records, i, j, k, found, ids, names;
    allRecords[slug] = list;
    notes[slug] = body;
    for (i = 0; i < list.length; i += 1) {
      found = findSetup(list[i].setup);
      list[i].device = found.tv.id;
      list[i].place = found.place;
      list[i].software = found.setup.record.software;
      list[i].browser = found.setup.record.browser;
      list[i].readerName = found.setup.record.reader || found.tv.reader;
      ids = [].concat(list[i].input);
      names = [];
      for (j = 0; j < ids.length; j += 1) {
        for (k = 0; k < found.tv.inputs.length; k += 1) {
          if (found.tv.inputs[k].id === ids[j]) {
            names.push(found.tv.inputs[k].name);
            list[i].inputType = found.tv.inputs[k].type;
            found.tv.inputs[k].used = true;
          }
        }
      }
      list[i].inputName = names.join(", ");
      // A result on a summary page comes from a remote, on a set-up that
      // is not kept apart with "summary": false.
      list[i].counts = list[i].inputType === "remote" && found.setup.summary !== false;
      if (list[i].counts && !(found.tv.current >= found.place)) { found.tv.current = found.place; }
    }
  }

  // The records of a test that can count, on one set-up of a platform.
  function recordsOn(slug, deviceId, place) {
    return (allRecords[slug] || []).filter(function (record) { return record.counts && record.device === deviceId && record.place === place; });
  }

  // True when every test case that counts has been run on a set-up.
  function completeOn(slug, deviceId, place) {
    var list = recordsOn(slug, deviceId, place);
    return countingCases(testBySlug(slug)).every(function (number) {
      return list.some(function (record) { return record.case === number && record.result !== "u"; });
    });
  }

  // Chooses the records that decide the result of a test on a platform:
  // those on the newest set-up where every test case has been run. If
  // there is none, those on the newest set-up with a record. Two versions
  // of the software, or two types of input, are never combined.
  function chooseRecords(slug) {
    var i, j, tv, chosen;
    records[slug] = [];
    summaries[slug] = {};
    briefs[slug] = {};
    for (i = 0; i < data.devices.length; i += 1) {
      tv = data.devices[i];
      chosen = -1;
      for (j = tv.setups.length - 1; j >= 0 && chosen < 0; j -= 1) { if (completeOn(slug, tv.id, j)) { chosen = j; } }
      for (j = tv.setups.length - 1; j >= 0 && chosen < 0; j -= 1) { if (recordsOn(slug, tv.id, j).length) { chosen = j; } }
      if (chosen < 0) { continue; }
      records[slug] = records[slug].concat(recordsOn(slug, tv.id, chosen));
      summaries[slug][tv.id] = (notes[slug].summary || {})[tv.setups[chosen].id];
      briefs[slug][tv.id] = (notes[slug].brief || {})[tv.setups[chosen].id];
    }
  }

  // When every file has been read. Each platform takes the details of its
  // newest set-up with a result, for the pages that describe a platform.
  function readSetups() {
    var i, key, tv, slug;
    for (i = 0; i < data.devices.length; i += 1) {
      tv = data.devices[i];
      if (tv.current === undefined) { continue; }
      for (key in tv.setups[tv.current]) {
        if (Object.prototype.hasOwnProperty.call(tv.setups[tv.current], key) && !/^(id|firstTested|record|summary)$/.test(key)) { tv[key] = tv.setups[tv.current][key]; }
      }
    }
    for (slug in allRecords) { if (Object.prototype.hasOwnProperty.call(allRecords, slug)) { chooseRecords(slug); } }
  }

  // The place of the set-up behind the result shown, or -1.
  function shownPlace(slug, deviceId) {
    var list = records[slug] || [], i;
    for (i = 0; i < list.length; i += 1) { if (list[i].device === deviceId) { return list[i].place; } }
    return -1;
  }

  // The software version under a result in a list, where the result is not
  // from the newest version tested on the platform.
  function versionLine(cell, slug, deviceId) {
    var tv = deviceById(deviceId), place = shownPlace(slug, deviceId);
    if (place < 0 || place === tv.current) { return; }
    add(cell, el("span", "app-cell-line app-cell-brief", "On " + tv.setups[place].version), el("span", "app-hidden", ". "));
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
    if (kind === "todo") {
      // The tests left to do on the platform: first those with no result,
      // then those with test cases still to run.
      for (i = 0; i < data.tests.length; i += 1) {
        if (testResult(data.tests[i].slug, shownDevice()) === "u") { first.push(data.tests[i]); } else if (!isComplete(data.tests[i].slug, shownDevice())) { also.push(data.tests[i]); }
      }
      return first.concat(also);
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

  // A date in full, such as "18 December 2026".
  function formatDateLong(iso) {
    var months = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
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

  // True when every test case that counts has a result on the device.
  function isComplete(slug, deviceId) {
    var count = runCount(slug, deviceId);
    return count.run > 0 && count.run === count.all;
  }

  // The tests that have a result on every platform that has results, and
  // how many of them have different results. The same rules as "Compare
  // platforms": a note counts as supported. "complete" is false if a test
  // in the comparison has test cases still to run on one of the platforms.
  function compareCounts() {
    var tvs = [], out = { names: [], run: 0, differ: 0, complete: true }, t, j, values, value, same, whole;
    for (j = 0; j < data.devices.length; j += 1) {
      if (tally(data.tests, data.devices[j].id).run) { tvs.push(data.devices[j]); out.names.push(data.devices[j].name); }
    }
    for (t = 0; t < data.tests.length; t += 1) {
      values = [];
      same = true;
      whole = true;
      for (j = 0; j < tvs.length; j += 1) {
        value = testResult(data.tests[t].slug, tvs[j].id);
        if (value === "n") { value = "s"; }
        if (value === "h") { value = "o"; }
        values.push(value);
        if (value !== values[0]) { same = false; }
        if (value !== "u" && value !== "o" && !isComplete(data.tests[t].slug, tvs[j].id)) { whole = false; }
      }
      if (values.indexOf("u") === -1) {
        out.run += 1;
        if (!same) { out.differ += 1; }
        if (!whole) { out.complete = false; }
      }
    }
    return out;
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
    node.appendChild(document.createTextNode((short && result === "n" ? "Supported with a note" : (short && result === "o" ? "No setting" : (short && result === "h" ? "No HbbTV" : WORDS[result]))) + (after || "")));
    // A full stop for the screen reader, so results in a row do not run on.
    node.appendChild(el("span", "app-hidden", ". "));
    return node;
  }

  // Words for a result that is not from every test case: " (1 of 2 run)".
  function partRun(slug, deviceId) {
    var count = runCount(slug, deviceId);
    return count.run && count.run < count.all ? (testResult(slug, deviceId) === "s" ? " so far" : "") + " (" + count.run + " of " + count.all + " run)" : "";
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
    owner = { home: "home", tests: "tests", todo: "tests", need: "tests", cat: "tests", hbbtv: "tests", results: "results", platforms: "platforms", settings: "platforms", setting: "platforms", about: "about" }[view];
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
    var views = { home: drawHome, tests: drawTests, todo: drawTodo, need: drawList, cat: drawList, hbbtv: drawList, code: drawCode, results: drawResults, test: drawTest, heard: drawHeard, platforms: drawPlatforms, settings: drawSettings, setting: drawSetting, about: drawAbout };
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
  var HOME_NAME = "Accessibility support on TVs and streaming devices";

  // A platform in a few words: its type, its operating system if that is
  // recorded, and its screen reader.
  function platformLine(tv, lower) {
    var words = [];
    if (tv.kind) { words.push(lower && tv.kind !== "TV" ? tv.kind.toLowerCase() : tv.kind); }
    if (tv.osName) { words.push(tv.osName); }
    words.push(tv.reader);
    return words.join(", ");
  }

  function nextUntested() {
    var i, j, list, value;
    for (i = 0; i < data.needs.length; i += 1) {
      list = testsIn("need", data.needs[i].id);
      for (j = 0; j < list.length; j += 1) {
        if (list[j].need === data.needs[i].id && testResult(list[j].slug, shownDevice()) === "u") {
          return { kind: "need", id: data.needs[i].id, slug: list[j].slug };
        }
      }
    }
    // No test is without a result: the first that has test cases still
    // to run.
    for (i = 0; i < data.needs.length; i += 1) {
      list = testsIn("need", data.needs[i].id);
      for (j = 0; j < list.length; j += 1) {
        value = testResult(list[j].slug, shownDevice());
        if (list[j].need === data.needs[i].id && value !== "o" && value !== "h" && !isComplete(list[j].slug, shownDevice())) {
          return { kind: "need", id: data.needs[i].id, slug: list[j].slug, partly: true };
        }
      }
    }
    return null;
  }

  // A panel on Home that opens something: what it opens, and a line of
  // supporting facts. "extra" is a node that goes under the line.
  function homeTile(name, line, key, action, extra) {
    var item = el("li"), node = button("app-tile app-home-tile", null, key, action), words = el("span", "app-row-main");
    add(words, add(elRich("span", "app-tile-name", name), el("span", "app-hidden", ".")), elRich("span", "app-tile-line", line));
    if (extra) { words.appendChild(extra); }
    add(node, words, arrow());
    item.appendChild(node);
    return item;
  }

  // The results of a platform as a bar: supported, partly supported and
  // not supported, as parts of all the tests.
  function homeBar(counts) {
    var node = el("span", "app-home-bar"), order = ["s", "p", "x"], i, part;
    node.setAttribute("aria-hidden", "true");
    for (i = 0; i < order.length; i += 1) {
      part = el("span");
      part.style.width = (100 * counts[order[i]] / counts.all) + "%";
      part.style.backgroundColor = COLOURS[order[i]];
      node.appendChild(part);
    }
    return node;
  }

  // Opens a page that is in parts at one of its parts.
  function openPart(view, part) {
    remember();
    stack.push({ view: view, param: null, focus: null, part: part });
    draw();
  }

  // The parts that Home opens. The numbers are the places of the parts on
  // Tests, Results and About.
  var PART = { hbbtv: 2, allTests: 3, byNeed: 0, byCategory: 1, compare: 2, firstPlatform: 3, howToRun: 3, interpreting: 6 };

  function listWords(names) {
    return names.length > 1 ? names.slice(0, -1).join(", ") + " and " + names[names.length - 1] : names.join("");
  }

  // The six ways in to the tests and results of every platform: three in
  // one list and three in another.
  function waysIn(first, second) {
    var compare = compareCounts(), required = 0, custom = testsIn("cat", "Custom techniques"), i;
    for (i = 0; i < data.tests.length; i += 1) { if (data.tests[i].hbbtv === "every" || data.tests[i].hbbtv === "feature") { required += 1; } }
    first.appendChild(homeTile("Results by user need", data.needs.length + " viewer needs", "byneed", function () { openPart("results", PART.byNeed); }));
    if (compare.names.length > 1) {
      first.appendChild(homeTile("Compare platforms", compare.differ + (compare.differ === 1 ? " test where support varies" : " tests where support varies"), "compare", function () { compareGroup = "differ"; openPart("results", PART.compare); }));
    }
    first.appendChild(homeTile("Browse all tests", data.tests.length + " accessibility tests", "alltests", function () { openPart("tests", PART.allTests); }));
    second.appendChild(homeTile("HbbTV requirements", required + (required === 1 ? " test" : " tests"), "hbbtv", function () { openPart("tests", PART.hbbtv); }));
    if (custom.length) {
      second.appendChild(homeTile("Custom techniques", custom.length + (custom.length === 1 ? " test" : " tests"), "custom", function () { go("cat", "Custom techniques"); }));
    }
    second.appendChild(homeTile("Understanding the results", "How support is assessed", "understand", function () { openPart("about", PART.interpreting); }));
  }

  function drawHome() {
    var tv = deviceById(shownDevice());
    var first = el("ul", "app-home-row app-home-primary"), second = el("ul", "app-home-row app-home-secondary");
    var i, counts, newest = "", date, compare, required = 0, custom, next, left, whole = 0, line, place = 0, hero, top, words, progress, fill, plats, item;

    main.appendChild(el("h1", "app-h1 app-home-title", HOME_NAME));

    if (device) {
      // On a TV or streaming device the app recognises: the next test to
      // run with the progress, then the other things to do there.
      counts = tally(data.tests, tv.id);
      for (i = 0; i < data.tests.length; i += 1) { if (isComplete(data.tests[i].slug, tv.id) || testResult(data.tests[i].slug, tv.id) === "o" || testResult(data.tests[i].slug, tv.id) === "h") { whole += 1; } }
      for (i = 0; i < data.devices.length; i += 1) { if (data.devices[i].id === tv.id) { place = i; } }
      left = testsIn("todo");
      next = nextUntested();
      words = [tv.name];
      if (tv.osName) { words.push(tv.osName); }
      words.push(tv.reader);
      main.appendChild(el("p", "app-home-context", words.join(" \u00b7 ")));

      line = counts.run ?
        "Results recorded for " + counts.run + " of " + counts.all + " tests." + (counts.run > whole ? " " + (counts.run - whole) + (counts.run - whole === 1 ? " of them has" : " of them have") + " test cases still to run." : "") :
        "No tests run yet.";
      progress = el("span", "app-home-progress");
      fill = el("span", "app-home-fill");
      fill.style.width = (100 * counts.run / counts.all) + "%";
      add(progress, add(el("span", "app-home-track"), fill), el("span", "app-home-ptext", line));
      progress.firstChild.setAttribute("aria-hidden", "true");
      if (next) {
        hero = button("app-tile app-home-tile app-home-hero", null, "carry", function () {
          remember();
          stack.push({ view: next.kind, param: next.id, focus: "test-" + next.slug });
          stack.push({ view: "test", param: { kind: next.kind, id: next.id, slug: next.slug }, focus: null });
          draw();
        });
        top = el("span", "app-home-top");
        add(top, add(el("span", "app-row-main"),
          add(el("span", "app-home-label", "Next test"), el("span", "app-home-why", next.partly ? " \u00b7 the first with test cases still to run" : " \u00b7 the first with no result, in the order of the user needs"), el("span", "app-hidden", ".")),
          add(elRich("span", "app-tile-name", testBySlug(next.slug).name), el("span", "app-hidden", ".")),
          add(elRich("span", "app-tile-line", testBySlug(next.slug).line), el("span", "app-hidden", " "))), arrow());
        add(hero, top, progress);
        hero.setAttribute("data-first", "");
        main.appendChild(add(el("ul", "app-home-row"), add(el("li"), hero)));
      } else {
        main.appendChild(add(el("p", "app-home-done"), el("strong", "", "Every test has a result for all of its test cases on " + tv.name + "."), progress));
      }
      if (left.length) {
        second.appendChild(homeTile("Remaining tests", left.length + (left.length === 1 ? " test" : " tests") + (counts.run > whole ? ", " + (counts.run - whole) + " partly run" : ""), "todo", function () { go("todo"); }));
      }
      second.appendChild(homeTile("Platform results", tv.name, "platform", function () { openPart("results", PART.firstPlatform + place); }, counts.run ? add(el("span"), homeBar(counts), el("span", "app-hidden", " " + countWords(counts) + ".")) : null));
      second.appendChild(homeTile("How to run a test", "Testing instructions", "howto", function () { openPart("about", PART.howToRun); }));
      second.className = "app-home-row app-home-actions";
      main.appendChild(second);
      if (!next) { second.firstChild.firstChild.setAttribute("data-first", ""); }
      // The ways in that are not about this platform.
      first.className = "app-home-row app-home-secondary app-home-compact";
      second = el("ul", "app-home-row app-home-secondary app-home-compact");
      waysIn(first, second);
      add(main, first, second);
      return;
    }

    // On a computer, or a device the app does not recognise: what the app
    // is, and ways in. Three main ways in, then three smaller ones.
    main.appendChild(el("p", "app-home-intro", "Understand which web accessibility features work across TVs and streaming devices, and how they can help meet the needs of viewers with sight loss."));
    compare = compareCounts();
    waysIn(first, second);
    first.firstChild.firstChild.setAttribute("data-first", "");
    add(main, first, second);

    // One finding, shown only while every test in it has all of its test
    // cases run on every platform in the comparison.
    if (compare.names.length > 1 && compare.run && compare.complete) {
      main.appendChild(el("p", "app-home-finding", "Of the " + compare.run + " tests run on all " + compare.names.length + " platforms, " + compare.differ + " showed differences in accessibility support."));
    }
    // The platforms that have results, each with a bar and its counts.
    plats = el("ul", "app-home-plats");
    for (i = 0; i < data.devices.length; i += 1) {
      counts = tally(data.tests, data.devices[i].id);
      date = lastTested(data.devices[i].id);
      if (date > newest) { newest = date; }
      if (counts.run) {
        item = el("li");
        add(item, el("strong", "", data.devices[i].name), el("span", "app-hidden", ". "), homeBar(counts),
          document.createTextNode(counts.s + " supported, " + counts.p + " partly, " + counts.x + " not supported"));
        plats.appendChild(item);
      }
    }
    if (plats.firstChild) { main.appendChild(plats); }
    line = el("p", "app-home-foot");
    if (newest) { add(line, el("strong", "", "Last tested "), document.createTextNode(formatDateLong(newest) + ". ")); }
    line.appendChild(document.createTextNode("Results reflect the devices, software versions and settings tested. They do not assess the accessibility of BBC iPlayer itself."));
    main.appendChild(line);
  }

  // The tests left to do on this platform.
  function drawTodo() {
    var tv = deviceById(shownDevice()), tests = testsIn("todo");
    add(main, pageTop(HOME_NAME, true), el("h1", "app-h1", "Tests remaining on " + tv.name));
    if (!tests.length) {
      main.appendChild(el("p", "app-p", "Every test has a result for all of its test cases on this platform."));
      return;
    }
    main.appendChild(el("p", "app-p", "Tests with no result come first, then tests with test cases still to run."));
    testRows(main, "todo", null, tests);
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
      { label: "User needs", build: tiles("need", data.needs, "Select a user need to see the features and techniques that may help meet it.") },
      { label: "Categories", build: tiles("cat", data.cats, "Tests grouped by type of feature. Select a category to see its tests.") },
      { label: "HbbTV", build: function (box) {
        var none = withoutHbbtv();
        tiles("hbbtv", HBBTV, "HbbTV is a standard for broadcasters' apps on TVs. Version 2.0.4 does not require a TV to have a screen reader or any other accessibility feature. It requires every TV to tell an app which accessibility features it has and whether they are on, and it sets requirements for a feature where the TV provides one. The groups separate what is mandatory, what is required only where the TV provides the feature, what is recommended, and what HbbTV does not specify." +
          (none ? " HbbTV does not apply to " + none + ", which do not use it. These tests can still be run there, and the results show how that platform behaves." : ""))(box);
      } },
      { label: "All tests", build: function (box) {
        var words = [], j;
        for (j = 0; j < data.devices.length; j += 1) { words.push(data.devices[j].name + " " + tally(data.tests, data.devices[j].id).run); }
        var sorts = [["az", "A to Z"], ["za", "Z to A"], ["todo", "Untested on " + deviceById(shownDevice()).name + " first"]];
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
        box.appendChild(el("p", "app-p", "Tests with at least one result, out of " + data.tests.length + ": " + words.join(", ") + "."));
        row.appendChild(el("span", "app-small app-sorts-label", "Sort by:"));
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
    var line = tests.length ? tests.length + (tests.length === 1 ? " test, " : " tests, ") + counts.run + " run on " + deviceById(shownDevice()).name : "No tests available";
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
      main.appendChild(el("p", "app-p", "These tests cover common techniques that may help meet this user need. The list is not exhaustive."));
    }
    if (kind === "cat") { catTop(main, id, tests); }
    if (!tests.length) {
      main.appendChild(el("p", "app-p", "No tests are available for this user need. The example app announces each search again and repeats each code."));
      return;
    }
    testRows(main, kind, id, tests);
  }

  // The top of a category's list: its summary, and the user needs that
  // its tests mainly support. A need is listed when it is the main need of
  // at least half as many tests as the most common need in the category.
  function catTop(box, name, tests) {
    var counts = {}, most = 0, row = el("div", "app-supports"), i, id;
    if (data.catSummaries && data.catSummaries[name]) { box.appendChild(el("p", "app-p", data.catSummaries[name])); }
    for (i = 0; i < tests.length; i += 1) {
      counts[tests[i].need] = (counts[tests[i].need] || 0) + 1;
      if (counts[tests[i].need] > most) { most = counts[tests[i].need]; }
    }
    row.appendChild(el("span", "app-supports-label", "Mainly supports"));
    for (i = 0; i < data.needs.length; i += 1) {
      id = data.needs[i].id;
      if (counts[id] && counts[id] * 2 >= most) { row.appendChild(button("app-btn app-supports-need", data.needs[i].title, "catneed-" + id, needOpener(id))); }
    }
    box.appendChild(row);
  }

  // A few words under a result in a list, from "brief" in the results
  // file, for a result that would mislead without them.
  function briefLine(cell, slug, deviceId) {
    var text = (briefs[slug] || {})[deviceId];
    if (text) { add(cell, el("span", "app-cell-line app-cell-brief", text), el("span", "app-hidden", ". ")); }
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
        add(elRich("span", "app-row-line", tests[i].line), el("span", "app-hidden", "."))));
      for (j = 0; j < data.devices.length; j += 1) {
        cell = el("span", "app-cell");
        cell.appendChild(chip(testResult(tests[i].slug, data.devices[j].id), data.devices[j].name, partRun(tests[i].slug, data.devices[j].id), true));
        versionLine(cell, tests[i].slug, data.devices[j].id);
        briefLine(cell, tests[i].slug, data.devices[j].id);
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

    function groupRows(box, devices, wide, kind) {
      var rows = el("ul", "app-list"), n, j, item, row, cell, tests, counts, done;
      var groups = [];
      // The rows are the user needs, or the categories.
      for (n = 0; n < (kind === "cat" ? data.cats.length : data.needs.length); n += 1) {
        groups.push(kind === "cat" ? { id: data.cats[n], title: data.cats[n] } : data.needs[n]);
      }
      for (n = 0; n < groups.length; n += 1) {
        tests = testsIn(kind, groups[n].id);
        item = el("li");
        row = button("app-row", null, kind + "-" + groups[n].id, groupOpener(kind, groups[n].id));
        row.appendChild(add(el("span", "app-row-main"), add(el("span", "app-row-name", groups[n].title), el("span", "app-hidden", "."))));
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
            cell.appendChild(document.createTextNode("No tests available"));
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
            add(elRich("span", "app-row-line", data.tests[t].line), el("span", "app-hidden", "."))), arrow());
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
      box.appendChild(el("h2", "app-h2", "The same test across platforms"));
      if (tvs.length < 2) {
        box.appendChild(el("p", "app-p", "A comparison needs results from at least two platforms."));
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
      kinds = [["s", "Supported on all " + tvs.length + " platforms compared"], ["x", "Not supported on any of the " + tvs.length + " platforms compared"], ["p", "Partly supported on all " + tvs.length + " platforms compared"], ["differ", "Support varies by platform"], ["u", "Incomplete comparisons"]];
      names = [];
      for (j = 0; j < tvs.length; j += 1) { names.push(tvs[j].name); }
      box.appendChild(el("p", "app-p", "Platforms compared: " + names.join(", ") + "." + (out.length ? " " + out.join(", ") + (out.length === 1 ? " is" : " are") + " excluded because no tests have been run there." : "") + " A test counts as an incomplete comparison until it has been run on every platform compared. Select a group to see its tests."));

      function show() {
        var list = groups[compareGroup], head, ul, i, n, item, row, cell, label = "";
        for (i = 0; i < kinds.length; i += 1) {
          if (kinds[i][0] === compareGroup) { label = kinds[i][1]; }
          if (buttons[i]) {
            buttons[i].className = "app-btn app-pick app-pick-" + kinds[i][0] + (kinds[i][0] === compareGroup ? " is-selected" : "");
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
            versionLine(cell, list[i].slug, tvs[n].id);
            briefLine(cell, list[i].slug, tvs[n].id);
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
        buttons[k] = button("app-btn app-pick app-pick-" + kinds[k][0], null, "pick-" + kinds[k][0], picker(kinds[k][0]));
        add(buttons[k], el("span", "app-pick-number", String(groups[kinds[k][0]].length)), el("span", "app-hidden", " tests. "),
          el("span", "app-pick-name", kinds[k][1]), el("span", "app-hidden", ""));
        picks.appendChild(buttons[k]);
      }
      if (!groups[compareGroup].length && compareGroup === "p") { compareGroup = "differ"; }
      add(box, picks, rows);
      show();
    }

    // How many results are from the newest software version, where some
    // are from an earlier one.
    function versionCount(box, tv) {
      var now = 0, before = 0, t, place;
      for (t = 0; t < data.tests.length; t += 1) {
        place = shownPlace(data.tests[t].slug, tv.id);
        if (place === tv.current) { now += 1; } else if (place >= 0) { before += 1; }
      }
      if (before) {
        box.appendChild(el("p", "app-p", "Results from " + tv.version + ": " + now + (now === 1 ? " test" : " tests") + ". Results from earlier software versions: " + before + (before === 1 ? " test" : " tests") + "."));
      }
    }

    // Changes in support between software versions. Only a test with every
    // test case run on two versions is compared, so a change is never the
    // effect of a test that was not repeated. A note counts as supported,
    // as in "Compare platforms".
    function changesPart(box, tv) {
      var rows = el("ul", "app-list"), compared = 0, changed = 0, t, j, slug, was, now, item, row, head;
      function resultOn(place) {
        var kept = records[slug], value;
        records[slug] = recordsOn(slug, tv.id, place);
        value = testResult(slug, tv.id);
        records[slug] = kept;
        return value === "n" ? "s" : value;
      }
      function cellFor(place, value) {
        return add(el("span", "app-cell"), chip(value, null, null, true), el("span", "app-cell-line app-cell-brief", tv.setups[place].version), el("span", "app-hidden", ". "));
      }
      for (t = 0; t < data.tests.length; t += 1) {
        slug = data.tests[t].slug;
        if (tv.current === undefined || !completeOn(slug, tv.id, tv.current)) { continue; }
        for (j = tv.current - 1; j >= 0 && !completeOn(slug, tv.id, j); j -= 1) { /* The version before, if the test is complete there. */ }
        if (j < 0) { continue; }
        compared += 1;
        was = resultOn(j);
        now = resultOn(tv.current);
        if (was === now) { continue; }
        changed += 1;
        item = el("li");
        row = button("app-row", null, "change-" + slug, opener("need", data.tests[t].need, slug));
        add(row, add(el("span", "app-row-main"), add(elRich("span", "app-row-name", data.tests[t].name), el("span", "app-hidden", "."))),
          cellFor(j, was), cellFor(tv.current, now), arrow());
        item.appendChild(row);
        rows.appendChild(item);
      }
      if (!compared) { return; }
      box.appendChild(el("h2", "app-h2", "Changes in support: " + changed + (changed === 1 ? " test" : " tests")));
      box.appendChild(el("p", "app-p", "Tests completed on both " + tv.version + " and an earlier software version: " + compared + "." + (changed ? " Each row shows the earlier result, then the result on " + tv.version + "." : " None of their results changed.")));
      if (changed) {
        head = el("div", "app-cols app-cols-go");
        head.setAttribute("aria-hidden", "true");
        add(head, el("span", "", "Test"), el("span", "app-cell", "Earlier result"), el("span", "app-cell", "Newest result"));
        add(box, head, rows);
      }
    }

    function platformPart(tv, index) {
      return { label: tv.name, build: function (box) {
        var counts = tally(data.tests, tv.id), date = lastTested(tv.id), boxes = el("ul", "app-counts");
        var kinds = [["s", "app-s", "Supported"], ["p", "app-p-res", "Partly supported"], ["x", "app-x", "Not supported"], ["o", "", "Not available"], ["u", "", "Not tested"]], k, item;
        box.appendChild(el("h2", "app-h2", tv.name + ", " + platformLine(tv, true)));
        box.appendChild(el("p", "app-small", (date ? "Last tested: " + formatDate(date) + ". " : "No tests run yet. ") + "Each result applies to the software version tested."));
        for (k = 0; k < kinds.length; k += 1) {
          item = el("li", "app-count " + kinds[k][1]);
          add(item, el("span", "app-count-number", String(counts[kinds[k][0]])), symbol(kinds[k][0]), document.createTextNode(kinds[k][2]), el("span", "app-hidden", ". "));
          boxes.appendChild(item);
        }
        box.appendChild(boxes);
        versionCount(box, tv);
        box.appendChild(add(el("div", "app-actions"), button("app-btn", "Platform details and accessibility settings", "details-" + tv.id, function () {
          remember();
          stack.push({ view: "platforms", param: null, focus: null, part: index });
          draw();
        })));
        if (!counts.run) { return; }
        box.appendChild(el("h2", "app-h2", "Results by user need"));
        groupRows(box, [tv], true, "need");
        changesPart(box, tv);
        testsWith(box, tv, "x", "Not supported");
        testsWith(box, tv, "p", "Partly supported");
        testsWith(box, tv, "o", "Not available on this platform");
      } };
    }

    add(main, pageTop(HOME_NAME, true), el("h1", "app-h1", "Results"));
    legend.setAttribute("aria-hidden", "true");
    for (i = 0; i < order.length; i += 1) { legend.appendChild(chip(order[i], null, null, true)); }
    main.appendChild(legend);

    list.push({ label: "By user need", build: function (box) {
      box.appendChild(el("p", "app-p", "Each row shows how many of the tests run on each platform were fully supported. Select a user need to see the individual results."));
      box.appendChild(columns("User need", true));
      groupRows(box, data.devices, false, "need");
    } });
    list.push({ label: "By category", build: function (box) {
      box.appendChild(el("p", "app-p", "Each row shows how many of the tests run on each platform were fully supported. Select a category to see the individual results."));
      box.appendChild(columns("Category", true));
      groupRows(box, data.devices, false, "cat");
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
    return words ? words + ". " : "No tests available. ";
  }

  function needOpener(id) {
    return function () { go("need", id); };
  }
  function groupOpener(kind, id) {
    return function () { go(kind, id); };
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
    var place = 0, i, linked;
    for (i = 0; i < list.length; i += 1) { if (list[i].slug === param.slug) { place = i; } }

    var where = (param.kind === "need" ? needById(param.id).title : (param.kind === "all" ? "All tests" : (param.kind === "todo" ? "Tests remaining" : (param.kind === "hbbtv" ? hbbtvById(param.id).title : param.id)))) + ", test " + (place + 1) + " of " + list.length;
    var heading = elRich("h1", "app-h1", test.name);
    var holder = el("div", "app-cases");
    var after = el("div");
    var foot = el("div");
    var evidence = el("ul", "app-tiles app-evidence");
    // The buttons that choose a test case, where test cases share one
    // example. They are above the example and not beside it, so that an
    // arrow button pressed inside the example cannot move focus to them
    // in place of an item in the example.
    var chooser = el("div");
    var actions = el("div", "app-actions app-test-nav");
    var related = el("div", "app-related");
    var background = el("div", "app-background");
    var lines = [methodLine(test), hbbtvLine(test), settingLine(test), browserLine(test)], item;

    // The page, from the top: what the test is, the test cases, the
    // results, the evidence behind them, the way to the next test, and
    // last the reference material.
    add(main, pageTop(where, true), heading, elRich("p", "app-lede", test.line), chooser, holder, after, add(foot, evidence, background, related, actions));
    for (i = 0; i < lines.length; i += 1) {
      if (lines[i].nodeType === 1) {
        if (!background.firstChild) { background.appendChild(el("h2", "app-h2", "Technical background")); }
        background.appendChild(lines[i]);
      }
    }

    // The evidence: what was recorded, and the code of the test.
    if ((allRecords[test.slug] || []).length) {
      item = el("li");
      item.appendChild(add(button("app-tile app-tile-strong", null, "heard", function () { go("heard", param.slug); }),
        add(el("span", "app-row-main"), add(el("span", "app-tile-name", "Recorded observations"), el("span", "app-hidden", ".")),
          el("span", "app-tile-line", "What each screen reader announced and what the test displayed")), arrow()));
      evidence.appendChild(item);
    }
    item = el("li");
    item.appendChild(add(button("app-tile app-tile-strong", null, "code", function () { go("code", param.slug); }),
      add(el("span", "app-row-main"), add(el("span", "app-tile-name", "Test code"), el("span", "app-hidden", ".")),
        el("span", "app-tile-line", "The markup and script of each test case")), arrow()));
    evidence.appendChild(item);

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

    // Tests about a like technique, from "related" in test.md. Each opens
    // in the group for its own user need, and Back returns to this test.
    if ((test.related || []).length) {
      related.appendChild(el("h2", "app-h2", "Related tests"));
      related.appendChild(el("div", "app-actions"));
      for (i = 0; i < test.related.length; i += 1) {
        related.lastChild.appendChild(relatedButton(testBySlug(test.related[i])));
      }
    }

    // The TV settings that this test depends on. Each opens the setting.
    linked = settingsFor(test.slug);
    if (linked.length) {
      related.appendChild(el("h2", "app-h2", "TV settings for this test"));
      related.appendChild(el("div", "app-actions"));
      for (i = 0; i < linked.length; i += 1) {
        related.lastChild.appendChild(button("app-btn", linked[i].tv.name + ": " + linked[i].setting.name, "tvsetting-" + linked[i].tv.id + "-" + linked[i].group + "-" + linked[i].place, (function (one) {
          return function () { go("setting", { device: one.tv.id, group: one.group, place: one.place }); };
        }(linked[i]))));
      }
    }

    get("../" + test.slug + "/index.html" + stamp, function (text) {
      var page, cases, styles, i, j, wrap, label, copy, scripts, found, count = 0, row, left, right;
      // The viewer may have moved on while the test was loading.
      if (top().view !== "test" || top().param.slug !== param.slug) { return; }
      if (!text) {
        after.appendChild(el("p", "app-p", "This test could not be loaded."));
        focusTest(holder, foot);
        return;
      }
      page = new DOMParser().parseFromString(text, "text/html");
      codeOf[test.slug] = readCode(text, page, test);
      // Styles the test's own page sets for its test case.
      styles = page.getElementsByTagName("style");
      for (i = 0; i < styles.length; i += 1) { holder.appendChild(document.importNode(styles[i], true)); }
      cases = page.querySelectorAll(".test-case");
      for (i = 0; i < cases.length; i += 1) {
        // One row for each example: the example on the left, drawn as a
        // screen, and its test case or test cases on the right.
        row = el("div", "app-test-row");
        left = el("div", "app-test-left");
        right = el("div", "app-test-right");
        wrap = el("div", (test.plainFocus ? "app-case app-case-plainfocus" : "app-case") + " app-stage");
        if (test.arrows === false) { wrap.setAttribute("data-arrows", "off"); }
        label = cases[i].previousElementSibling;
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
        add(left, el("p", "app-stage-tag", "Example"), wrap);
        if (test.arrows === false) {
          left.appendChild(el("p", "app-small", "The app's arrow-button script is switched off while focus is in this test case, as it is on the test's own page. Press Back to leave the test case."));
        }
        if (cases.length === 1 && test.cases.length > 1) {
          // One example with more than one test case: buttons choose the
          // test case whose steps are shown. The example stays in place.
          caseChooser(chooser, right, test);
        } else if (test.cases[i]) {
          caseSteps(right, test.cases[i]);
        } else if (label && /^Test case/.test(label.textContent)) {
          right.appendChild(el("h2", "app-case-title", label.textContent));
        }
        holder.appendChild(add(row, left, right));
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
        after.appendChild(el("p", "app-small app-outcome", "A browser can support a preference that the TV has no setting for. Where the TV has no setting for a test case, that test case is recorded as “No setting” and does not count towards the overall result. An app can then offer the viewer its own control."));
      }
      if (test.cases.length && test.kind === "listen") {
        after.appendChild(el("p", "app-small app-outcome", "Screen readers may use different words or announce information in a different order. Check that the expected information is conveyed."));
      }
      describe(after, test, page, count);
      focusTest(holder, foot);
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
    line.appendChild(el("strong", "", "What this test checks: "));
    return rich(line, test.tested);
  }

  // What HbbTV says about the feature in the test, where it says something.
  function hbbtvLine(test) {
    var line = el("p", "app-small app-method"), none, source = data.hbbtvSource, found, seen = {}, n, page, link, any = false;
    if (!test.hbbtvText) { return document.createTextNode(""); }
    none = withoutHbbtv();
    line.appendChild(el("strong", "", test.hbbtv ? "HbbTV requirements: " : "HbbTV: "));
    rich(line, test.hbbtvText + (none ? " This does not apply to " + none + ", which do not use HbbTV." : ""));
    // Where the specification states it: the page of each clause that
    // the text names. On a computer the page number is a link that opens
    // in a new tab. On a TV it is text only, because the app must not
    // load a new address there.
    if (source && source.pages) {
      found = test.hbbtvText.match(/(?:[A-Z]\.)?\d+(?:\.\d+)+/g) || [];
      for (n = 0; n < found.length; n += 1) {
        page = source.pages[found[n]];
        if (!page || seen[found[n]]) { continue; }
        seen[found[n]] = true;
        line.appendChild(document.createTextNode(any ? "; " : " Source: " + source.name + ", "));
        any = true;
        if (device) {
          line.appendChild(document.createTextNode("clause " + found[n] + ", page " + page));
        } else {
          link = el("a", "app-source", "clause " + found[n] + ", page " + page);
          link.href = source.url + "#page=" + page;
          link.target = "_blank";
          link.rel = "noopener";
          link.appendChild(el("span", "app-hidden", " (opens the specification in a new tab)"));
          line.appendChild(link);
        }
      }
      if (any) { line.appendChild(document.createTextNode(".")); }
    }
    return line;
  }

  // How the test works, for a technical reader. From "method" in test.md,
  // or from the kind of test and its browser check.
  function methodLine(test) {
    var line = el("p", "app-small app-method"), words = test.method, i, parts;
    if (!words) {
      for (i = 0; i < (test.checks || []).length; i += 1) {
        parts = test.checks[i].split(" ");
        if (parts[0] === "mediaQuery") { words = "The test queries the browser with the `" + parts[1] + "` media query and displays the result."; }
        if (parts[0] === "api" && parts[1] === "WebSocket") { words = "The test queries the TV with the HbbTV 2.0.4 accessibility framework, whose messages travel over a WebSocket, and displays the responses. Older versions of HbbTV have no property for this setting."; }
      }
    }
    words = words || {
      listen: "The test contains only the markup under test. No script speaks or moves focus. The tester listens to the screen reader.",
      look: "The test contains only the markup and styles under test. The tester looks at the screen.",
      report: "The test listens for the event with JavaScript and displays each event the browser fires.",
      setting: "The test displays what the browser or the TV reports for the setting."
    }[test.kind] || "";
    if (!words) { return document.createTextNode(""); }
    line.appendChild(el("strong", "", "How it works: "));
    return rich(line, words);
  }

  function browserLine(test) {
    var line = el("p", "app-small app-browser"), i, found, anyNo = false;
    line.appendChild(el("strong", "", "Browser support check: "));
    if (!test.checks || !test.checks.length) {
      line.appendChild(document.createTextNode("none. JavaScript cannot detect whether the browser supports this feature."));
      return line;
    }
    for (i = 0; i < test.checks.length; i += 1) {
      found = detect(test.checks[i]);
      if (found === false) { anyNo = true; }
      rich(line, checkName(test.checks[i]) + ": ");
      line.appendChild(add(el("span", "app-chip"), symbol(found ? "s" : "x"), document.createTextNode(found ? "Supported" : "Not supported"), el("span", "app-hidden", ". ")));
    }
    if (anyNo) { line.appendChild(document.createTextNode("The browser reports that it does not support this. Run the test to confirm.")); }
    return line;
  }

  // The Given, When, Then of a test case, from its test.md, as a list with
  // the first word of each line in bold.
  // The steps of a test case: Given, When and Then, each with its lines.
  // A line that starts with And or But belongs to the keyword before it.
  // A keyword with more than one line shows them as a list. Every line
  // keeps its words.
  function criteria(steps) {
    var list = el("dl", "app-steps"), groups = [], i, parts, lines, n, ul;
    for (i = 0; i < steps.length; i += 1) {
      parts = /^(Given|When|Then|And|But)\s+(.*)$/.exec(steps[i]);
      if (!parts) { groups.push(["", [steps[i]]]); }
      else if ((parts[1] === "And" || parts[1] === "But") && groups.length) { groups[groups.length - 1][1].push((parts[1] === "But" ? "but " : "") + parts[2]); }
      else { groups.push([parts[1], [parts[2]]]); }
    }
    for (i = 0; i < groups.length; i += 1) {
      lines = groups[i][1];
      list.appendChild(el("dt", "", groups[i][0]));
      if (lines.length === 1) { list.appendChild(elRich("dd", "", lines[0])); }
      else {
        ul = el("ul", "");
        for (n = 0; n < lines.length; n += 1) { ul.appendChild(elRich("li", "", lines[n])); }
        list.appendChild(add(el("dd", ""), ul));
      }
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

  // The name and the steps of one test case.
  function caseSteps(box, one) {
    var at = one.title.indexOf(": "), name = at === -1 ? "" : one.title.slice(at + 2);
    if (name && name.charAt(0) !== "`") { name = name.charAt(0).toUpperCase() + name.slice(1); }
    box.appendChild(elRich("h2", "app-case-title", at === -1 ? one.title : one.title.slice(0, at) + ": " + name));
    box.appendChild(criteria(one.steps));
  }

  // The test cases of one example: a button for each, and the steps of
  // the test case that is chosen. Choosing changes the steps only.
  function caseChooser(slot, box, test) {
    var rowOf = el("div", "app-parts app-select app-select-inline"), body = el("div", "app-case-body"), buttons = [], n;
    function show(index) {
      var k;
      top().caseShown = index;
      for (k = 0; k < buttons.length; k += 1) {
        buttons[k].className = k === index ? "app-btn is-selected" : "app-btn";
        buttons[k].lastChild.textContent = k === index ? ", selected" : "";
      }
      while (body.firstChild) { body.removeChild(body.firstChild); }
      caseSteps(body, test.cases[index]);
    }
    function picker(index) { return function () { show(index); }; }
    rowOf.appendChild(el("span", "app-select-name", "Test cases"));
    for (n = 0; n < test.cases.length; n += 1) {
      buttons[n] = button("app-btn", "Test case " + (n + 1), "case-" + n, picker(n));
      buttons[n].appendChild(el("span", "app-hidden", ""));
      rowOf.appendChild(buttons[n]);
    }
    slot.appendChild(rowOf);
    box.appendChild(body);
    show(top().caseShown && top().caseShown < test.cases.length ? top().caseShown : 0);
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
    after.appendChild(el("h2", "app-h2", { listen: "Screen reader results", look: "On-screen results", setting: "Results with the TV’s setting", report: "Test results" }[test.kind] || "Results"));
    after.appendChild(columns(caseCount > 1 ? "Test case" : ""));
    list = el("ul", "app-list");
    if (caseCount > 1) {
      // The result of the test: the weakest result of its test cases.
      line = el("li", "app-row app-row-static app-row-total");
      line.appendChild(add(el("span", "app-row-main"), add(el("span", "app-row-name", "Overall result"), el("span", "app-row-line", "Based on the lowest level of support recorded"), el("span", "app-hidden", "."))));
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
          test.cases[i - 1] && test.cases[i - 1].control ? el("span", "app-row-line", "Control case. It does not count towards the overall result.") : null,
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
      if (text) { after.appendChild(el("p", "app-small app-detail", devices[j].name + ": " + text)); }
      // A short note on the result for this platform, where the results
      // file has one.
      text = (summaries[test.slug] || {})[devices[j].id];
      if (text) { after.appendChild(noteBox("Note on " + devices[j].name, text)); }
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
    if (newest.reader) { parts.push(newest.readerName + (newest.reader === "off" ? " off" : "")); }
    parts.push(newest.software, newest.browser);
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
      text += " The result shown above is the weakest of these.";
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
        after.appendChild(rich(el("p", "app-small"), "Run the test “" + other.name + "” first." +
          (blocked.length ? " That test is not supported on " + blocked.join(", ") + ". Do not run this test on " + (blocked.length === 1 ? "that platform." : "those platforms.") : "")));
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
      if (text === null) { main.appendChild(el("p", "app-p", "The code for this test could not be loaded.")); focusFirst(); return; }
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
            box.appendChild(el("p", "app-small", "The number at the start of a line shows which test case the line belongs to."));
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
      " for this test, exactly as it appears in the test file.";
    if (found.js.length && found.html.length) { note += " Where a script is written in an HTML attribute, the JavaScript tab shows it again with one statement on each line."; }
    main.appendChild(el("p", "app-p", note + " To scroll a long piece of code, move focus to the code and press the Down arrow button."));
    parts(shown);
  }

  /* ---------- What was heard ---------- */

  // Recorded observations for one test. Two selectors, platform and test
  // case, choose the record on show. Platforms are in the same order as
  // everywhere else. A platform with two modes of its screen reader shows
  // a record for each mode, one under the other. The records that do not
  // decide the result come after them, in up to three groups.
  function drawHeard(slug) {
    var test = testBySlug(slug), list = allRecords[slug] || [], state = top(), box = el("div"), tvButtons = [], caseButtons = [], i;
    function has(deviceId, number) {
      var n;
      for (n = 0; n < list.length; n += 1) {
        if (list[n].device === deviceId && (!number || list[n].case === number)) { return true; }
      }
      return false;
    }
    function mark(buttons, chosen) {
      var n;
      for (n = 0; n < buttons.length; n += 1) {
        buttons[n].className = n === chosen ? "app-btn is-selected" : "app-btn";
        buttons[n].lastChild.textContent = n === chosen ? ", selected" : "";
      }
    }
    function show() {
      var tv = data.devices[state.heardTv], number = state.heardCase + 1, found = [], others = [], current = records[slug] || [], n;
      mark(tvButtons, state.heardTv);
      mark(caseButtons, state.heardCase);
      while (box.firstChild) { box.removeChild(box.firstChild); }
      box.appendChild(elRich("h2", "app-h2", (test.cases[state.heardCase] ? test.cases[state.heardCase].title : "Test case " + number) + ", " + tv.name));
      for (n = 0; n < list.length; n += 1) { if (list[n].device === tv.id && list[n].case === number) { (current.indexOf(list[n]) === -1 ? others : found).push(list[n]); } }
      others.sort(function (a, b) { return b.place - a.place; });
      if (!found.length && others.length) {
        box.appendChild(el("p", "app-p", "No record of this test case counts towards the result on " + tv.name + "."));
      } else if (!found.length) {
        box.appendChild(el("p", "app-p", has(tv.id) ? "This test case has no record on " + tv.name + "." : "This test has no record on " + tv.name + "."));
        return;
      }
      for (n = 0; n < found.length; n += 1) { heardRecord(box, test, found[n], modeOf(found[n], current), state.heardCase); }
      otherRecords("Other software versions", function (one) { return one.counts; });
      otherRecords("Other input methods", function (one) { return one.inputType !== "remote"; });
      otherRecords("Other devices", function (one) { return one.inputType === "remote" && !one.counts; });
      function otherRecords(heading, belongs) {
        var group = others.filter(belongs), k;
        if (!group.length) { return; }
        add(box, el("h2", "app-h2", heading), el("p", "app-p", "These results do not affect the result shown for this test."));
        for (k = 0; k < group.length; k += 1) { heardRecord(box, test, group[k], otherLabel(group[k], list), state.heardCase); }
      }
    }
    function selector(name, labels, buttons, key, pick) {
      var row = el("div", "app-parts app-select"), n;
      row.appendChild(el("span", "app-select-name", name));
      for (n = 0; n < labels.length; n += 1) {
        buttons[n] = button("app-btn", labels[n], key + n, pick(n));
        buttons[n].appendChild(el("span", "app-hidden", ""));
        row.appendChild(buttons[n]);
      }
      main.appendChild(row);
    }
    add(main, pageTop(test.name, true), el("h1", "app-h1", "Recorded observations"));
    // Start on the platform in use, or the first platform with a record.
    if (state.heardTv === undefined) {
      state.heardTv = 0;
      for (i = data.devices.length - 1; i >= 0; i -= 1) { if (has(data.devices[i].id)) { state.heardTv = i; } }
      for (i = 0; i < data.devices.length; i += 1) { if (data.devices[i].id === shownDevice() && has(data.devices[i].id)) { state.heardTv = i; } }
      state.heardCase = 0;
      for (i = test.cases.length - 1; i >= 0; i -= 1) { if (has(data.devices[state.heardTv].id, i + 1)) { state.heardCase = i; } }
    }
    selector("Platform", data.devices.map(function (tv) { return tv.name; }), tvButtons, "heard-tv-", function (n) {
      return function () { state.heardTv = n; show(); };
    });
    selector("Test case", test.cases.map(function (one, n) { return "Test case " + (n + 1); }), caseButtons, "heard-case-", function (n) {
      return function () { state.heardCase = n; show(); };
    });
    if (tvButtons.length) { tvButtons[0].setAttribute("data-first", ""); }
    main.appendChild(box);
    show();
  }

  // One record: the result, what the test case expects beside what was
  // observed, a note, and the details of the record.
  function heardRecord(box, test, record, mode, index) {
    var steps = (test.cases[index] || {}).steps || [], want = el("ul", "app-plain"), pair = el("div", "app-pair"), left = el("div", "app-pair-side"), right = el("div", "app-pair-side"), facts = el("dl", "app-facts app-facts-row"), rows, started = false, n;
    if (mode) { box.appendChild(el("h3", "app-h3", mode)); }
    box.appendChild(add(el("p", "app-status"), chip(record.result)));
    for (n = 0; n < steps.length; n += 1) {
      if (steps[n].indexOf("Then ") === 0) { started = true; }
      if (started && steps[n].indexOf("When ") !== 0) { want.appendChild(elRich("li", "", steps[n].replace(/^(Then|And) /, "").replace(/^./, function (c) { return c.toUpperCase(); }))); }
      if (started && steps[n].indexOf("When ") === 0) { started = false; }
    }
    add(left, el("h3", "app-pair-name", "Expected"), want);
    add(right, el("h3", "app-pair-name", "Observed"),
      said(record.heard, "The screen reader announced:"),
      said(record.sound, "Audio from the video:"),
      said(record.showed, "The test displayed:"),
      said(record.seen, "Seen on screen:"));
    if (!record.heard && !record.sound && !record.showed && !record.seen) { right.appendChild(el("p", "app-small", "Nothing was written down for this record. See the note.")); }
    box.appendChild(add(pair, left, right));
    if (record.note) { box.appendChild(noteBox("Note", record.note)); }
    rows = [["Date", formatDate(record.date)], ["Screen reader", record.readerName + (record.reader ? ", " + record.reader : "") + (record.verbosity ? ", " + record.verbosity : "")], ["Input method", record.inputName],
      ["Browser", record.browser], ["Software", record.software], ["Where", record.source || "Not recorded"]];
    for (n = 0; n < rows.length; n += 1) { facts.appendChild(add(el("div"), el("dt", "", rows[n][0]), el("dd", "", rows[n][1]))); }
    box.appendChild(facts);
  }

  // One part of a record, with a label that says what kind of thing it is.
  // A table of text. A cell that is a pair of strings shows the first as
  // its main text and the second as a smaller line under it.
  function table(heads, rows, caption) {
    var node = el("table", "app-table"), head = el("tr"), body = el("tbody"), r, c, row, cell;
    // The caption names the table for a screen reader. The heading above
    // the table names it on screen.
    if (caption) { node.appendChild(el("caption", "app-hidden", caption)); }
    for (c = 0; c < heads.length; c += 1) { cell = el("th", "", heads[c]); cell.setAttribute("scope", "col"); head.appendChild(cell); }
    node.appendChild(add(el("thead"), head));
    for (r = 0; r < rows.length; r += 1) {
      row = el("tr");
      for (c = 0; c < rows[r].length; c += 1) {
        cell = el(c === 0 ? "th" : "td");
        if (c === 0) { cell.setAttribute("scope", "row"); }
        if (typeof rows[r][c] === "string") { cell.appendChild(document.createTextNode(rows[r][c])); }
        else { add(cell, document.createTextNode(rows[r][c][0]), rows[r][c][1] ? el("span", "app-table-line", rows[r][c][1]) : null); }
        row.appendChild(cell);
      }
      body.appendChild(row);
    }
    node.appendChild(body);
    return node;
  }

  // A note: a panel with an icon and a label, so that a note stands apart
  // from what was recorded and from the rest of the page.
  function noteBox(label, text) {
    var box = el("div", "app-note"), icon = el("span", "app-note-icon", "i");
    icon.setAttribute("aria-hidden", "true");
    return add(box, icon, el("p", "app-note-label", label), elRich("p", "app-note-text", text));
  }

  function said(text, label) {
    if (!text) { return null; }
    return add(el("div", "app-said"), el("p", "app-small", label), el("blockquote", "app-quote", text));
  }

  // The heading of a record that does not decide the result shown: the
  // software version, with the input or the device where that differs.
  function otherLabel(record, list) {
    var setup = findSetup(record.setup).setup, words = [setup.version], mode;
    mode = modeOf(record, list.filter(function (one) { return one.setup === record.setup && one.inputType === record.inputType; }));
    if (setup.summary === false) { words.unshift(setup.model); }
    if (record.inputType !== "remote") { words.unshift(record.inputName); }
    if (mode) { words.push(mode); }
    return words.join(", ");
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


  /* ---------- Device details ---------- */

  function deviceFacts(box) {
    var agent = navigator.userAgent, hbbtv = /HbbTV\/([\d.]+)/.exec(agent);
    var versions = { "1.2.1": "HbbTV 1.5", "1.3.1": "HbbTV 2.0", "1.4.1": "HbbTV 2.0.1", "1.5.1": "HbbTV 2.0.2", "1.6.1": "HbbTV 2.0.3", "1.7.1": "HbbTV 2.0.4" };
    var list = el("dl", "app-facts app-facts-two");
    var facts = [
      ["Detected platform", device ? deviceById(device).name : "Device not recognised"],
      ["User agent string", agent],
      ["Reported browser versions", brandsText()],
      ["Screen and viewport dimensions", "Screen " + window.screen.width + " by " + window.screen.height + ", viewport " + window.innerWidth + " by " + window.innerHeight],
      ["Detected HbbTV version", hbbtv ? hbbtv[1] + (versions[hbbtv[1]] ? ", which is " + versions[hbbtv[1]] : "") : "No HbbTV version reported in the user agent string"],
      ["Last remote control input", lastKey],
      ["Application build", buildLabel]
    ], i;
    add(box, el("h2", "app-h2", "Current device details"),
      el("p", "app-p", "Record these details with each result. A missing value does not show that a feature is unsupported."));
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
    if (!brands || !brands.length) { return "Not reported by the browser. Use the user agent string."; }
    for (i = 0; i < brands.length; i += 1) {
      // Browsers add a made-up brand, such as "Not A Brand", on purpose.
      if (!/not.?a.?brand/i.test(brands[i].brand)) { words.push(brands[i].brand + " " + brands[i].version); }
    }
    return words.length ? words.join(", ") : "Not reported by the browser. Use the user agent string.";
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
  // depends on. A detail that is not in app/platforms shows "Not recorded".
  function drawPlatforms() {
    var list = [], i;
    function partFor(tv) {
      return { label: tv.name, build: function (box) {
        var counts = tally(data.tests, tv.id), date = lastTested(tv.id), groups, wrap, block, facts, rows, n, j, all, g, head, used;
        var none = "Not recorded";
        // The details of the platform, in three groups.
        groups = [
          ["Device", [["Type", tv.kind || none], ["Model", tv.model || none]]],
          ["Software", [["Operating system", tv.os || none], ["Browser", tv.browser || none]]],
          ["Testing", [["Screen reader settings", tv.setup || none], ["Test environment", tv.where || none],
            ["Tests with results", counts.run + " of " + counts.all], ["Last tested", date ? formatDate(date) : "No tests run yet"]]]
        ];
        used = tv.inputs.filter(function (input) { return input.used; });
        if (used.length) { groups[0][1].push([used.length === 1 ? "Input method" : "Input methods", used.map(function (input) { return input.name + (input.model ? " (" + input.model + ")" : ""); }).join(", ")]); }
        if (tv.connected) { groups[0][1].push(["Connected to", tv.connected]); }
        if (tv.hbbtv) { groups[1][1].push(["HbbTV", tv.hbbtv]); }
        groups[1][1].push(["Screen reader", tv.readerVersion || tv.reader + ". The version is not recorded."]);
        box.appendChild(el("h2", "app-hidden", tv.name));
        wrap = el("div", "app-groups");
        for (n = 0; n < groups.length; n += 1) {
          block = el("div", "app-group");
          block.appendChild(el("h3", "app-group-name", groups[n][0]));
          facts = el("dl", "app-facts");
          rows = groups[n][1];
          for (j = 0; j < rows.length; j += 1) { facts.appendChild(add(el("div"), el("dt", "", rows[j][0]), el("dd", "", rows[j][1]))); }
          block.appendChild(facts);
          wrap.appendChild(block);
        }
        box.appendChild(wrap);
        // The accessibility settings of the platform, a group at a time.
        box.appendChild(el("h2", "app-h2", "Accessibility settings"));
        all = (data.settings || {})[tv.id];
        if (!all) {
          box.appendChild(el("p", "app-p", "The accessibility settings of this platform have not been recorded."));
          return;
        }
        box.appendChild(el("p", "app-small", "From: " + all.from + " The line under each name is the description shown on the TV. Select a setting to see whether an app can detect it, and the tests that use it."));
        // One line of column names for every group of settings.
        head = el("div", "app-cols app-cols-go");
        head.setAttribute("aria-hidden", "true");
        add(head, el("span", "", "Setting"), el("span", "app-cell app-cell-answer", "Can an app detect that it is on?"));
        box.appendChild(head);
        for (g = 0; g < all.groups.length; g += 1) {
          box.appendChild(el("h3", "app-set-group", all.groups[g].name));
          settingRows(box, tv.id, all.groups[g], g, true);
        }
      } };
    }
    add(main, pageTop(stack.length > 1 && stack[stack.length - 2].view === "results" ? "Results" : HOME_NAME, true), el("h1", "app-h1", "Platforms tested"),
      el("p", "app-p", "Each result applies to the platform and the software versions listed here. A software update can change a result."));
    for (i = 0; i < data.devices.length; i += 1) { list.push(partFor(data.devices[i])); }
    parts(list);
  }

  /* ---------- The accessibility settings of a platform ---------- */

  // Can an app find out that a setting is on? The result symbol and the
  // words for each answer in app/settings/<id>.json.
  var ANSWERS = {
    hbbtv: ["s", "Yes, through HbbTV 2.0.4"],
    older: ["p", "Yes, through the older HbbTV property"],
    query: ["s", "Yes, through a media query"],
    no: ["x", "Not detected"],
    none: ["o", "No known way to detect"],
    apart: ["o", "Does not apply to apps"],
    untested: ["u", "Not tested"]
  };

  function answer(setting) {
    var found = ANSWERS[setting.answer] || ANSWERS.untested, node = el("span", "app-chip");
    add(node, symbol(found[0]), document.createTextNode(found[1]), el("span", "app-hidden", ". "));
    return node;
  }

  // The rows for one group of settings: the name, the description shown
  // on the TV, and whether an app can detect that the setting is on.
  function settingRows(box, id, group, index, plain) {
    var rows = el("ul", "app-list"), head = el("div", "app-cols app-cols-go"), i, item, row, cell;
    // On a page that lists every group, the column names are shown once
    // above the groups, and the rows have a neutral surface.
    if (!plain) {
      head.setAttribute("aria-hidden", "true");
      add(head, el("span", "", group.settings.length + (group.settings.length === 1 ? " setting" : " settings")),
        el("span", "app-cell app-cell-answer", "Can an app detect that it is on?"));
      box.appendChild(head);
    }
    for (i = 0; i < group.settings.length; i += 1) {
      item = el("li");
      row = button(plain ? "app-row app-row-plain" : "app-row", null, "setting-" + index + "-" + i, (function (place) {
        return function () { go("setting", { device: id, group: index, place: place }); };
      }(i)));
      cell = el("span", "app-cell app-cell-answer");
      add(cell, el("span", "app-hidden", "Can an app detect that it is on? "), answer(group.settings[i]));
      add(row, add(el("span", "app-row-main"),
        add(el("span", "app-row-name", group.settings[i].name), el("span", "app-hidden", ".")),
        add(el("span", "app-row-line", group.settings[i].says || "The description shown on the TV has not been recorded."), el("span", "app-hidden", " "))),
        cell, arrow());
      item.appendChild(row);
      rows.appendChild(item);
    }
    box.appendChild(rows);
  }

  // The settings, on every platform, that name a test in "tests".
  function settingsFor(slug) {
    var found = [], d, g, s, all;
    for (d = 0; d < data.devices.length; d += 1) {
      all = (data.settings || {})[data.devices[d].id];
      if (!all) { continue; }
      for (g = 0; g < all.groups.length; g += 1) {
        for (s = 0; s < all.groups[g].settings.length; s += 1) {
          if ((all.groups[g].settings[s].tests || []).indexOf(slug) !== -1) {
            found.push({ tv: data.devices[d], group: g, place: s, groupName: all.groups[g].name, setting: all.groups[g].settings[s] });
          }
        }
      }
    }
    return found;
  }

  // The line on a test that names the TV setting it depends on.
  function settingLine(test) {
    var found = settingsFor(test.slug), line = el("p", "app-small app-method"), words = [], i;
    if (!found.length) { return document.createTextNode(""); }
    for (i = 0; i < found.length; i += 1) {
      words.push(found[i].tv.name + ": \u201c" + found[i].setting.name + "\u201d, under \u201c" + found[i].groupName + "\u201d in the Accessibility menu.");
    }
    line.appendChild(el("strong", "", found.length === 1 ? "TV setting for this test: " : "TV settings for this test: "));
    line.appendChild(document.createTextNode(words.join(" ")));
    return line;
  }

  function drawSettings(id) {
    var tv = deviceById(id), all = (data.settings || {})[id], list = [], g;
    function groupPart(group, index) {
      return { label: group.name, build: function (box) { settingRows(box, id, group, index); } };
    }
    add(main, pageTop("Results, " + tv.name, true), el("h1", "app-h1", "Accessibility settings: " + tv.name));
    if (!all) {
      main.appendChild(el("p", "app-p", "The accessibility settings of this platform have not been recorded."));
      return;
    }
    main.appendChild(el("p", "app-small", "From: " + all.from + " The line under each name is the description shown on the TV."));
    for (g = 0; g < all.groups.length; g += 1) { list.push(groupPart(all.groups[g], g)); }
    parts(list);
  }

  function drawSetting(param) {
    var tv = deviceById(param.device), group = data.settings[param.device].groups[param.group], setting = group.settings[param.place];
    var tests = setting.tests || [], facts, row, rows, i;
    add(main, pageTop("Accessibility settings: " + tv.name + ", " + group.name.toLowerCase(), true), el("h1", "app-h1", setting.name));
    // First: whether an app can detect the setting, and what was observed.
    main.appendChild(el("h2", "app-h2", "Can an app detect that it is on?"));
    main.appendChild(add(el("p", "app-status"), answer(setting)));
    if (setting.observed) { main.appendChild(elRich("p", "app-p app-measure", setting.observed)); }
    if (setting.answer === "none") { main.appendChild(el("p", "app-p app-measure", "HbbTV 2.0.4 does not cover this setting, and no media query exists for it.")); }
    if (setting.answer === "apart") { main.appendChild(el("p", "app-p app-measure", "This setting affects the TV and its remote control only. It does not apply to apps.")); }

    main.appendChild(el("h2", "app-h2", "Description shown on the TV"));
    main.appendChild(setting.says ? el("blockquote", "app-quote", setting.says) : el("p", "app-p", "The description shown on the TV has not been recorded."));

    // The values the setting can have, and the value used in the tests.
    if (setting.parts) {
      main.appendChild(el("h2", "app-h2", "Options"));
      rows = [];
      for (i = 0; i < setting.parts.length; i += 1) {
        rows.push([[setting.parts[i].name, setting.parts[i].says], setting.parts[i].options || "Not recorded", setting.parts[i].used || "Not recorded"]);
      }
      main.appendChild(table(["Setting", "Available options", "Used during testing"], rows, "The options of " + setting.name + ", and the value used during testing"));
      if (setting.used) { main.appendChild(elRich("p", "app-small", setting.used)); }
    } else if (setting.options || setting.used) {
      main.appendChild(el("h2", "app-h2", "Options"));
      facts = el("dl", "app-facts");
      if (setting.options) { facts.appendChild(add(el("div"), el("dt", "", "Available options"), el("dd", "", setting.options))); }
      if (setting.used) { facts.appendChild(add(el("div"), el("dt", "", "Used during testing"), elRich("dd", "", setting.used))); }
      main.appendChild(facts);
    }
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
    // A part of About: a heading, then blocks in two columns. A block is
    // ["h", words] for a small heading, ["p", words], ["strong", words],
    // ["ul", items] or ["ol", items]. Words can hold `code`.
    function cols(box, heading, blocks) {
      var wrap = el("div", "app-two"), i, j, list;
      box.appendChild(el("h2", "app-h2", heading));
      for (i = 0; i < blocks.length; i += 1) {
        if (blocks[i][0] === "h") {
          wrap.appendChild(el("h3", "app-h3", blocks[i][1]));
        } else if (blocks[i][0] === "p") {
          wrap.appendChild(elRich("p", "app-p", blocks[i][1]));
        } else if (blocks[i][0] === "strong") {
          wrap.appendChild(add(el("p", "app-p"), el("strong", "", blocks[i][1])));
        } else {
          list = el(blocks[i][0], blocks[i][0] === "ol" ? "app-steps" : "app-bullets");
          for (j = 0; j < blocks[i][1].length; j += 1) { list.appendChild(elRich("li", "", blocks[i][1][j])); }
          wrap.appendChild(list);
        }
      }
      box.appendChild(wrap);
      return wrap;
    }
    // About is the documentation of the app: a contents menu in groups on
    // the left, and one topic to read on the right. The topic on show is
    // marked in the menu. The reading pane takes focus as a whole, so
    // that the Up and Down buttons can scroll a topic that has nothing
    // to select in it.
    function docs(list) {
      var groups = [["About the tests", [0, 1, 2]], ["Running tests", [3, 4, 5]], ["Understanding results", [6, 8, 9, 7]], ["Device information", [10]]];
      var wrap = el("div", "app-doc"), toc = el("nav", "app-toc"), pane = el("div", "app-doc-pane"), buttons = [], g, n, at;
      function show(index) {
        var k;
        top().part = index;
        while (pane.firstChild) { pane.removeChild(pane.firstChild); }
        list[index].build(pane);
        pane.setAttribute("aria-label", list[index].label);
        for (k = 0; k < buttons.length; k += 1) {
          if (!buttons[k]) { continue; }
          buttons[k].className = k === index ? "app-toc-item is-selected" : "app-toc-item";
          buttons[k].lastChild.textContent = k === index ? ", selected" : "";
          if (k === index) { buttons[k].setAttribute("data-first", ""); } else { buttons[k].removeAttribute("data-first"); }
        }
        window.scrollTo(0, 0);
      }
      function opener(index) { return function () { show(index); }; }
      toc.setAttribute("aria-label", "About these tests, contents");
      pane.setAttribute("tabindex", "0");
      pane.setAttribute("role", "region");
      for (g = 0; g < groups.length; g += 1) {
        toc.appendChild(el("p", "app-toc-group", groups[g][0]));
        for (n = 0; n < groups[g][1].length; n += 1) {
          at = groups[g][1][n];
          if (!list[at]) { continue; }
          buttons[at] = button("app-toc-item", list[at].label, "toc-" + at, opener(at));
          buttons[at].appendChild(el("span", "app-hidden", ""));
          toc.appendChild(buttons[at]);
        }
      }
      main.appendChild(add(wrap, toc, pane));
      show(top().part && top().part < list.length ? top().part : 0);
    }
    add(main, pageTop(HOME_NAME, true), el("h1", "app-h1", "About these tests"));
    docs([
      { label: "Overview", build: function (box) {
        cols(box, "Why these tests exist", [
          ["p", "Accessibility support varies across TVs and streaming devices. A technique that works on one device may behave differently on another."],
          ["p", "These tests help product teams understand which web accessibility features and techniques work on each platform tested, and where a different approach may be needed."],
          ["h", "What the tests cover"],
          ["p", "They cover screen reader behaviour, remote control interaction and access to device accessibility settings. Each test relates to one or more viewer needs, which helps teams see how technical support may affect the experience of using a TV app."],
          ["h", "The relationship with BBC iPlayer"],
          ["p", "BBC iPlayer on a TV is a web app, so the tests use web technologies. They examine the environment that iPlayer runs in. They do not assess iPlayer's own interface."],
          ["h", "Methodology"],
          ["p", "The format is adapted from Steve Faulkner's HTML5 accessibility tests (html5accessibility.com). The test cases, the link to viewer needs and the focus on TV platforms were added for this project."]
        ]);
      } },
      { label: "Test environment", build: function (box) {
        cols(box, "Where and how the tests were run", [
          ["h", "Where were the tests run?"],
          ["p", "The test pages were run inside BBC iPlayer on physical devices in a home. Platform details, under Results, lists each model and its software versions."],
          ["h", "How were the tests delivered?"],
          ["p", "HbbTV (Hybrid Broadcast Broadband TV) is a standard that lets broadcasters run web apps on a TV. An HbbTV app is normally started from signalling carried with a broadcast channel. On the Samsung TV, the test pages were opened from inside iPlayer, where the TV's HbbTV interfaces were available to them."],
          ["p", "On Fire TV and Google TV, the test pages ran in the embedded web view that iPlayer uses, which does not use HbbTV."],
          ["h", "Why does the environment matter?"],
          ["p", "A result reflects the combination of hardware, operating system, browser or web runtime, screen reader and settings used. A device's separate web browser app can be a different runtime, so it is not a substitute."]
        ]);
      } },
      { label: "Features tested", build: function (box) {
        var wrap = cols(box, "Features tested", [
          ["ul", [
            "HTML structure, semantics and text alternatives",
            "WAI-ARIA roles, states and properties",
            "Live regions and hidden content",
            "Focus management and navigation",
            "Remote control interaction",
            "Forms and interactive controls",
            "Media playback, captions and autoplay",
            "Display and motion preferences",
            "Device accessibility settings through HbbTV"
          ]],
          ["p", "Not every feature tested is a formal requirement for every platform."],
          ["p", "Most tests cover a feature of a web standard, such as the `<button>` element or `aria-label`. Some cover information the device exposes to an app, such as whether subtitles are on."],
          ["p", "The “Custom techniques” tests cover behaviour an app builds with its own script, such as adding a row's name to an item's accessible name when it takes focus."],
          ["p", "A custom technique that works shows the approach is viable on that platform. It does not establish conformance with a standard."]
        ]);
        wrap.className += " app-two-tight";
      } },
      { label: "How to run a test", build: function (box) {
        cols(box, "Checking accessibility support", [
          ["h", "Before you start"],
          ["p", "Open this app on the device, turn on the screen reader and select a test. Focus starts on Back, so move down into the test case."],
          ["h", "Step 1. Check browser support"],
          ["p", "Where possible, the test uses JavaScript to check whether the browser recognises a feature. This gives an initial indication of support. It cannot establish whether a screen reader announces the information or whether a viewer can use the feature. JavaScript cannot detect support for most WAI-ARIA attributes, so those tests have no check."],
          ["h", "Step 2. Run the test cases"],
          ["p", "Each test case gives a starting condition (Given), an action (When) and the expected result (Then, And). Depending on the test, you listen to the screen reader, use the remote, change a device setting or read what the test displays."],
          ["strong", "Always run the test cases, even when the browser check reports no support or is unavailable."],
          ["h", "Recording a result"],
          ["p", "Record the result with the exact words announced, the screen reader settings and the Device details."]
        ]);
      } },
      { label: "Focus and navigation", build: function (box) {
        cols(box, "Keyboard and screen reader focus", [
          ["h", "Keyboard focus"],
          ["p", "Keyboard focus marks the element that receives input from the remote, usually a control such as a button or link. The browser or the app's own script moves it."],
          ["h", "Screen reader focus"],
          ["p", "Some screen readers can also move through content that cannot take keyboard focus, such as headings and images."],
          ["h", "Differences observed during testing"],
          ["ul", [
            "On the Samsung TV tested, Voice Guide announced only the element with keyboard focus.",
            "On Fire TV, VoiceView in standard mode moved only to focusable elements. Review Mode, used for a few tests, also moved to other content.",
            "On Google TV, TalkBack also moved to content that cannot take keyboard focus.",
            "Audio Guidance on LG has not been tested."
          ]],
          ["p", "Where the screen reader followed keyboard focus only, headings and images were not announced by themselves."]
        ]);
      } },
      { label: "Settings used", build: function (box) {
        var blocks = [["p", "Screen reader settings can affect what viewers hear. These configurations were used during testing. They document the test conditions and are not recommended settings for viewers."]], i;
        for (i = 0; i < data.devices.length; i += 1) {
          blocks.push(["h", data.devices[i].name + ", " + data.devices[i].reader]);
          blocks.push(["ul", data.devices[i].setupItems || [data.devices[i].setup || "Settings not recorded"]]);
        }
        cols(box, "Screen reader settings used", blocks);
      } },
      { label: "Interpreting results", build: function (box) {
        cols(box, "What the results mean", [
          ["h", "What does a result tell you?"],
          ["p", "A result records the behaviour observed under specific test conditions: the device, its software version, the browser or web runtime, the screen reader and its settings."],
          ["h", "Where do expected results come from?"],
          ["p", "Expected results are informed by the relevant specifications, such as HTML, WAI-ARIA, CSS and HbbTV, and by the purpose of each test. Specifications define roles, names and states. They generally do not prescribe the exact words a screen reader announces, so the detailed expectations in a test case are set by the test author."],
          ["h", "What does a result say about the viewer experience?"],
          ["p", "A supported technique gives product teams evidence that it can work under the conditions tested. Whether it meets a viewer's needs also depends on how it is implemented and how it works alongside the rest of the experience. Testing with disabled viewers helps establish this."],
          ["p", "For example, a screen reader announcing the state of an audio description control is evidence about one part of the experience. It does not establish whether viewers can find audio-described programmes, locate the control or turn audio description on."]
        ]);
      } },
      { label: "Limitations", build: function (box) {
        cols(box, "What the results cannot establish", [
          ["p", "By themselves, the results cannot establish:"],
          ["ul", [
            "the accessibility of an entire product",
            "whether a viewer need has been met",
            "which component of the platform caused an unexpected behaviour",
            "whether the same behaviour occurs on other devices or software versions",
            "overall conformance with an accessibility standard"
          ]],
          ["h", "The example app"],
          ["p", "The example app “What good looks like” complements these tests. Each test isolates one technique. The example app combines techniques in a prototype TV app, to show how they can work together to meet viewer needs."]
        ]);
      } },
      { label: "Result definitions", build: function (box) {
        var list = el("ul", "app-plain"), order = ["s", "n", "p", "x", "o", "h", "u"], i, item, wrap = el("div", "app-two");
        var meanings = {
          s: ". The expected result was heard or seen in full.",
          n: ". The required behaviour was heard or seen, with something to note, such as a long pause or an unmet “should” line. A “should” line describes helpful behaviour that is not essential.",
          p: ". Only part of the required behaviour was heard or seen.",
          x: ". The required behaviour was not heard or seen.",
          o: ". The TV has no setting that is clearly this feature, so the test case cannot show whether an app can detect it.",
          h: ". The test case needs HbbTV, which the platform does not use.",
          u: ". No result has been recorded."
        };
        box.appendChild(el("h2", "app-h2", "Result definitions"));
        for (i = 0; i < order.length; i += 1) {
          item = el("li");
          add(item, symbol(order[i]), el("strong", "", WORDS[order[i]]), document.createTextNode(meanings[order[i]]));
          list.appendChild(item);
        }
        wrap.appendChild(list);
        wrap.appendChild(el("h3", "app-h3", "Labels on summary pages"));
        wrap.appendChild(el("p", "app-p", "A tester records one of the first six results for each test case. On summary pages, “Not available” covers both “No setting” and “No HbbTV”, and “Supported” includes “Supported, with a note”. “Supported so far” is shown, not recorded, when the test cases run are supported and others remain."));
        wrap.appendChild(el("p", "app-p", "The result shown for a test comes from the newest software version on which every test case has been run with a remote. Results from different software versions or input methods are never combined. The others are listed in “Recorded observations”."));
        box.appendChild(wrap);
      } },
      { label: "Scoring", build: function (box) {
        cols(box, "How results are calculated", [
          ["h", "Overall test results"],
          ["p", "Each test case has its own result. The overall result for a test is the lowest result among its cases, in this order: Not supported, Partly supported, Supported with a note, Supported. If two cases are supported and a third is partly supported, the overall result is Partly supported."],
          ["p", "Cases not yet run are left out. So are cases recorded as “No setting” or “No HbbTV”, unless no other case has a result."],
          ["h", "Control cases"],
          ["p", "A control case checks that something is not announced when it should not be, such as a link that is not the current page in the `aria-current` test. A platform that ignored the attribute would pass a control case, so the app shows its result but leaves it out of the overall result."],
          ["h", "Incomplete testing"],
          ["p", "“Supported so far (1 of 2 run)” gives the support observed and the number of test cases run, leaving out control cases. The result can change as testing continues. Summaries and comparisons count a test under its current result."]
        ]);
      } },
      { label: "Device details", build: deviceFacts }
    ]);
  }

  /* ---------- Load latest version ---------- */

  // Fetches this page again and, if its build label is newer, writes the
  // new page into the document that is already open. The address does not
  // change and the page is not reloaded: both have caused trouble inside
  // BBC iPlayer on a Samsung television. Where the viewer was is kept.
  function loadLatest() {
    var pressed = this;
    setWords(pressed, "Checking for a new version");
    get(window.location.pathname + "?t=" + new Date().getTime(), function (text) {
      var found = /id="build-label">([^<]*)</.exec(text || ""), id;
      if (!found) { setWords(pressed, "The update check failed. Try again."); return; }
      if (found[1] === buildLabel) { setWords(pressed, "You have the latest build: " + buildLabel); return; }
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
  var menuFocus = false, menuPointer = false, menuTip = null;
  function menuClass() {
    menu.className = menuFocus ? "is-open" : "";
    if (menuFocus || !menuPointer) { hideTip(); }
  }
  // Under a mouse pointer the menu stays closed, so that it does not
  // cover the page. A label beside the icon gives the name of the item.
  // The label is for sight only: the name is already in the button.
  function showTip(node) {
    var box;
    if (menuFocus || !node) { hideTip(); return; }
    if (!menuTip) {
      menuTip = el("div", "app-tip");
      menuTip.setAttribute("aria-hidden", "true");
      document.body.appendChild(menuTip);
    }
    box = node.getBoundingClientRect();
    menuTip.textContent = node.textContent.replace(/\s+/g, " ").replace(/^\s|\s$/g, "");
    menuTip.style.top = Math.round(box.top + box.height / 2) + "px";
    menuTip.style.left = Math.round(menu.getBoundingClientRect().right + 6) + "px";
    menuTip.style.display = "block";
  }
  function hideTip() { if (menuTip) { menuTip.style.display = "none"; } }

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

  // The first item in the test cases that can take focus.
  function firstInCases() {
    var all = main.querySelectorAll(".app-cases button, .app-cases a[href], .app-cases [tabindex=\"0\"], .app-cases input, .app-cases select, .app-cases textarea, .app-cases video[controls]"), n;
    for (n = 0; n < all.length; n += 1) {
      if (!all[n].disabled && all[n].offsetParent !== null && !isInert(all[n]) && window.getComputedStyle(all[n]).visibility !== "hidden") { return all[n]; }
    }
    return null;
  }

  function onKey(event) {
    var code = keyNumber(event), active = document.activeElement, buttons, i, at = -1, open, box;
    lastKey = String(code);

    // Left from the reading pane of About goes to the topic on show in
    // the contents menu, not to the topic nearest in line.
    if (active && code === 37 && String(active.className).indexOf("app-doc-pane") !== -1) {
      i = main.querySelector(".app-toc-item.is-selected");
      if (i) { event.preventDefault(); event.stopPropagation(); i.focus(); return; }
    }

    // In the reading pane of About, Up and Down scroll the topic. At the
    // top or the foot, the press is left to move focus.
    if (active && (code === 38 || code === 40) && String(active.className).indexOf("app-doc-pane") !== -1) {
      i = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
      at = window.pageYOffset || document.documentElement.scrollTop || 0;
      if ((code === 40 && at < i - 2) || (code === 38 && at > 0)) {
        event.preventDefault(); event.stopPropagation();
        window.scrollBy(0, (code === 40 ? 1 : -1) * Math.round(window.innerHeight / 2));
        return;
      }
      at = -1;
    }

    // On "Recorded observations", nothing under the test case buttons takes
    // focus. From them, Down scrolls the records, and Up scrolls back
    // before it moves focus.
    if (active && (code === 38 || code === 40) && String(active.getAttribute("data-key")).indexOf("heard-case-") === 0) {
      i = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
      at = window.pageYOffset || document.documentElement.scrollTop || 0;
      if ((code === 40 && at < i - 2) || (code === 38 && at > 0)) {
        event.preventDefault(); event.stopPropagation();
        window.scrollBy(0, (code === 40 ? 1 : -1) * Math.round(window.innerHeight / 2));
        return;
      }
      at = -1;
    }

    // On a test, Down from Back goes to the first item in the test cases.
    // The arrow script moves only to an item that is straight below, and
    // an item that is set in from the left edge would be passed over.
    if (code === 40 && active && active.getAttribute("data-key") === "back" && top() && top().view === "test") {
      box = firstInCases();
      if (box) {
        event.preventDefault(); event.stopPropagation();
        box.focus();
        return;
      }
    }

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

    readSetups();

    for (i = 0; i < buttons.length; i += 1) {
      if (buttons[i].getAttribute("data-view")) {
        buttons[i].addEventListener("click", function () { goTop(this.getAttribute("data-view")); });
      }
    }
    document.getElementById("app-latest").addEventListener("click", loadLatest);

    // The menu shows icons until focus is inside it.
    menu.addEventListener("focusin", function () { menuFocus = true; menuClass(); });
    menu.addEventListener("focusout", function () { menuFocus = false; menuClass(); });
    menu.addEventListener("mousemove", function (event) {
      var node = event.target;
      while (node && node !== menu && node.tagName !== "BUTTON") { node = node.parentNode; }
      menuPointer = true;
      showTip(node && node.tagName === "BUTTON" ? node : null);
    });
    menu.addEventListener("mouseleave", function () { menuPointer = false; hideTip(); });
    // A remote button ends the pointer's hold on the menu.
    document.addEventListener("keydown", function () { if (menuPointer) { menuPointer = false; hideTip(); } }, true);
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
    if (!text) { main.appendChild(el("p", "app-p", "The tests could not be loaded.")); return; }
    data = JSON.parse(text);
    sortSetups();
    function one(slug) {
      waiting += 1;
      get("../" + slug + "/results.json" + stamp, function (body) {
        if (body) { readRecords(slug, JSON.parse(body)); }
        waiting -= 1;
        if (!waiting) { start(); }
      });
    }
    for (i = 0; i < data.tests.length; i += 1) { if (data.tests[i].results) { one(data.tests[i].slug); } }
    if (!waiting) { start(); }
  });
}());
