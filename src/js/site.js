// Language choice and the share button. The pages are built in Swedish (the default language);
// another language is fetched as /lang/<code>.json and swapped in. Keys missing from a language
// keep their Swedish text.
(function () {
  "use strict";
  var DEFAULT = "sv";
  var STORE = "peasy.lang";
  var current = DEFAULT;
  var texts = {};
  var languages = [{ code: DEFAULT, name: "Svenska" }];

  function readStored() {
    try { return localStorage.getItem(STORE); } catch (e) { return null; }
  }
  function store(code) {
    try { localStorage.setItem(STORE, code); } catch (e) { /* private mode: the choice just isn't kept */ }
    // The same choice should follow to app.peasyphone.com, so it is also kept for the whole domain.
    if (/(^|\.)peasyphone\.com$/.test(location.hostname)) {
      document.cookie = STORE + "=" + code + "; domain=.peasyphone.com; path=/; max-age=31536000; SameSite=Lax; Secure";
    }
  }
  function pickLanguage() {
    var codes = languages.map(function (l) { return l.code; });
    var stored = readStored();
    if (stored && codes.indexOf(stored) >= 0) return stored;
    var wanted = navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || DEFAULT];
    for (var i = 0; i < wanted.length; i++) {
      var primary = String(wanted[i]).toLowerCase().split("-")[0];
      if (codes.indexOf(primary) >= 0) return primary;
    }
    return DEFAULT;
  }

  function fetchJson(url) {
    return fetch(url).then(function (r) { if (!r.ok) throw new Error(url); return r.json(); });
  }

  // The privacy policy and the terms are only reviewed in Swedish and English. Every other language
  // shows the English text for them (not the Swedish), and the element is marked lang="en".
  var LEGAL = /^(privacy|terms|legal)\./;
  var LEGAL_FALLBACK = "en";

  function load(code) {
    var main = fetchJson("/lang/" + code + ".json");
    if (code === DEFAULT || code === LEGAL_FALLBACK) return main.then(function (d) { return { data: d, fallback: {} }; });
    return Promise.all([main, fetchJson("/lang/" + LEGAL_FALLBACK + ".json")]).then(function (r) {
      var fallback = {};
      Object.keys(r[1]).forEach(function (k) { if (LEGAL.test(k) && !(k in r[0])) fallback[k] = r[1][k]; });
      return { data: r[0], fallback: fallback };
    });
  }

  function apply(code) {
    return load(code).then(function (loaded) {
      var fallback = loaded.fallback;
      texts = Object.assign({}, loaded.data, fallback);
      current = code;
      var name = (languages.filter(function (l) { return l.code === code; })[0] || {}).name || code;
      document.documentElement.lang = code;
      document.querySelectorAll("[data-t]").forEach(function (el) {
        var key = el.getAttribute("data-t");
        var v = texts[key];
        if (typeof v === "string") el.innerHTML = v;
        if (key in fallback) el.setAttribute("lang", LEGAL_FALLBACK); else el.removeAttribute("lang");
      });
      document.querySelectorAll("[data-t-attr]").forEach(function (el) {
        el.getAttribute("data-t-attr").split(";").forEach(function (pair) {
          var p = pair.split(":");
          var v = texts[p[1]];
          if (typeof v === "string") el.setAttribute(p[0], v.replace("{name}", name));
        });
      });
      var title = texts[document.body.dataset.titleKey];
      if (title) document.title = title.replace(/<[^>]*>/g, "");
      var desc = texts[document.body.dataset.descriptionKey];
      var meta = document.querySelector('meta[name="description"]');
      if (desc && meta) meta.setAttribute("content", desc.replace(/<[^>]*>/g, "").slice(0, 200));
      document.querySelectorAll("[data-lang-name]").forEach(function (el) { el.textContent = name; });
      document.querySelectorAll(".lang-item").forEach(function (b) {
        if (b.dataset.code === code) b.setAttribute("aria-current", "true"); else b.removeAttribute("aria-current");
      });
    });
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
      if (!item) return;
      store(item.dataset.code);
      apply(item.dataset.code).then(close);
    });
  }

  function setupShare() {
    document.querySelectorAll("[data-share]").forEach(function (a) {
      a.addEventListener("click", function (e) {
        var url = a.dataset.share;
        var label = a.querySelector("[data-t]");
        if (navigator.share) {
          e.preventDefault();
          navigator.share({ title: texts["start.share.title"] || document.title, url: url }).catch(function () {});
        } else if (navigator.clipboard && navigator.clipboard.writeText) {
          e.preventDefault();
          navigator.clipboard.writeText(url).then(function () {
            if (!label) return;
            var before = label.innerHTML;
            label.textContent = texts["start.share.copied"] || "Länken är kopierad";
            setTimeout(function () { label.innerHTML = before; }, 2500);
          });
        } // otherwise the mailto: link in the markup opens the mail program
      });
    });
  }

  document.querySelectorAll("[data-lang-picker]").forEach(setupPicker);
  setupShare();
  fetchJson("/lang/index.json").then(function (list) {
    languages = list;
    var code = pickLanguage();
    if (code !== DEFAULT) return apply(code);
  }).catch(function () { /* offline or file missing: the Swedish page stays */ });
})();
