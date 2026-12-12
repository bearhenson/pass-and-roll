# Pass & Roll: notes for Claude

## What this is
A family pass-and-play dice game that recreates the 2010 EA iPad game the Henson family played on a dedicated iPad mini. It has 1 to 4 players on one device, with **Classic** and **Rainbow** modes. It must run on any phone, tablet or computer, and **must work offline** (trains, planes, vacations).

Several family members of different skill levels build this together with Claude Code. Many are not programmers. So:
- Explain what you changed in plain language, briefly, and say how to try it.
- Prefer small, focused changes. One feature or fix per branch and pull request.
- When a request is ambiguous about **game rules**, ask. Don't guess.

## Hard constraints
- **No build step, no dependencies.** Plain HTML, CSS, and JavaScript ES modules. Anyone should be able to open it with `npm start` (a static server) and nothing else. Don't add frameworks, bundlers, or npm packages without the family agreeing.
- **Offline first.** No network calls, accounts, analytics, ads, or CDNs. Every file the game uses must be listed in `sw.js` `FILES`. **Bump `CACHE` in `sw.js` on every change** so devices pick up the update.
- **Rules live in `docs/RULES.md`.** The engine (`src/engine/`) must match it. Any rules change means updating RULES.md, the engine, and the tests together.
- **Engine stays pure.** `src/engine/` has no DOM, no `Math.random` calls outside `rng` parameters, and no storage. The UI (`src/ui/`) only draws and handles taps.
- **Tests must pass:** `npm test` (Node's built-in test runner). Add a test for every scoring rule or bug fix.
- **Pass-and-play UX matters most:** big tap targets (44px or more), readable at arm's length, works one-handed in portrait on a small phone (iPhone SE width, 375px) up to a desktop. Respect `prefers-reduced-motion`.
- **Keep `README.md` current.** Every change that adds, removes or changes a feature also updates the Features list in `README.md`, in the same commit.
- **Don't use the trademarked name, logo, or artwork** of the original game in anything we publish. In code and the UI, the 50-point box is "5 of a Kind". The app's name is "Pass & Roll" (a working title the family can change).

## Map
- `index.html`, `styles.css`: the page and its look
- `src/ui/app.js`: screens (home, resume, game, pass-the-device, menu, scorecards, game over), saving to localStorage, undo, celebrations
- `src/ui/dice3d.js`: the 3D dice table (CSS 3D cubes), the hold rail, tap targets
- `src/ui/physics.js`: pure dice physics for the roll (bounces, tumbling, landing on the engine's numbers; the last two dice to settle get a corner-spin reveal via `revealSpin`); tested in `tests/physics.test.js`
- `src/ui/sound.js`: sound effects generated with Web Audio (no sound files), mute setting, shared audio context
- `src/ui/music.js`: three original background jazz tracks played live with Web Audio (no audio files)
- `icons/`: home screen icons (PNG)
- `src/engine/scoring.js`: categories, point values (`POINTS`), scoring, Joker rule, totals
- `src/engine/game.js`: game state: create, roll, hold, score, turn order, standings, Duplicate mode's seeded dice
- `src/engine/coach.js`: Coach hints (suggests a box)
- `src/engine/records.js`: family records and badges
- `src/engine/bot.js`: computer players (4 personalities): which dice to hold, which box to score
- `tests/`: engine tests
- `sw.js`, `manifest.webmanifest`: offline support and the home screen app
- `docs/`: rules, roadmap, family guide, and reference photos of the original iPad game

## Workflow
1. Start from an up-to-date `main` and create a branch named for the change (e.g. `rainbow-color-fix`).
2. Make the change, update `README.md` if a feature changed, then run `npm test`.
3. For UI changes, run `npm start`, open http://localhost:8000, and check a phone-width window.
4. Commit with a clear message and open a pull request. Someone else in the family plays it before merging.
