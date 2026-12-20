// Static build for www.peasyphone.com. No dependencies, so it also runs on a bare Netlify image.
//
//   node build.mjs           build into dist/
//   node build.mjs --serve   build, then serve dist/ on http://localhost:4173 and rebuild on change
//
// Pages are templates in src/pages. Every text is a key in src/lang/<code>.json:
//   <p data-t="key"></p>                     the build fills in the text of each language
//   <img data-t-attr="alt:key;title:key2">   same for attributes
// Each language is built as complete pages of its own (English at "/", Swedish at "/sv/", and so on), so a
// search engine and a visitor without JavaScript get the right language. A key missing in a language falls back
// to English (marked lang="en"). A new language is one new file src/lang/<code>.json
// (with "_meta": {code, name, locale}); English slugs are used unless "_meta.slugs" has its own.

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
const ROOT_LANG = "en"; // served at "/", the language of visitors we cannot place, and the fallback for missing keys
const ORIGIN = "https://www.peasyphone.com";
// One card per language if the file exists (src/img/social-card-<code>.png), else the English one.
const socialImage = (code) => `${ORIGIN}/img/social-card${existsSync(join(src, "img", `social-card-${code}.png`)) ? `-${code}` : ""}.png`;

// id -> template and the text keys for title and description. The URL of each page comes from the language
// file (_meta.slugs); a language without slugs uses the English ones.
const pages = [
  { id: "home", template: "index", title: "home.title", description: "home.description" },
  { id: "info", template: "info", title: "info.title", description: "info.description" },
  { id: "start", template: "start", title: "start.title", description: "start.description" },
  { id: "privacy", template: "privacy", title: "privacy.pagetitle", description: "privacy.lead" },
  { id: "terms", template: "terms", title: "terms.pagetitle", description: "terms.lead" },
];

const read = (p) => readFileSync(p, "utf8");
const esc = (s) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
const stripTags = (s) => s.replace(/<[^>]*>/g, "").replace(/\u00a0/g, " ");
const jsonLd = (obj) => `<script type="application/ld+json">${JSON.stringify(obj).replace(/</g, "\\u003c")}</script>`;

function loadLanguages() {
  const langs = {};
  for (const f of readdirSync(join(src, "lang"))) {
    if (!f.endsWith(".json") || f.startsWith("_")) continue;
    const data = JSON.parse(read(join(src, "lang", f)));
    langs[data._meta.code] = data;
  }
  if (!langs[ROOT_LANG]) throw new Error(`Missing root language file ${ROOT_LANG}.json`);
  return langs;
}

