# Website: handoff from the design canvas

Written 2026-12-18, updated 2026-12-19. The site now lives in its own repository (this one); see `README.md`. The design is
the Claude Design canvas "Peasyphone landningssida" (https://claude.ai/artifact/1qCAyG4KGdDLPst9vhvbcA, page
"Hela sidan"). The canvas texts are Swedish. Desktop boards are the master; mobile boards follow them.
The site has Swedish (`sv`, source of truth) and English (`en`) language files.

## Pages (www.peasyphone.com, static)

| Page | Desktop board | Mobile board | Notes |
| --- | --- | --- | --- |
| Start page | `Sida` | `SidaMobil` | One page with anchors `#funkar #historia #pris #fragor #kom-igang` |
| All about Peasy ("Allt om Peasy") | `MerInfo` | `MerInfoMobil` | Linked from the hero button. Ends with the section "Pris och betalning" (price, what is included, what happens if you stop paying), written from the terms |
| Get started ("Kom igång") | `KomIgang` | `KomIgangMobil` | Needs, send-link box, video, good to know |
| Privacy policy | `Integritet` | `IntegritetMobil` | Text from the Claude doc "Peasyphone: integritetspolicy och villkor (utkast)" |
| Terms | `Villkor` | `VillkorMobil` | Same doc. A lawyer must read both before publishing |
| Language picker | `SprakVal` | (same board) | Open state, computer and phone |
| Parked | `PeaSteg` | none | The four step cards, meant for the installation page with Pea (app) |

The canvas keeps a mobile frame at 8000 px at most, so the tall mobile start page is cut off in its frame.
That is only the canvas; build the full page.

## Link map

| Where | Goes to |
| --- | --- |
| Header "My Peasy / Log in", footer "My Peasy" | https://app.peasyphone.com |
| Start page, both hero "Kom igång" buttons and the middle section button "Starta installationen" | the Kom igång page |
| Hero button "Allt om Peasy" | the info page |
| Kom igång page, "Starta installationen" | https://app.peasyphone.com/install |
| Footer "Integritet", "Villkor" | the two pages |
| Footer "Kontakt" | `mailto:support@peasyphone.com` |
| "← Till startsidan" | start page |
| "Skicka till den som ska installera" | a share of the Kom igång page (not designed: link, mail or copy) |

## Language picker

Many languages, not only Swedish and English. A new language is a new file in `src/lang/`; the picker
and the detection pick it up by themselves. Which languages to launch with is open. See the platform repo's `docs/backlog.md`, "Languages".

Decided 2026-12-19:
- English is the fallback: an unknown browser language gets English, and a key missing in a language falls
  back to English. Swedish is used when the browser says Swedish.
- Changed 2026-12-20 (SEO): each language is its own set of pages (English `/`, Swedish `/sv/`) instead of swapping
  texts in the browser, with `hreflang`, Open Graph, JSON-LD and a sitemap with translations. The page addresses
  above (`/allt-om-peasy/` and so on) are now `/sv/allt-om-peasy/`; the English ones are `/all-about-peasy/`,
  `/get-started/`, `/privacy/`, `/terms/`.
- The site sets **no cookie** and shows no cookie banner. The choice is stored in `localStorage` (`peasy.lang`)
  only when the visitor picks a language, never automatically from the browser's language.
- Links to `app.peasyphone.com` get `?lang=<code>` of the page they are on, so the app can read it and later save it on
  the account (not built in the app).
- The legal pages show the English text for every language except Swedish.
- The English file was edited by a strong model on 2026-12-19 (American spelling, "your relative"). The
  slogan stays "Mobile - made peasy". Have a native speaker read the start page and Kom igång before publishing.
- If analytics, ads or embedded video are ever added, the cookie question has to be reopened.

## Placeholders to replace

- Start page: the story text ("Det började med min mamma") and the picture "Bild: mamma med sin Peasy".
- Kom igång: the installation video.
- Privacy policy and terms: `[fylls i]` organisation number, `[postadress]`, `[datum]` (both pages),
  `[region, kontrolleras]` (Supabase region), `[antal]` days for backups. English: `[to be filled in]`,
  `[postal address]`, `[date]`, `[region, to be checked]`, `[number]`.
- Both legal pages in English are drafts from the Claude doc, not reviewed by a lawyer; the pages carry a
  draft notice. The Swedish text is the master.
- "Easy peasy" is to be added to the family picture on the start page (the product owner does it in the design).
- The pictures of the kids pair, the old man, Pea with a phone and Pea with laptop were exported from the
  canvas into the site.

## What the texts promise

the platform repo's `docs/backlog.md`, "Before the new website goes live", lists what must be true before the texts are published
(for example battery reminder, delete account, deletion after 60 days, the two checkboxes, emergency number
at every level, Peasy showing after a restart, `support@` receiving mail). Pea's `kunskap.md` is updated when
a user-visible behaviour changes (see `CLAUDE.md` in the platform repo).

## The canvas rules the design follows

- Words: "du" is the reader, "din anhörige" or "användaren" is the person with the phone. "Anhörig" is never
  the reader.
- Sections: small green label, centred heading outside the card, then the card.
- Buttons: 16 px text, `12px 22px` padding; header buttons 14 px.
- The top of the start page fills the first screen, so the cards start below the fold.
