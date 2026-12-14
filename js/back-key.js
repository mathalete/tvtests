/* Returns to the test index when the remote's back button is pressed.
   Known back key codes: 10009 (Samsung Tizen), 461 (LG webOS),
   27 (Escape), 8 (Backspace). Backspace is ignored while a form field
   has focus so text editing still works. ES5 only. */

(function () {
  "use strict";

  var BACK_KEYS = { 10009: 1, 461: 1, 27: 1, 8: 1 };

  document.addEventListener("keydown", function (evt) {
    if (!BACK_KEYS[evt.keyCode]) return;
    var t = evt.target;
    var tag = t && t.tagName ? t.tagName.toLowerCase() : "";
    if (
      evt.keyCode === 8 &&
      (tag === "input" || tag === "textarea" || tag === "select" ||
        (t && t.isContentEditable))
    ) {
      return;
    }
    window.location.href = "../";
  });
})();
