# Peasyphone: the public website

Peasyphone (Peasy for short) is a call-only Android phone for people with dementia, managed remotely by relatives.
This repository is the **public website, www.peasyphone.com**: static, no dependencies, built with
`node build.mjs`. The platform (portal, installation with Pea, Supabase) is in `Isak2004/peasyphone`, normally
checked out next to this one as `../peasyphone`; the Android app is in `../peasyphone-android`. The installation
and My Peasy run on `app.peasyphone.com`, not here.

Start with `README.md` (layout, languages) and `docs/website-handoff.md` (pages, link map, decisions).

## Source of the design

The Claude Design canvas "Peasyphone landningssida", https://claude.ai/artifact/1qCAyG4KGdDLPst9vhvbcA (page
"Hela sidan"). The desktop boards are the master, the mobile boards follow them. The site was built from them; when
the canvas and the site differ, ask the product owner which one is right.

## Working agreements

- Texts are Swedish first. `src/lang/sv.json` is the source of truth; `en.json` is written as natural English
  (American spelling), not as a translation. Code, docs and comments are in English.
- No cookie and no cookie banner. The language choice is saved in `localStorage` only when the visitor picks a language
  (never automatically from the browser). No analytics, ads, external scripts, embedded video or web fonts from other
  hosts. Adding any of those reopens the cookie question: ask first.
- English is the fallback language. The legal pages (`privacy.*`, `terms.*`) are drafts that no lawyer has read:
  do not change their meaning, and keep the draft notice until the product owner says otherwise.
- A push to `main` deploys the site (once Netlify is connected). Commit as you like, but push on purpose.

## Words

"Du" is the reader, who sets things up. "Din anhörige" (your relative) or "användaren" (the user) is the person with the
phone. "Anhörig" is never the reader. Fixed terms: My Peasy, Pea, "emergency number".

## Look (from the canvas)

- Colors: coral `#FF7A59`, green `#4E8A24` (dark `#3A701C`), text `#3B3328`, muted `#6E6355`, background `#F7F4EF`,
  dividers `#E4DDD2`, footer `#3B3328`. Fonts: Figtree and Fraunces (self-hosted). Soft shadows `#DDD7CC` / `#FFFFFF`.
- Content is at most 1280 px wide (1120 px plus margins); backgrounds go to the edges. Mobile layout below 820 px.
- Sections: small green label, centred heading outside the card, then the card.
- Buttons: 16 px text and `12px 22px` padding; header buttons 14 px.
- The top of the start page fills the first screen, so the cards start below the fold.
- Do not invent new colors, button styles or card styles. If something is missing, add it to `src/css/site.css` the way
  the existing ones are written, and tell the product owner so the app can follow.

## Texts that must match the platform

These are stated here and in the platform repo. If one changes, check `../peasyphone` (and the other way round):

| Fact | Where it comes from |
| --- | --- |
| Price 5 € per month or 50 € per year per phone, VAT included; 30 days free, no card | `../peasyphone/docs/payments.md`, `supabase/functions/billing-*` |
| After a missed payment: day 0–14 as usual, 14–30 outgoing calls only, from day 30 everything off except an added emergency number, data deleted after day 60 | the terms (section 8), `../peasyphone/docs/backlog.md` |
| Delete account deletes everything at once; photos shown in My Peasy are deleted after 6 months | privacy policy section 8 |
| Android 13 or later; installation from a computer with Chrome, Edge or Brave and a USB cable, about 10 minutes | `../peasyphone/packages/installer` |
| Peasy starts when the phone starts (it is the home screen) and an added emergency number always works | `../peasyphone-android` |
| `support@peasyphone.com` receives mail | `../peasyphone/docs/payments.md` ("Email setup") |
| The terms and privacy policy shown at installation (two checkboxes) are the same texts as the ones on this site | `../peasyphone/docs/backlog.md` |

## Not done yet

- The shared design (colors, buttons, cards) between the site and the app has no single source yet. Until it has, treat
  `src/css/site.css` as the reference and keep the portal's look aligned by hand.
- Placeholders to replace before publishing are listed in `README.md` and `docs/website-handoff.md`.
- Netlify is not connected; nothing here has been published.
