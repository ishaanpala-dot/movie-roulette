# Movie Roulette

A movie and TV picker for two people, laid out like a streaming service.

## Run it locally

    node catalogue/get-data.mjs
    python -m http.server 8000

Then open http://localhost:8000. The first command copies the published catalogue into `data/`, and only needs repeating when you want newer titles. The site has no build step.

## The catalogue

`.github/workflows/site.yml` runs every week. It collects titles from TMDB, works out each title's tone, and publishes the result with the site. The data is never committed. It needs one repository secret, `TMDB_TOKEN`.

## Sign-in and sync

The site works without signing in, saving to the browser. Signing in with Google shares everything between devices through Firestore. Each Google account gets its own private profile. A one-time code in Settings links another account to the same one. The security rules in `firestore.rules` enforce this: after changing them, paste the file into the Firebase console and publish. `signUpsOpen` in the console turns new accounts off.

`CLAUDE.md` holds the decisions and the build plan.

## Credits

This product uses the TMDB API but is not endorsed or certified by TMDB. Where-to-watch listings come from JustWatch. Links to each service, and some listings, are provided by [Streaming Availability API by Movie of the Night](https://www.movieofthenight.com/about/api).
- Ask uses a small language model made from [potion-base-4M](https://huggingface.co/minishlab/potion-base-4M) by Minish (MIT licence). It runs in the browser, so what you type stays on your device.
