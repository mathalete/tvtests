/* Badges the criteria list on test pages and prints the test-case code.
   Modelled on The Paciello Group's AT browser tests (
   thepaciellogroup.github.io/AT-browser-tests): criteria that can be
   detected automatically are badged Supported / Not supported when the
   page loads; everything else is badged "Manually test" for the tester
   to verify with the screen reader.
   ES5 only: this must run on old TV browsers. */

(function () {
  "use strict";

  function detect(check) {
    var el;
    try {
      switch (check.type) {
        case "element":
          return (
            document.createElement(check.name).toString() !==
            "[object HTMLUnknownElement]"
          );
        case "inputType":
          el = document.createElement("input");
          try {
            el.type = check.name;
          } catch (e) {
            return false;
          }
          return el.type === check.name;
        case "idl":
          el = document.createElement(check.on || "div");
          return check.name in el;
        case "attribute":
          el = document.createElement(check.on || "div");
          el.setAttribute(check.name, check.value || "test-value");
          return el.getAttribute(check.name) === (check.value || "test-value");
        case "event":
          if (check.on === "window") return "on" + check.name in window;
          if (check.on === "document") return "on" + check.name in document;
          el = document.createElement(check.on || "div");
          return "on" + check.name in el;
        case "api":
          var parts = check.name.split(".");
          var obj = window;
          for (var i = 0; i < parts.length; i++) {
            if (!(parts[i] in obj)) return false;
            obj = obj[parts[i]];
          }
          return true;
        case "mediaQuery":
          // A query that the browser does not know is not true and its
          // opposite is not true. The text of the query does not show it:
          // a newer browser keeps the text of a query that it does not know.
          return (
            "matchMedia" in window &&
            (window.matchMedia("(" + check.name + ")").matches ||
              window.matchMedia("not all and (" + check.name + ")").matches)
          );
        case "canPlay":
          // Whether the browser says that it can play the video files of
          // the tests: MP4 with H.264 video and AAC sound.
          el = document.createElement("video");
          return typeof el.canPlayType === "function" &&
            el.canPlayType('video/mp4; codecs="avc1.42E01E, mp4a.40.2"') !== "";
        case "selector":
          return (
            "CSS" in window &&
            typeof CSS.supports === "function" &&
            CSS.supports("selector(" + check.name + ")")
          );
      }
    } catch (e) {
      return false;
    }
    return false;
  }

  function makeBadge(className, text) {
    var span = document.createElement("span");
    span.className = className;
    span.textContent = text;
    return span;
  }

  /* Walk #criteria-list: items whose id matches a check get a pass/fail
     badge from automatic detection; all other items get a manual badge. */
  function run(checks) {
    var list = document.getElementById("criteria-list");
    if (!list) return;
    var items = list.getElementsByTagName("li");
    for (var i = 0; i < items.length; i++) {
      var li = items[i];
      var badge = null;
      for (var j = 0; j < checks.length; j++) {
        if (li.id && li.id === checks[j].id) {
          badge = detect(checks[j])
            ? makeBadge("badge-success", "Supported")
            : makeBadge("badge-failure", "Not supported");
          break;
        }
      }
      if (!badge) {
        badge = makeBadge("badge-manual", "Manually test");
      }
      li.appendChild(document.createTextNode(" "));
      li.appendChild(badge);
    }
  }

  /* Print the test-case markup as a code block, generated from the live
     DOM so the code shown can never drift from the code being tested. */
  function printCode() {
    var tests = document.getElementsByClassName("test-case");
    for (var i = 0; i < tests.length; i++) {
      var wrap = document.createElement("div");
      wrap.className = "code-wrap";
      var heading = document.createElement("h2");
      heading.textContent = "Code";
      var pre = document.createElement("pre");
      var code = document.createElement("code");
      code.textContent = tests[i].innerHTML
        .replace(/^\s*\n/, "")
        .replace(/\n\s*$/, "");
      pre.appendChild(code);
      wrap.appendChild(heading);
      wrap.appendChild(pre);
      tests[i].parentNode.insertBefore(wrap, tests[i].nextSibling);
    }
  }

  window.SupportCheck = { run: run, printCode: printCode, detect: detect };
})();
