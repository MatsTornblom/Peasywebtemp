// Static build for www.peasyphone.com. No dependencies, so it also runs on a bare Netlify image.
//
//   node build.mjs           build into dist/
//   node build.mjs --serve   build, then serve dist/ on http://localhost:4173 and rebuild on change
//
// Pages are templates in src/pages. Every text is a key in src/lang/<code>.json:
//   <p data-t="key"></p>                     the build fills in the default language (sv), the browser swaps it
//   <img data-t-attr="alt:key;title:key2">   same for attributes
// A new language is one new file src/lang/<code>.json (with "_meta": {code, name}); nothing else changes.

import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, watch, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { createServer } from "node:http";
import { dirname, extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";

const root = dirname(fileURLToPath(import.meta.url));

// The shared design is a checked copy (src/css/design/): stop the build if it was edited by hand.
execFileSync(process.execPath, [join(root, "scripts", "check-design.mjs")], { stdio: "inherit" });
const src = join(root, "src");
const dist = join(root, "dist");
const DEFAULT_LANG = "sv";
const ORIGIN = "https://www.peasyphone.com";

const pages = [
  { template: "index", out: "index.html", path: "/", title: "home.title", description: "home.description" },
  { template: "info", out: "allt-om-peasy/index.html", path: "/allt-om-peasy/", title: "info.title", description: "info.description" },
  { template: "start", out: "kom-igang/index.html", path: "/kom-igang/", title: "start.title", description: "start.description" },
  { template: "privacy", out: "integritet/index.html", path: "/integritet/", title: "privacy.pagetitle", description: "privacy.lead" },
  { template: "terms", out: "villkor/index.html", path: "/villkor/", title: "terms.pagetitle", description: "terms.lead" },
];

const read = (p) => readFileSync(p, "utf8");
const esc = (s) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
const stripTags = (s) => s.replace(/<[^>]*>/g, "").replace(/\u00a0/g, " ");

function loadLanguages() {
  const langs = {};
  for (const f of readdirSync(join(src, "lang"))) {
    if (!f.endsWith(".json") || f.startsWith("_")) continue;
    const data = JSON.parse(read(join(src, "lang", f)));
    langs[data._meta.code] = data;
  }
  if (!langs[DEFAULT_LANG]) throw new Error(`Missing default language file ${DEFAULT_LANG}.json`);
  return langs;
}

function build() {
  const langs = loadLanguages();
  const text = langs[DEFAULT_LANG];
  const used = new Set();
  const t = (key) => {
    if (!(key in text)) throw new Error(`Text key "${key}" is missing in ${DEFAULT_LANG}.json`);
    used.add(key);
    return text[key];
  };

  const partials = {};
  for (const f of readdirSync(join(src, "partials"))) partials[f.replace(/\.html$/, "")] = read(join(src, "partials", f));

  // Repeated blocks, written once here so a page template stays short.
  const tag = (key, cls, el = "span") => `<${el} class="${cls}" data-t="${key}"></${el}>`;
  const macros = {
    faq: () => Array.from({ length: 12 }, (_, i) => `<details open><summary data-t="faq.${i + 1}.q"></summary><p data-t="faq.${i + 1}.a"></p></details>`).join("\n    "),
    tiles: (p, n) => Array.from({ length: +n }, (_, i) => `<div class="tile">${tag(`${p}.${i + 1}.t`, "t")}${tag(`${p}.${i + 1}.d`, "d")}</div>`).join("\n    "),
    rows: (p, n) => Array.from({ length: +n }, (_, i) => `<div>${tag(`${p}.${i + 1}.t`, "t")}${tag(`${p}.${i + 1}.d`, "d")}</div>`).join("\n    "),
    functions: (p, n) =>
      Array.from({ length: +n }, (_, i) => {
        const k = `${p}.${i + 1}`;
        return `<div class="tile gap14">${tag(`${k}.t`, "fn")}<div class="who">${tag("info.fn.user", "lbl")}${tag(`${k}.u`, "d")}</div><div class="set">${tag("info.fn.you", "lbl")}${tag(`${k}.y`, "d")}</div></div>`;
      }).join("\n    "),
  };

  const languageItems = Object.values(langs)
    .map((l) => l._meta)
    .sort((a, b) => a.name.localeCompare(b.name, "en"))
    .map((m) => `<li><button class="lang-item" type="button" lang="${m.code}" data-code="${m.code}"${m.code === DEFAULT_LANG ? ' aria-current="true"' : ""}>${m.name}</button></li>`)
    .join("");

  function expand(html) {
    // {{> partial key=value ...}}; an empty value is allowed.
    html = html.replace(/\{\{>\s*([\w-]+)([^}]*)\}\}/g, (_, name, args) => {
      if (!(name in partials)) throw new Error(`Unknown partial ${name}`);
      let body = partials[name];
      for (const m of args.matchAll(/(\w+)=(\S*)/g)) body = body.replaceAll(`{{${m[1]}}}`, m[2]);
      return expand(body);
    });
    html = html.replace(/\{\{(faq)\}\}/g, () => macros.faq());
    html = html.replace(/\{\{(tiles|rows|functions)\s+([\w.]+)\s+(\d+)\}\}/g, (_, m, p, n) => macros[m](p, n));
    html = html.replaceAll("{{languages}}", languageItems);
    return html;
  }

  function fill(html) {
    html = html.replace(/<(\w+)([^>]*?)\sdata-t="([^"]+)"([^>]*)>\s*<\/\1>/g, (_, el, a, key, b) => `<${el}${a} data-t="${key}"${b}>${t(key)}</${el}>`);
    html = html.replace(/<(\w+)((?:[^>"]|"[^"]*")*?)\sdata-t-attr="([^"]+)"((?:[^>"]|"[^"]*")*)>/g, (whole, el, a, spec, b) => {
      let attrs = `${a} ${b}`;
      for (const pair of spec.split(";")) {
        const [name, key] = pair.split(":");
        const value = t(key).replace("{name}", langs[DEFAULT_LANG]._meta.name);
        attrs = attrs.replace(new RegExp(`\\s${name}="[^"]*"`), "");
        attrs += ` ${name}="${esc(value)}"`;
      }
      return `<${el}${attrs} data-t-attr="${spec}">`;
    });
    return html;
  }

  rmSync(dist, { recursive: true, force: true });
  mkdirSync(dist, { recursive: true });
  const layout = read(join(src, "layout.html"));

  for (const p of pages) {
    const body = fill(expand(read(join(src, "pages", `${p.template}.html`))));
    const html = layout
      .replaceAll("{{lang}}", DEFAULT_LANG)
      .replaceAll("{{titleKey}}", p.title)
      .replaceAll("{{descriptionKey}}", p.description)
      .replaceAll("{{title}}", esc(stripTags(t(p.title))))
      .replaceAll("{{description}}", esc(stripTags(t(p.description))).slice(0, 200))
      .replaceAll("{{canonical}}", ORIGIN + p.path)
      .replaceAll("{{body}}", body);
    const file = join(dist, p.out);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, html);
  }

  // Language files for the browser: the picker list and one file per language.
  mkdirSync(join(dist, "lang"), { recursive: true });
  const index = Object.values(langs).map((l) => ({ code: l._meta.code, name: l._meta.name })).sort((a, b) => a.name.localeCompare(b.name, "en"));
  writeFileSync(join(dist, "lang", "index.json"), JSON.stringify(index));
  for (const [code, data] of Object.entries(langs)) {
    const { _meta, ...rest } = data;
    writeFileSync(join(dist, "lang", `${code}.json`), JSON.stringify(rest));
    if (code !== DEFAULT_LANG) {
      // Keys missing here fall back to English in the browser (see site.js); legal texts are never listed.
      const missing = Object.keys(text).filter((k) => !k.startsWith("_") && !(k in data) && !/^(privacy|terms|legal)\./.test(k));
      if (missing.length) console.warn(`[${code}] ${missing.length} keys fall back to ${DEFAULT_LANG}: ${missing.slice(0, 5).join(", ")}${missing.length > 5 ? ", …" : ""}`);
    }
  }

  mkdirSync(join(dist, "css"), { recursive: true });
  cpSync(join(src, "css"), join(dist, "css"), { recursive: true });
  cpSync(join(src, "js"), join(dist, "js"), { recursive: true });
  cpSync(join(src, "img"), join(dist, "img"), { recursive: true });
  cpSync(join(root, "public"), dist, { recursive: true });

  const urls = pages.map((p) => `<url><loc>${ORIGIN}${p.path}</loc></url>`).join("");
  writeFileSync(join(dist, "sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls}</urlset>`);
  writeFileSync(join(dist, "robots.txt"), `User-agent: *\nAllow: /\nSitemap: ${ORIGIN}/sitemap.xml\n`);

  console.log(`Built ${pages.length} pages, ${Object.keys(langs).length} languages (${used.size} text keys used) into ${dist}`);
}

build();

if (process.argv.includes("--serve")) {
  let timer;
  watch(src, { recursive: true }, () => {
    clearTimeout(timer);
    timer = setTimeout(() => { try { build(); } catch (e) { console.error(e.message); } }, 150);
  });
  const types = { ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript", ".json": "application/json", ".webp": "image/webp", ".png": "image/png", ".woff2": "font/woff2", ".xml": "application/xml", ".txt": "text/plain" };
  createServer((req, res) => {
    let path = normalize(decodeURIComponent(new URL(req.url, "http://x").pathname)).replace(/^([/\\])+/, "");
    let file = join(dist, path);
    if (!file.startsWith(dist)) { res.writeHead(403).end(); return; }
    if (existsSync(file) && statSync(file).isDirectory()) file = join(file, "index.html");
    if (!existsSync(file)) { res.writeHead(404).end("Not found"); return; }
    res.writeHead(200, { "content-type": types[extname(file)] ?? "application/octet-stream", "cache-control": "no-store" });
    res.end(readFileSync(file));
  }).listen(4173, () => console.log("http://localhost:4173"));
}
