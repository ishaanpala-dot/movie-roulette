# Movie Roulette

A movie and TV picker for a couple, laid out like a streaming service. Used mainly on phones and laptops.
This folder is a finished clickable prototype. The job is to turn it into the real site on GitHub Pages.

This file is committed to a public repo. Keep names, emails, keys and viewing history out of it.

## Rules that don't bend

- **Costs nothing.** No paid plans, no card on file. If something needs money, stop and ask.
- **Repo is public** (free GitHub Pages needs it). Never commit keys, `.env`, emails or diary data.
- **Before the first push:** the prototype hard-codes two real first names as ids and labels (see `quick` in the `blank()` state in `js/core.js`). Change the ids to `p1` and `p2`, load display names from Firestore after sign-in, and convert any saved local data. Do this before the first commit so the names are never in git history.
- **Real posters are essential.** The owner reports that the poster provider (understood to be TMDB) has approved this use, which includes an AI recommender. Confirm it was TMDB, ask the owner to keep a copy of the reply outside the repo, and follow any conditions in it. The published API terms restrict AI use, so don't go beyond what was approved.
- **No generic AI-looking design.** See "Themes".
- The owner enters all keys and passwords themselves.

## What it does

- **Viewers:** person 1, person 2, or both. One shared login, then tap who's watching.
- **Home:** one big pick, then rows that follow mood, occasion and history. Exactly one wildcard per page.
- **Ask:** type how you feel, get matching titles with a reason each. No chat. Runs in the browser.
- **Shuffle:** a page of random movies, shows or both, with reroll and filters.
- **Title page:** poster, details, fit, where to watch, trailer, log, watchlist, never show.
- **Diary:** mood before and after, occasion, where, and two sliders per person: liked it, suited the mood. Both people rate a shared watch. TV is rated by season.
- **Detail slider:** one smooth slider from Minimal (a single pick) to Everything. It sets how rich the page looks as well as how much is on it: `A.rich` is 0 up to 15 (no extras), 1 in the middle, and 2 from 70 (a spotlight film across the top of Home).
- **Quick start:** each person rates about 20 known titles. These join the watched list with a starting score (90, 70, 35 or 10), marked "From the first 20 ratings". Opening one shows the normal rating form, and saving replaces it.
- **Catalogue:** as large as practical, 2000 onwards, leaning newer. Older titles are suggested only when Settings goes back that far (`S.since`, on the device: 2000, 1990, 1980, 1970 or any year). Ask and search always cover every year. Include Hollywood, Indian, Korean, Japanese, Chinese-language and Malaysian titles, anime and animation. Drop obscure titles so Shuffle stays good. Show everything, labelled with where to watch in Australia.
- Christmas titles are pushed down outside December.
- Nothing is blocked by default. It learns from ratings and "never show".

## The taste model (`js/taste.js`)

Three linked profiles (person 1, person 2, both), as a small Gaussian process. It is Bayesian, so it copes with few ratings and knows when it is unsure, which is what picks the wildcard.

- A solo rating mostly moves that person and nudges the shared taste. A shared rating does the reverse.
- "Both" is one blended list that favours titles neither would dislike. Never show separate "person 1 likes" and "person 2 likes" sections.
- Liking and mood fit are predicted separately.
- It learns from one list, `watched()` in `js/core.js`: the diary, then any quick-start rating that person hasn't logged properly. The quick-start entries are worked out from `S.quick`, never stored in the diary, so a title never counts twice. Use `A.watched` in themes, not `S.diary`.
- One favourite must not fill Home: `mix()` in `rowsFor()` keeps neighbours in a row from sharing the same "because you liked", as long as there are other good picks.
- **Gap to solve:** the prototype's titles have hand-written tone scores (light, funny, cosy, and so on). Real titles won't. Derive them from genres, keywords and overviews, for example by comparing text embeddings with a description of each tone, computed in the catalogue job. Spot-check about 50 known titles.
- Once there are around 100 ratings, test a small neural network against this model on held-out ratings. Switch only if it predicts better.

## Code layout

