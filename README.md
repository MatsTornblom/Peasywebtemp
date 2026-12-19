# Public website (www.peasyphone.com)

Static site, no dependencies, in its own repository. Design: the Claude Design canvas "Peasyphone landningssida"
(see `docs/website-handoff.md`). Installation and My Peasy stay on `app.peasyphone.com` and live in the
platform repository (`Isak2004/peasyphone`, normally checked out next to this one as `../peasyphone`).
Read `CLAUDE.md` first.

```
node build.mjs           # build into dist/
node build.mjs --serve   # build, serve http://localhost:4173, rebuild on change
```

| Where | What |
| --- | --- |
| `src/pages/*.html` | One template per page. Every text is `data-t="key"` (attributes: `data-t-attr="alt:key"`) |
| `src/partials/` | Header, footer, language picker, the two hero phone mock-ups |
| `src/lang/<code>.json` | **All texts**, one file per language. `sv` is the default and the source of truth |
| `src/css/design/` | **A copy, never edited:** colors, fonts, shadows, buttons, cards from `../peasyphone/packages/design`. `design.lock.json` records where it came from; `node scripts/sync-design.mjs` updates it, `node scripts/check-design.mjs [--source]` checks it (the build runs the check) |
| `src/css/site.css` | This site's own layout; the media query at the end is the phone layout |
| `src/js/site.js` | Language choice (browser language, saved choice) and the share button |
| `netlify.toml` | Netlify settings for this repo (one site: www.peasyphone.com) |
| `brand/` | Logo files (sources); the site uses scaled copies in `src/img/` |
| `docs/` | `website-handoff.md`: pages, link map, language rules, placeholders |

**New language:** add `src/lang/<code>.json` with `"_meta": {"code": "...", "name": "..."}` and the keys
you have. Missing keys fall back to English (and English to Swedish); the build lists them. The picker and detection pick it up by themselves.

The choice is saved in `localStorage` (`peasy.lang`) only when the visitor picks a language; nothing is saved from
the browser's language and the site sets no cookie. Links to `app.peasyphone.com` get `?lang=<code>` once a language
has been chosen. English is the fallback language (unknown browser language, missing keys); Swedish is used when the
browser says Swedish.

Placeholders that must be replaced before publishing: the story text and the picture (`story.*`), the video
(`start.video.*`), and `[fylls i]`, `[postadress]`, `[datum]`, `[region, kontrolleras]`, `[antal]` in
`privacy.*` and `terms.*`. They are marked in yellow on the page.
