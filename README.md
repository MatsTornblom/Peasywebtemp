# Public website (www.peasyphone.com)

Static site, no dependencies. Design: the Claude Design canvas "Peasyphone landningssida"
(see `docs/website-handoff.md`). Installation and My Peasy stay on `app.peasyphone.com`.

```
node build.mjs           # build into dist/
node build.mjs --serve   # build, serve http://localhost:4173, rebuild on change
```

| Where | What |
| --- | --- |
| `src/pages/*.html` | One template per page. Every text is `data-t="key"` (attributes: `data-t-attr="alt:key"`) |
| `src/partials/` | Header, footer, language picker, the two hero phone mock-ups |
| `src/lang/<code>.json` | **All texts**, one file per language. `sv` is the default and the source of truth |
| `src/css/site.css` | Design values from the canvas; the media query at the end is the phone layout |
| `src/js/site.js` | Language choice (browser language, saved choice) and the share button |
| `netlify.toml` | Own Netlify site (base directory `apps/site`), builds only when this site changed |

**New language:** add `src/lang/<code>.json` with `"_meta": {"code": "...", "name": "..."}` and the keys
you have. Missing keys fall back to Swedish; the build lists them. The picker and detection pick it up by themselves.

The choice is saved in `localStorage` (`peasy.lang`) and, on `*.peasyphone.com`, in a cookie of the same name
for the whole domain so that app.peasyphone.com can read it. Say so in the privacy policy (section 10).

Placeholders that must be replaced before publishing: the story text and the picture (`story.*`), the video
(`start.video.*`), and `[fylls i]`, `[postadress]`, `[datum]`, `[region, kontrolleras]`, `[antal]` in
`privacy.*` and `terms.*`. They are marked in yellow on the page.
