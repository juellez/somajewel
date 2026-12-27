# Games

Games are "expansion packs" for SomaJewel: each is its own web app in a folder
here, reached by a direct link (e.g. `/app/games/tarot-spider/`), deployed with
the app.

Each game folder has a `game.json`:

```json
{ "name": "Tarot Spider", "description": "…", "table_prefix": "ts", "icon": "sparkle" }
```

`icon` is a name from `assets/icons.svg` (default `sparkle`). Games are
listed in SomaJewel's Settings, each opening in a new window, with when you
last practiced there.

The folder name is the game's id (lowercase letters, digits and dashes). It's
what Interstitials record as their `source`.

## What a game gets from SomaJewel

- **Sign-in.** Games are on the same site, so the SomaJewel (WordPress) login
  works as-is. `assets/games/hub.js` asks the hub who's signed in.
- **The mood check.** `hub.moodCheck()` with `assets/games/mood-check.css`:
  the same moods, icons and look as SomaJewel's.
- **Interstitials.** `hub.logInterstitial({ mood, note })` logs a somatic
  practice done in the game, as it happens. It counts like any practice in
  SomaJewel (a rep, and a practice day), shows as "Interstitial · <game>", and
  can't be logged from inside SomaJewel. If the hub can't be reached, it waits
  in the browser and is sent later (accepted up to 48 hours late, still for
  the day it happened).
- **Its own data, in its own tables.** A game's PHP requires
  `app/bootstrap.php`, then uses `usp_game_user()` (the signed-in user, or a
  401) and `usp_game_table($prefix, $name)` (e.g. `wp_usp_ts_stats`). The game
  creates and updates its own tables; SomaJewel knows nothing about them.

See `lib/games.php` and `api.php` (`session`, `interstitial`).

## Games here

- [`tarot-spider/`](tarot-spider/): Tarot Spider.
  - **Guests** play as before; everything is saved in the browser. The menu
    and the interlude offer "Sign in with SomaJewel".
  - **Signed in**, stats, settings and readings are saved to
    `wp_usp_ts_data` (`tarot-spider/api.php`, which creates the table) and
    follow you to any device. The first sign-in uploads what that browser
    has; after that the server's copy wins. The game in progress stays in
    the browser.
  - **Interstitial:** in the interlude, choosing the somatic option ("Three
    more slow breaths") shows SomaJewel's mood check. Picking a mood logs
    it; the note starts with your reflection from that game's reading.

## Fresh files after each deploy

Phones saved to the home screen keep old copies of a game's files. So in a
game's `index.html`, every stylesheet, script and module address ends in
`?v=__BUILD__`, and the deploy replaces `__BUILD__` with the commit. Modules
are listed in the page's import map, so imports between them get the
version too: **add each new module file there.** Content files the game fetches
(`content/*.json`) get the same tag from the build in `main.js`'s own address. SomaJewel's link to a game
carries the same `?v=`, so the page itself is fetched fresh.

## Tests

Pure logic (no page) has tests under `tests/` at the repo root, outside `app/`
so they never deploy. Run them from the repo root with Node 20 or newer:

    node --test 'tests/**/*.test.mjs'
