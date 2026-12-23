/*
 * Builds app/tests.json, the list of tests the app reads, from the test.md
 * file in each test's folder.
 *
 * To add a test: make a folder, put the test page in it as index.html, and
 * add a test.md beside it. This script does the rest. It runs by itself on
 * GitHub when a change is pushed, and can be run by hand:
 *
 *   node tools/build-tests.js            rebuild the list
 *   node tools/build-tests.js --stamp    rebuild, and give the app a new
 *                                        build label so televisions load it
 *
 * It needs Node and nothing else. Nothing here names a repository or an
 * account, so it works wherever the repository lives.
 */
"use strict";

var fs = require("fs");
var path = require("path");

var root = path.join(__dirname, "..");
var problems = [];

var INPUT_TYPES = ["remote", "keyboard", "switch"];
var RESULTS = ["s", "n", "p", "x", "u", "o", "h"];
var READER_STATES = ["on", "off", "on and off"];

// The part of test.md between the two --- lines: "key: value" on each line.
// A value in square brackets is a list.
function readFront(text, folder) {
  var match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/.exec(text);
  var front = {}, lines, i, parts, key, value;
  if (!match) { problems.push(folder + "/test.md does not start with a --- block."); return null; }
  lines = match[1].split(/\r?\n/);
  for (i = 0; i < lines.length; i += 1) {
    if (!lines[i].trim()) { continue; }
    parts = /^([a-z_]+):\s*(.*)$/.exec(lines[i]);
    if (!parts) { problems.push(folder + "/test.md: cannot read the line \"" + lines[i] + "\"."); continue; }
    key = parts[1];
    value = parts[2].trim();
    if (/^\[.*\]$/.test(value)) {
      value = value.slice(1, -1).split(",").map(function (item) { return item.trim(); }).filter(Boolean);
    }
    front[key] = value;
  }
  return { front: front, body: match[2] };
}