function build() {
  const langs = loadLanguages();
  const codes = Object.keys(langs);
  const used = new Set();
  const faqCount = Object.keys(langs[ROOT_LANG]).filter((k) => /^faq\.\d+\.q$/.test(k)).length;

  // Where a page lives in a language: English at "/", every other language under "/<code>/".
  const slugsOf = (code) => ({ ...langs[ROOT_LANG]._meta.slugs, ...(langs[code]._meta.slugs ?? {}) });
  const pathOf = (code, id) => {
    const slug = slugsOf(code)[id];
    if (slug === undefined) throw new Error(`No slug for page "${id}" in ${code}`);
    return (code === ROOT_LANG ? "/" : `/${code}/`) + (slug ? `${slug}/` : "");
  };

  const partials = {};
  for (const f of readdirSync(join(src, "partials"))) partials[f.replace(/\.html$/, "")] = read(join(src, "partials", f));

  // Repeated blocks, written once here so a page template stays short.
  const tag = (key, cls, el = "span") => `<${el} class="${cls}" data-t="${key}"></${el}>`;
  const macros = {
    faq: () => Array.from({ length: faqCount }, (_, i) => `<details open><summary data-t="faq.${i + 1}.q"></summary><p data-t="faq.${i + 1}.a"></p></details>`).join("\n    "),
    tiles: (p, n) => Array.from({ length: +n }, (_, i) => `<div class="tile">${tag(`${p}.${i + 1}.t`, "t")}${tag(`${p}.${i + 1}.d`, "d")}</div>`).join("\n    "),
    rows: (p, n) => Array.from({ length: +n }, (_, i) => `<div>${tag(`${p}.${i + 1}.t`, "t")}${tag(`${p}.${i + 1}.d`, "d")}</div>`).join("\n    "),
    functions: (p, n) =>
      Array.from({ length: +n }, (_, i) => {
        const k = `${p}.${i + 1}`;
        return `<div class="tile gap14">${tag(`${k}.t`, "fn")}<div class="who">${tag("info.fn.user", "lbl")}${tag(`${k}.u`, "d")}</div><div class="set">${tag("info.fn.you", "lbl")}${tag(`${k}.y`, "d")}</div></div>`;
      }).join("\n    "),
  };

  rmSync(dist, { recursive: true, force: true });
  mkdirSync(dist, { recursive: true });
  const layout = read(join(src, "layout.html"));
  const sitemap = [];

  for (const code of codes) {
    const meta = langs[code]._meta;
    // Text lookup: this language, then English. A text taken from English is marked lang="en" in the page.
    const lookup = (key) => {
      if (key in langs[code]) return { value: langs[code][key], fallback: false };
      if (key in langs[ROOT_LANG]) return { value: langs[ROOT_LANG][key], fallback: code !== ROOT_LANG };
      throw new Error(`Text key "${key}" is missing in ${ROOT_LANG}.json`);
    };
    const t = (key) => { used.add(key); return lookup(key).value; };

    const languageItems = Object.values(langs)
      .map((l) => l._meta)
      .sort((a, b) => a.name.localeCompare(b.name, "en"))
      .map((m) => `<li><a class="lang-item" href="{{p-in:${m.code}}}" hreflang="${m.code}" lang="${m.code}" data-code="${m.code}"${m.code === code ? ' aria-current="true"' : ""}>${m.name}</a></li>`)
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
      html = html.replaceAll("{{languages}}", languageItems).replaceAll("{{langname}}", meta.name);
      return html;
    }

    function fill(html) {
      html = html.replace(/<(\w+)([^>]*?)\sdata-t="([^"]+)"([^>]*)>\s*<\/\1>/g, (_, el, a, key, b) => {
        used.add(key);
        const { value, fallback } = lookup(key);
        return `<${el}${a} data-t="${key}"${b}${fallback ? ' lang="en"' : ""}>${value}</${el}>`;
      });
      html = html.replace(/<(\w+)((?:[^>"]|"[^"]*")*?)\sdata-t-attr="([^"]+)"((?:[^>"]|"[^"]*")*)>/g, (whole, el, a, spec, b) => {
        let attrs = `${a} ${b}`;
        for (const pair of spec.split(";")) {
          const [name, key] = pair.split(":");
          const value = t(key).replace("{name}", meta.name);
          attrs = attrs.replace(new RegExp(`\\s${name}="[^"]*"`), "");
          attrs += ` ${name}="${esc(value)}"`;
        }
        return `<${el}${attrs} data-t-attr="${spec}">`;
      });
      return html;
    }

    for (const p of pages) {
      const here = (id) => pathOf(code, id);
      // Links between pages, the share link, the link into the app (which gets the language of this page).
      const links = (html) =>
        html
          .replace(/\{\{p:(\w+)\}\}/g, (_, id) => here(id))
          .replace(/\{\{abs:(\w+)\}\}/g, (_, id) => ORIGIN + here(id))
          .replace(/\{\{enc:(\w+)\}\}/g, (_, id) => encodeURIComponent(ORIGIN + here(id)))
          .replace(/\{\{p-in:(\w+)\}\}/g, (_, c) => pathOf(c, p.id))
          .replace(/href="(https:\/\/app\.peasyphone\.com[^"?#]*)"/g, (_, u) => `href="${u}?lang=${code}"`);
      const body = links(fill(expand(read(join(src, "pages", `${p.template}.html`)))));

      const title = esc(stripTags(t(p.title)));
      const description = esc(stripTags(t(p.description)).slice(0, 200));
      const url = ORIGIN + here(p.id);
      const alternates = codes.map((c) => `<link rel="alternate" hreflang="${c}" href="${ORIGIN}${pathOf(c, p.id)}">`).concat(`<link rel="alternate" hreflang="x-default" href="${ORIGIN}${pathOf(ROOT_LANG, p.id)}">`).join("\n");
      const ogLocale = (meta.locale ?? code).replace("-", "_");
      const ogAlternates = codes.filter((c) => c !== code).map((c) => `<meta property="og:locale:alternate" content="${(langs[c]._meta.locale ?? c).replace("-", "_")}">`).join("\n");
      const org = { "@type": "Organization", "@id": `${ORIGIN}/#org`, name: "Peasyphone", legalName: "Hippie Evolution AB", url: ORIGIN, logo: `${ORIGIN}/apple-touch-icon.png`, email: "support@peasyphone.com", address: { "@type": "PostalAddress", streetAddress: "Täbyvägen 71 a", postalCode: "187 46", addressLocality: "Täby", addressCountry: "SE" } };
      const graph = [org, { "@type": "WebSite", "@id": `${ORIGIN}/#site`, url: ORIGIN, name: "Peasyphone", publisher: { "@id": `${ORIGIN}/#org` }, inLanguage: codes }];
      if (p.id === "home") {
        graph.push({ "@type": "Product", name: "Peasyphone", description: stripTags(t("home.description")), brand: { "@id": `${ORIGIN}/#org` }, url, image: socialImage(code), offers: { "@type": "Offer", price: "5.00", priceCurrency: "EUR", url, priceSpecification: { "@type": "UnitPriceSpecification", price: "5.00", priceCurrency: "EUR", unitText: "MONTH" } } });
      }
      if (body.includes('data-t="faq.1.q"')) {
        graph.push({ "@type": "FAQPage", mainEntity: Array.from({ length: faqCount }, (_, i) => ({ "@type": "Question", name: stripTags(t(`faq.${i + 1}.q`)), acceptedAnswer: { "@type": "Answer", text: stripTags(t(`faq.${i + 1}.a`)) } })) });
      }
      const seo = [
        alternates,
        `<meta property="og:type" content="website">`,
        `<meta property="og:site_name" content="Peasyphone">`,
        `<meta property="og:title" content="${title}">`,
        `<meta property="og:description" content="${description}">`,
        `<meta property="og:url" content="${url}">`,
        `<meta property="og:image" content="${socialImage(code)}">`,
        `<meta property="og:image:width" content="1200">`,
        `<meta property="og:image:height" content="630">`,
        `<meta property="og:locale" content="${ogLocale}">`,
        ogAlternates,
        `<meta name="twitter:card" content="summary_large_image">`,
        jsonLd({ "@context": "https://schema.org", "@graph": graph }),
      ].join("\n");

      const html = links(
        layout
          .replaceAll("{{lang}}", code)
          .replaceAll("{{title}}", title)
          .replaceAll("{{description}}", description)
          .replaceAll("{{canonical}}", url)
          .replaceAll("{{seo}}", seo)
          .replaceAll("{{body}}", body),
      );
      const file = join(dist, here(p.id), "index.html");
      mkdirSync(dirname(file), { recursive: true });
      writeFileSync(file, html);
      sitemap.push({ id: p.id, code, loc: url });
    }

    if (code !== ROOT_LANG) {
      const missing = Object.keys(langs[ROOT_LANG]).filter((k) => !k.startsWith("_") && !(k in langs[code]) && !/^(privacy|terms|legal)\./.test(k));
      if (missing.length) console.warn(`[${code}] ${missing.length} keys fall back to ${ROOT_LANG}: ${missing.slice(0, 5).join(", ")}${missing.length > 5 ? ", …" : ""}`);
    }
  }

  mkdirSync(join(dist, "css"), { recursive: true });
  cpSync(join(src, "css"), join(dist, "css"), { recursive: true });
  cpSync(join(src, "js"), join(dist, "js"), { recursive: true });
  cpSync(join(src, "img"), join(dist, "img"), { recursive: true });
  cpSync(join(root, "public"), dist, { recursive: true });

  // Sitemap: every page in every language, each listing its translations.
  const urls = sitemap
    .map((e) => {
      const alts = sitemap.filter((o) => o.id === e.id).map((o) => `<xhtml:link rel="alternate" hreflang="${o.code}" href="${o.loc}"/>`).concat(`<xhtml:link rel="alternate" hreflang="x-default" href="${ORIGIN}${pathOf(ROOT_LANG, e.id)}"/>`).join("");
      return `<url><loc>${e.loc}</loc>${alts}</url>`;
    })
    .join("");
  writeFileSync(join(dist, "sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">${urls}</urlset>`);
  writeFileSync(join(dist, "robots.txt"), `User-agent: *\nAllow: /\nSitemap: ${ORIGIN}/sitemap.xml\n`);

  console.log(`Built ${sitemap.length} pages, ${codes.length} languages (${used.size} text keys used) into ${dist}`);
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