- `js/core.js` state, actions, picks. `js/moods.js` moods and Ask's key words. `js/catalogue.js` loads the published catalogue. `js/covers.js` posters behind the `cover()` call, with a plain cover when there isn't one.
- `js/sync.js` Google sign-in and syncing. Names, ratings, diary, saved and hidden titles, and the streaming services they have live in one Firestore record per profile (`homes/<id of the account that started it>`); everything else stays on the device. Other Google accounts join with a one-time code. Anyone may sign up and gets their own empty profile, so treat everything read from Firestore as untrusted. `firestore.rules` must be pasted into the Firebase console by the owner after any change.
- `js/ask.js` works out what a request to Ask means, in the browser. The model (potion-base-4M, MIT licence) is a table of numbers for each piece of a word, about 7 MB with the titles, downloaded when Ask is first opened and kept on the device. It tells a feeling from a described story. Until it's ready, on data saver or if it fails, key words are used. The weekly job (`catalogue/ask.mjs`) uses the same code to place every title, so change both together. It was chosen over all-MiniLM-L6-v2 (about 37 MB) because it found described stories at least as well.
- `js/motion.js` updates the page in place and runs the flying posters and the spin; each theme sets its own movement with `fly`, `land` and `toss`. `js/trailer.js` plays trailers. Mark elements with `data-wl` (where saved posters fly to), `data-spin` (can be picked by the spin), `data-hero` (the title page's poster) and `data-live` (left alone by updates).
- `js/feel.js` and `css/feel.css` hold the finer touches: the look inside a title when the mouse rests on a poster (or a finger holds it), light that follows the mouse, a cursor for each theme, and the burst on saving. The film banner is `A.spot()` in `js/core.js`. Each theme gives these its own look at the end of its `theme.css`. Everything in the hover card must also be reachable without it.
- Light, Dark and Auto are kept per viewer in `look`, on the device only. `data-shade` on the root is always `dark` or `light`, for dark-mode touches that `light-dark()` can't do.
- `catalogue/` is the weekly job: `fetch.mjs` collects from TMDB, `links.mjs` collects links to each service (GitHub secret `STREAMING_KEY`; skipped without it), `services.mjs` puts the two together, `tone.mjs` scores tone, `build.mjs` writes the files. `.github/workflows/site.yml` runs it and publishes the site. `node catalogue/get-data.mjs` copies the live data for local work.
- `TITLES` holds the main list (about 13,000 well-known titles from 2000 on), then the older ones held to the same bar in `build.mjs`. Ask's files use the same order, so keep it. `fresh()` in `js/core.js` is the one place that applies `S.since`: anything that suggests titles must go through it, and only Ask passes `every`. Lesser-known titles are in `EXTRA`, found only by searching.
- Catalogue data is never committed: TMDB allows it to be kept for six months at most, and git history keeps things forever.
- `themes/<name>/theme.js` and `theme.css`: each theme draws the entire interface from the shared `api`. Themes never read the catalogue directly.
- `js/themes.js` lists every theme (name, one line, fonts, small picture) for Settings. A theme's own files and fonts are fetched only when it's chosen. If they don't load, the current theme stays, or Glass is used at startup.
- `js/kit.js` and `css/kit.css` hold the parts the newer themes share: forms, sliders, lists, settings and the wording slots. A new theme supplies its own words, pages and look. Glass, Desktop and Video shop don't use the kit.
- In theme CSS, `light-dark()` works only for colours. Around a gradient or a number the browser drops the whole line, so use `[data-shade=dark]` for those. Don't name a theme variable `--ink`: covers set it.
- Plain scripts, no framework, no build step. Keep it that way unless there's a strong reason, and ask first.

## New requests from testing the prototype

1. **Light, Dark and Auto in every theme.** All three themes already follow the device through CSS `light-dark()`, and `data-theme` on the root forces one. Add the switch to each Settings screen, remember it per viewer, and design each dark mode properly (the video shop at night, for example).
2. **Trailers.** On the title page, preview the YouTube trailer in place, muted, with a clear button for sound and full size. TMDB's videos endpoint gives the YouTube id. Use the `youtube-nocookie.com` embed, load it only when needed, don't autoplay under reduced motion, and don't cover the player. Hide the area if there is no trailer.
3. **Watchlist that's easy to reach.** "Saved" becomes **Watchlist**, with its own place in every theme's main navigation, one-tap add from any poster, a count, and filters for "what we can stream" and "under 100 minutes".
4. **Links to every service that has it.** Show all options (stream, rent, buy, free), each linking to that title's own page. See "Where to watch".
5. **More animation,** in each theme's own style: shared-poster transitions, the roulette moment on Shuffle, saving to the watchlist, finishing a rating. Motion should answer a tap, not decorate scrolling. Keep it smooth on phones and respect reduced motion.
6. **More intuitive throughout.** The most common actions (pick, save, log) should take one or two taps from anywhere.

**Name:** Movie Roulette. The owner's other idea used a streaming company's trademark, which is risky on a public site.

## Data sources, checked 27 December 2026

Re-check each one's terms and limits before building on it.

- **TMDB:** catalogue, posters, trailers, cast, keywords. Show their required attribution notice and logo. Read the current terms for attribution wording and how long data may be cached.
- **Where to watch:** TMDB's watch-provider data says who has a title but does **not** give direct links, only a TMDB page. It requires crediting JustWatch.
- **Direct links: off for now, the owner's choice on 29 December 2026.** Services show as plain names beside the TMDB page. The code is ready and does nothing until the owner adds `STREAMING_KEY`; when they do, add the credit to the README too (the site adds its own). Don't copy links from TMDB's web pages: its data service leaves them out on purpose. The source would be the Streaming Availability API by Movie of the Night, preferred over Watchmode. Its terms and pricing page say: free plan of 1,000 requests a month with no card and no overage charges, 20 titles a request, data can be kept as long as the site needs it, recommendation and watchlist apps are allowed. They require its full name and a link wherever its data is shown, and forbid using it to train a model or publishing it as a data product of its own. (Watchmode's free plan covers about one title a credit and must be refreshed every 30 days.)
  - TMDB's fresh listing decides what is shown. Links are added to it, kept up to 90 days, and a service only the second source knows about is added if seen in the last 30.
  - Popular titles come first, and a full pass takes several weeks. A service without a known link is shown as plain text beside the TMDB page. Never guess a link.
