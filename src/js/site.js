// The language picker and the share button. Every language is built as complete pages of its own
// (English at "/", Swedish at "/sv/"), so the picker just links to the same page in the other language.
(function () {
  "use strict";
  var STORE = "peasy.lang";

  // The choice is kept only in localStorage, and only when the visitor picks a language in the picker.
  // Nothing is saved from the browser's language, and the site sets no cookie.
  function store(code) {
    try { localStorage.setItem(STORE, code); } catch (e) { /* private mode: the choice just isn't kept */ }
  }

  function setupPicker(root) {
    var button = root.querySelector("[data-lang-open]");
    var pop = root.querySelector(".lang-pop");
    function open() { pop.hidden = false; root.classList.add("open"); button.setAttribute("aria-expanded", "true"); }
    function close() { pop.hidden = true; root.classList.remove("open"); button.setAttribute("aria-expanded", "false"); }
    button.addEventListener("click", function () { if (pop.hidden) open(); else close(); });
    root.querySelectorAll("[data-lang-close]").forEach(function (el) { el.addEventListener("click", close); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !pop.hidden) { close(); button.focus(); } });
    document.addEventListener("click", function (e) { if (!root.contains(e.target)) close(); });
    root.querySelector("[data-lang-list]").addEventListener("click", function (e) {
      var item = e.target.closest(".lang-item");
      if (item) store(item.dataset.code); // the link then opens the page in that language
    });
  }

  function setupShare() {
    document.querySelectorAll("[data-share]").forEach(function (a) {
      a.addEventListener("click", function (e) {
        var url = a.dataset.share;
        var label = a.querySelector("[data-t]");
        if (navigator.share) {
          e.preventDefault();
          navigator.share({ title: a.dataset.shareTitle || document.title, url: url }).catch(function () {});
        } else if (navigator.clipboard && navigator.clipboard.writeText) {
          e.preventDefault();
          navigator.clipboard.writeText(url).then(function () {
            if (!label || !a.dataset.shareCopied) return;
            var before = label.innerHTML;
            label.textContent = a.dataset.shareCopied;
            setTimeout(function () { label.innerHTML = before; }, 2500);
          });
        } // otherwise the mailto: link in the markup opens the mail program
      });
    });
  }

  document.querySelectorAll("[data-lang-picker]").forEach(setupPicker);
  setupShare();
})();