// The rest of test.md: a "## " heading for each test case, then its
// Given, When, Then lines as a list. A "Code:" line under the heading
// names, between backticks, the pieces of the code that this test case is
// about; "Show code" marks the lines that hold them.
function readCases(body) {
  var cases = [], current = null;
  body.split(/\r?\n/).forEach(function (line) {
    var heading = /^##\s+(.*)$/.exec(line), step = /^[-*]\s+(.*)$/.exec(line), code = /^Code:\s*(.*)$/.exec(line), found;
    if (heading) {
      current = { title: heading[1].trim(), steps: [] };
      cases.push(current);
    } else if (/^Control:\s*yes\s*$/i.test(line) && current) {
      // A check that nothing more is said. It does not count in the result.
      current.control = true;
    } else if (code && current) {
      found = code[1].match(/`[^`]+`/g) || [];
      current.marks = (current.marks || []).concat(found.map(function (item) { return item.slice(1, -1); }));
    } else if (step && current) {
      current.steps.push(step[1].trim());
    }
  });
  return cases;
}

// The platforms, from app/platforms/<id>.json, in the order that
// "platforms" in app/config.json gives. Each has its remotes and other
// inputs, and its set-ups: a device with one version of its software.
function readPlatforms(config) {
  return config.platforms.map(function (id) {
    var name = "app/platforms/" + id + ".json", file = path.join(root, name), platform, seen = {};
    if (!fs.existsSync(file)) { problems.push("app/config.json names the platform " + id + ", but there is no " + name + "."); return null; }
    platform = JSON.parse(fs.readFileSync(file, "utf8"));
    if (platform.id !== id) { problems.push(name + ": id must be " + id + "."); }
    ["name", "reader"].forEach(function (key) { if (!platform[key]) { problems.push(name + " has no \"" + key + "\"."); } });
    platform.inputs = platform.inputs || [];
    platform.setups = platform.setups || [];
    platform.inputs.forEach(function (input) {
      if (INPUT_TYPES.indexOf(input.type) === -1) { problems.push(name + ": the input " + input.id + " must have the type " + INPUT_TYPES.join(", ") + "."); }
      if (seen["input " + input.id]) { problems.push(name + " has two inputs with the id " + input.id + "."); }
      seen["input " + input.id] = true;
    });
    platform.setups.forEach(function (setup) {
      if (!setup.id || !isDate(setup.firstTested)) { problems.push(name + ": each set-up needs an id, and a firstTested date such as 2026-12-23."); }
      if (!setup.record || !setup.record.software || !setup.record.browser) { problems.push(name + ": the set-up " + setup.id + " needs a record with software and browser."); }
      if (!setup.version) { problems.push(name + ": the set-up " + setup.id + " needs a version, such as Tizen 10.0."); }
      if (setup.summary !== false) {
        if (seen["version " + setup.version]) { problems.push(name + " has two set-ups with the version " + setup.version + "."); }
        seen["version " + setup.version] = true;
      }
      if (seen["setup " + setup.id]) { problems.push(name + " has two set-ups with the id " + setup.id + "."); }
      seen["setup " + setup.id] = true;
    });
    return platform;
  }).filter(Boolean);
}

function isDate(text) { return /^\d{4}-\d{2}-\d{2}$/.test(text || "") && !isNaN(Date.parse(text)); }

// Checks each record of a test: that its set-up and input exist, and that
// its test case, result and date can be used.
function checkResults(folder, caseCount, platforms) {
  var name = folder + "/results.json", results = JSON.parse(fs.readFileSync(path.join(root, name), "utf8"));
  function platformOf(id) {
    return platforms.filter(function (platform) { return platform.setups.some(function (setup) { return setup.id === id; }); })[0];
  }
  results.records.forEach(function (record, index) {
    var where = name + ", record " + (index + 1), platform = platformOf(record.setup), inputs = [].concat(record.input || []), types = [];
    if (!platform) { problems.push(where + ": the set-up \"" + record.setup + "\" is not in app/platforms."); return; }
    if (!inputs.length) { problems.push(where + " has no input."); }
    inputs.forEach(function (id) {
      var input = platform.inputs.filter(function (item) { return item.id === id; })[0];
      if (!input) { problems.push(where + ": the input \"" + id + "\" is not in app/platforms/" + platform.id + ".json."); return; }
      if (types.indexOf(input.type) === -1) { types.push(input.type); }
    });
    if (types.length > 1) { problems.push(where + ": use one record for each type of input."); }
    if (!(record.case >= 1 && record.case <= caseCount)) { problems.push(where + ": test.md has no test case " + record.case + "."); }
    if (RESULTS.indexOf(record.result) === -1) { problems.push(where + ": the result must be one of " + RESULTS.join(", ") + "."); }
    if (!isDate(record.date)) { problems.push(where + ": the date must be like 2026-12-23."); }
    if (record.reader && READER_STATES.indexOf(record.reader) === -1) { problems.push(where + ": reader must be one of " + READER_STATES.join(", ") + "."); }
    ["device", "software", "browser"].forEach(function (key) {
      if (record[key]) { problems.push(where + ": \"" + key + "\" now comes from the set-up. Remove it."); }
    });
  });
  ["summary", "brief"].forEach(function (key) {
    Object.keys(results[key] || {}).forEach(function (id) {
      if (!platformOf(id)) { problems.push(name + ": " + key + " names the set-up \"" + id + "\", which is not in app/platforms."); }
    });
  });
}

function build() {
  var config = JSON.parse(fs.readFileSync(path.join(root, "app", "config.json"), "utf8"));
  var platforms = readPlatforms(config);
  var needIds = config.needs.map(function (need) { return need.id; });
  var kinds = ["listen", "look", "setting", "report"];
  var tests = [], techniques = {};

  fs.readdirSync(root).sort().forEach(function (folder) {
    var file = path.join(root, folder, "test.md"), read, front, needs, test;
    if (!fs.existsSync(file)) { return; }
    if (!fs.existsSync(path.join(root, folder, "index.html"))) { problems.push(folder + " has a test.md but no index.html."); return; }
    read = readFront(fs.readFileSync(file, "utf8"), folder);
    if (!read) { return; }
    front = read.front;
    ["name", "line", "needs", "technique", "kind"].forEach(function (key) {
      if (!front[key] || !front[key].length) { problems.push(folder + "/test.md has no \"" + key + "\"."); }
    });
    needs = [].concat(front.needs || []).map(Number);
    needs.forEach(function (id) {
      if (needIds.indexOf(id) === -1) { problems.push(folder + "/test.md names user need " + id + ", which is not in app/config.json."); }
    });
    // A browser check asks the browser a question that it can answer. There
    // is no check for an event: a browser can send an event and have no
    // property named for it, so such a check gives wrong answers.
    [].concat(front.browser_check && front.browser_check !== "none" ? front.browser_check : []).forEach(function (check) {
      if (!/^(element|inputType|idl|api|mediaQuery|selector|canPlay) \S+( on \S+)?$/.test(check)) {
        problems.push(folder + "/test.md: the browser check \"" + check + "\" is not one of element, inputType, idl, api, mediaQuery, selector or canPlay.");
      }
    });
    if (front.kind && kinds.indexOf(front.kind) === -1) { problems.push(folder + "/test.md: kind must be one of " + kinds.join(", ") + "."); }
    test = {
      slug: folder,
      name: front.name,
      line: front.line,
      need: needs[0],
      also: needs.slice(1),
      cat: front.technique,
      kind: front.kind,
      checks: front.browser_check && front.browser_check !== "none" ? [].concat(front.browser_check) : [],
      cases: readCases(read.body)
    };
    if (front.tested) { test.tested = front.tested; }
    if (front.method) { test.method = front.method; }
    // What HbbTV says about the feature in the test, and a line of text
    // with the version and the clause. "every": every television with
    // HbbTV must do it. "feature": a television that has the feature, such
    // as a screen reader, must do it. "recommended": HbbTV recommends it.
    // A test with no link to HbbTV has neither line.
    if (front.hbbtv) {
      if (["every", "feature", "recommended"].indexOf(front.hbbtv) === -1) { problems.push(folder + "/test.md: hbbtv must be every, feature or recommended."); }
      if (!front.hbbtv_text) { problems.push(folder + "/test.md: a test with hbbtv needs hbbtv_text."); }
      test.hbbtv = front.hbbtv;
      test.hbbtvText = front.hbbtv_text;
    } else if (front.hbbtv_text) {
      // A test that HbbTV does not specify can still say what HbbTV says
      // near it. It stays in the group "Not specified by HbbTV".
      test.hbbtvText = front.hbbtv_text;
    }
    if (front.depends_on && front.depends_on !== "none") { test.depends = [].concat(front.depends_on); }
    // Tests about a like technique. The app shows a button for each.
    if (front.related && front.related !== "none") { test.related = [].concat(front.related); }
    // The app's own arrow-button script stays off inside this test case,
    // as it is on the test's own page.
    if (front.arrow_script === "off") { test.arrows = false; }
    // The app adds no focus style of its own inside this test case.
    if (front.app_focus_style === "off") { test.plainFocus = true; }
    if (fs.existsSync(path.join(root, folder, "results.json"))) {
      test.results = true;
      checkResults(folder, test.cases.length, platforms);
    }
    techniques[front.technique] = true;
    tests.push(test);
  });

  tests.forEach(function (test) {
    (test.depends || []).forEach(function (other) {
      if (!tests.some(function (item) { return item.slug === other; })) { problems.push(test.slug + "/test.md depends on \"" + other + "\", which is not a test."); }
    });
  });

  tests.forEach(function (test) {
    (test.related || []).forEach(function (other) {
      if (!tests.some(function (item) { return item.slug === other; })) { problems.push(test.slug + "/test.md has the related test \"" + other + "\", which is not a test."); }
      if (other === test.slug) { problems.push(test.slug + "/test.md names itself as a related test."); }
    });
  });

  if (problems.length) {
    console.error("The list was not built:\n- " + problems.join("\n- "));
    process.exit(1);
  }

  // By name, from its first letter: a name can start with a backtick or "<".
  tests.sort(function (a, b) {
    var x = a.name.replace(/^[^a-z0-9]+/i, "").toLowerCase(), y = b.name.replace(/^[^a-z0-9]+/i, "").toLowerCase();
    return x < y ? -1 : (x > y ? 1 : 0);
  });
  // The accessibility settings of each platform, from app/settings/<id>.json,
  // where <id> is the id of the platform.
  var settings = {}, settingsDir = path.join(root, "app", "settings");
  var slugs = tests.map(function (test) { return test.slug; });
  platforms.forEach(function (tv) {
    var file = path.join(settingsDir, tv.id + ".json");
    if (!fs.existsSync(file)) { return; }
    settings[tv.id] = JSON.parse(fs.readFileSync(file, "utf8"));
    settings[tv.id].groups.forEach(function (group) {
      group.settings.forEach(function (setting) {
        (setting.tests || []).forEach(function (slug) {
          if (slugs.indexOf(slug) === -1) { throw new Error("app/settings/" + tv.id + ".json names the test " + slug + ", which does not exist."); }
        });
      });
    });
  });
  // One summary for each category, from "categories" in app/config.json.
  var catSummaries = {};
  (config.categories || []).forEach(function (cat) { catSummaries[cat.name] = cat.summary; });
  Object.keys(techniques).forEach(function (name) {
    if (!catSummaries[name]) { throw new Error("app/config.json has no summary for the category " + name + "."); }
  });
  fs.writeFileSync(path.join(root, "app", "tests.json"), JSON.stringify({
    devices: platforms,
    settings: settings,
    cats: Object.keys(techniques).sort(),
    catSummaries: catSummaries,
    hbbtvSource: config.hbbtvSource || null,
    needs: config.needs,
    tests: tests
  }, null, 1) + "\n");
  console.log("Built app/tests.json with " + tests.length + " tests.");
}

// A new build label, and new ?v= numbers so a television does not use
// stored copies. The time is UK time.
function stamp() {
  var file = path.join(root, "app", "index.html");
  var page = fs.readFileSync(file, "utf8");
  var parts = {};
  new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/London", year: "numeric", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit", hour12: false })
    .formatToParts(new Date()).forEach(function (part) { parts[part.type] = part.value; });
  var months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  var label = Number(parts.day) + " " + parts.month.slice(0, 3) + " " + parts.year + ", " + parts.hour + ":" + parts.minute;
  var number = parts.year + ("0" + (months.indexOf(parts.month.slice(0, 3)) + 1)).slice(-2) + ("0" + parts.day).slice(-2) + "-" + parts.hour + parts.minute;
  page = page.replace(/(id="build-label">)[^<]*/, "$1" + label).replace(/\?v=[0-9-]+/g, "?v=" + number);
  fs.writeFileSync(file, page);
  console.log("Build label is now " + label + ".");
}

build();
if (process.argv.indexOf("--stamp") !== -1) { stamp(); }
