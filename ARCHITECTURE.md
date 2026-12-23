# Rattle architecture

How the game is put together, as of 17 December 2026. The README describes every feature, CLAUDE.md has the file map, and `docs/RULES.md` has the rules; this page is how the parts fit. Big choices and why we made them are in `docs/adr/`.

## The big picture

Rattle (called Pass & Roll until December 2026) is a pass-and-play dice game for 1 to 4 players on one device. It's a static web app (plain HTML, CSS and JavaScript ES modules, no build step or packages) that works offline once opened. Its code is in the public repo `bearhenson/pass-and-roll`, and GitHub Pages serves `main` at https://bearhenson.github.io/pass-and-roll/ (Tier 0), so anything merged to `main` goes live.

## Layers

| Layer | Files | Rules |
| --- | --- | --- |
| Engine | `src/engine/scoring.js`, `game.js`, `coach.js`, `records.js`, `bot.js` | Pure: no DOM, no storage, and randomness only through an `rng` parameter. Must match `docs/RULES.md` |
| Pure helpers | `src/ui/physics.js` | Dice physics that land on the engine's numbers; tested |
| Drawing and sound | `src/ui/dice3d.js`, `src/ui/sound.js`, `src/ui/music.js` | CSS 3D dice and the hold rail, Web Audio sound effects, and three jazz tracks played live in code (no audio files) |
| App | `src/ui/app.js`, `index.html`, `styles.css` | Screens (home, resume, game, pass the device, menu, scorecards, game over), undo, celebrations, saving to `localStorage` |
| Offline shell | `sw.js`, `manifest.webmanifest`, `icons/` | The service worker caches every file in `FILES` under the name in `CACHE`; the manifest makes it a home-screen app |

## What the engine does

- `scoring.js`: the boxes and their points (`POINTS`), the upper bonus at 63, the 5 of a Kind bonus, the Joker rule, and Rainbow's flushes and Color Full House.
- `game.js`: creating a game (Classic, 13 rounds; Rainbow, 17), rolling (three rolls a turn), holding, scoring, turn order and standings. In Duplicate mode a game seed fixes each die by round, roll and position, so every player gets the same dice.
- `bot.js`: four computer personalities (Wise Owl, Daring Dino, Greedy Goat, Sleepy Sloth) choosing dice to hold and boxes to score.
- `coach.js`: the 💡 hint for a good box.
- `records.js`: family bests, personal bests and badges.

## A turn, start to finish

1. A tap on Roll, an upward flick, or a shake asks the engine to roll the dice that aren't held.
2. The engine picks the values (from the seed in Duplicate mode) and returns the new state.
3. `physics.js` throws the dice so they tumble and land on those values; `dice3d.js` draws it and `sound.js` plays the clacks.
4. The scorecard shows what each box would score. The player taps a box and confirms; `app.js` celebrates big boxes, saves, and passes to the next player.

## What it keeps on the device

`localStorage` keys starting `passandroll.`: the game in progress (`game.v2`), the player setup (`setup.v2`), settings (`settings.v1`) and family records (`records.v1`). Older `v1` saves are carried forward.

## Outside services

None. No network calls, accounts, analytics, ads or CDNs.

## Dependencies

None to run it. Node's built-in test runner runs the tests (`npm test`), and Python's `http.server` serves it locally (`npm start`).

## Related projects

Liar's Dice copied this game's dice, physics, sounds and look, back when it was called Pass & Roll. It never changes Rattle; fixes are copied across by hand.

## Local device preview

npm run preview runs tools/serve.py, a Python standard-library HTTPS server on port 8444. It reads the public file list from sw.js and exposes only those files plus sw.js through a temporary directory whose links follow local edits. Hidden paths, traversal and links outside the project are rejected. Documentation, Git metadata, tests, tools and audit fixtures are excluded.

The server reuses the existing Mac development certificate outside the repository; it does not change game hosting or add runtime dependencies. Certificate material is excluded by .gitignore. tools/test-preview.py checks the public-file boundary. See docs/LOCAL-HTTPS.md and decision 0004.