- **Firebase free plan:** 50,000 reads, 20,000 writes and 20,000 deletes a day, 1 GiB stored. Google sign-in, with security rules that allow only the owner's chosen account.

**Keys:** the site is static, so any key it uses is public. Build the catalogue in a scheduled GitHub Action with keys in GitHub Secrets, and publish only the resulting JSON, split into small files. The Firebase web config is meant to be public; the security rules are what protect the data, so test that a signed-out visitor can't read or write anything.

## Themes

27 so far, and room for more. Each must feel like a different platform: its own layout, navigation, poster style, controls, motion, loading screen and wording. Changing colours and fonts alone is not a theme.

- Research real references first (published design guidelines, photos of real places) and follow them closely. For the Apple-style theme, match Apple's colours, button placement and corner shapes.
- No real logos, brand names, characters or app artwork. Capture the feel.
- Avoid the usual generated look: identical rounded cards, purple gradients, cream with a serif and terracotta, near-black with one neon accent, all-caps labels above headings, fade-up on every section.
- The first three, Glass (`apple`), Desktop (`windows`) and Video shop (`videoshop`): the owner is happy with these, so keep their look.
- The owner found many of the others too alike: same page, different paint. A new or reworked theme needs its own way of browsing Home, and its own shape for the spotlight. Done so far: `gallery` (a wall you walk along), `noir` (an evidence board you drag), `arcade` (a character select), `mac` (windows and a Dock), `guide` (a TV programme grid), `tokyo` (a lane you walk down), `drivein` (a car radio that tunes the screen), `palace` (a stage with acts), `fort` (a pop-up book), `christmas` (an advent calendar), `squash` (a knockout draw), `quest` (a map you travel), `supercar` (a turntable with gears), `streamer` (channels to flick through), `scoreboard` (a league table on turning plates), `pastel` (a hotel lift), `halloween` (portraits by candlelight), `lunar` (scrolls that unroll), `precision` (a measured plot), `street` (a race between titles) `diwali` (a rangoli you turn) and `bar` (a back shelf of bottles, with taps that change it). `magazine` and `retro` still have rows under a main pick, and look different enough. `Kit.steps()` handles the wheel, arrow keys and swipes for a Home that moves a step at a time; `K.sets()` gives it the rows, with the main pick first.
- Each theme's menu is an object from its own world, in its own place: a bell board, lanterns, a filing cabinet, baubles, lift buttons, things on a bar. On laptops they're spread over all four sides, so don't default to a bar along the bottom. Every item must change on hover, change again when pressed, and look open or lit on its own page. Keep `data-act="go:<page>"` and `aria-current` on them. The rules are in each `theme.css` after a comment starting `/* The menu`.
- A Home that moves a step at a time calls `K.ahead(sets, i)`, so the next posters are ready, and marks what should follow a finger with `data-pull`. Move things with `transform`, not by changing a gradient or a variable on a large area: that made Halloween stutter. On laptops these Homes must fit the screen's height, or the wheel scrolls instead of turning the page.
- Their Homes use the laptop layout only when the screen is wider than it is tall, so an upright tablet gets the phone layout.
- A theme's own `data-act` names must not match one in `js/core.js` (such as `look`), or the shared action runs instead.
- The other 24 are built:
  - Clean: `streamer`, `magazine`, `gallery`
  - Software: `retro`, `mac`, `guide`
  - Moods: `fort`, `pastel`, `noir`
  - Places: `drivein`, `palace`, `tokyo`, `bar`
  - Cars: `supercar`, `precision`, `street`
  - Sport: `squash`, `scoreboard`
  - Games: `arcade`, `quest`
  - Holidays: `christmas`, `halloween`, `diwali`, `lunar`

A theme is finished when every screen works at 390px and 1366px, in light and dark, with the detail slider at 0 and 100, by keyboard, and with no sideways scrolling.

## Build order

Stop for the owner's approval after each stage.

1. Run the prototype locally. Replace the names with neutral ids, create the repo, turn on Pages.
2. Catalogue job: TMDB data, tone scores, real posters, trailers, attribution.
3. Sign-in and sync with Firebase. Offer to import what's saved in the browser.
4. The six requests above, in the three existing themes.
5. Ask with a small embedding model in the browser, loaded only when first used, with the key-word matcher as fallback.
6. Where-to-watch links.
7. The other 21 themes, three or four at a time.
8. Final check, then launch.

For every stage, test these in each theme at phone and laptop size: choose a viewer, open a title, log and rate it, edit, delete and undo, rate 20 quick-start titles, ask, shuffle, switch theme.
