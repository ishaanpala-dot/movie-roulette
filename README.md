# Movie Roulette

A movie and TV picker for two people, laid out like a streaming service.

## Run it locally

    node catalogue/get-data.mjs
    python -m http.server 8000

Then open http://localhost:8000. The first command copies the published catalogue into `data/`, and only needs repeating when you want newer titles. The site has no build step.

## The catalogue

`.github/workflows/site.yml` runs every week. It collects titles from TMDB, works out each title's tone, and publishes the result with the site. The data is never committed. It needs one repository secret, `TMDB_TOKEN`.

`CLAUDE.md` holds the decisions and the build plan.

## Credits

This product uses the TMDB API but is not endorsed or certified by TMDB. Where-to-watch listings come from JustWatch.
