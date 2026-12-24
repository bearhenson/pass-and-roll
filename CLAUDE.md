# Rattle: notes for Claude

## What this is
A family pass-and-play dice game that recreates the 2010 EA iPad game the Henson family played on a dedicated iPad mini. It has 1 to 4 players on one device, with **Classic** and **Rainbow** modes. It must run on any phone, tablet or computer, and **must work offline** (trains, planes, vacations).

Several family members of different skill levels build this together with Claude Code. Many are not programmers. So:
- Explain what you changed in plain language, briefly, and say how to try it.
- Prefer small, focused changes. One feature or fix per branch and pull request.
- When a request is ambiguous about **game rules**, ask. Don't guess.

## How to write code: Ponytail
`docs/PONYTAIL.md` holds the Ponytail rules ([github.com/DietrichGebert/ponytail](https://github.com/DietrichGebert/ponytail), MIT license): solve the whole problem with the least new code, reuse what's already here, add nothing nobody asked for, and end each reply with what you skipped and any risk. Follow it for every code change. Where it and this file differ, this file wins: the tests, README, CHANGELOG, decision records and Notion steps below are part of finishing a change, never "extra". Don't edit `docs/PONYTAIL.md` except to update it from Ponytail. The next line loads it into every Claude Code session:

@docs/PONYTAIL.md

## Hard constraints
- **No build step, no dependencies.** Plain HTML, CSS, and JavaScript ES modules. Anyone should be able to open it with `npm start` (a static server) and nothing else. Don't add frameworks, bundlers, or npm packages without the family agreeing.
- **Offline first.** No network calls, accounts, analytics, ads, or CDNs. Every file the game uses must be listed in `sw.js` `FILES`. **Bump `CACHE` in `sw.js` on every change** so devices pick up the update.
- **Rules live in `docs/RULES.md`.** The engine (`src/engine/`) must match it. Any rules change means updating RULES.md, the engine, and the tests together.
- **Engine stays pure.** `src/engine/` has no DOM, no `Math.random` calls outside `rng` parameters, and no storage. The UI (`src/ui/`) only draws and handles taps.
- **Tests must pass:** `npm test` (Node's built-in test runner). Add a test for every scoring rule or bug fix.
- **Pass-and-play UX matters most:** big tap targets (44px or more), readable at arm's length, works one-handed in portrait on a small phone (iPhone SE width, 375px) up to a desktop. The full 3D roll plays on every device; movement is turned down only by the game's own **Calm motion** switch in the Menu, not the phone's Reduce Motion setting.
- **Keep `README.md` current.** Every change that adds, removes or changes a feature also updates the Features list in `README.md`, in the same commit.
- **Don't use the trademarked name, logo, or artwork** of the original game in anything we publish. In code and the UI, the 50-point box is "5 of a Kind". The app's name is "Rattle" (it was "Pass & Roll" until December 2026; the repo is now `bearhenson/rattle` and the game is at https://bearhenson.github.io/rattle/; the Notion project label and saved-game keys keep the old name; the Mac folder is `~/Projects/Rattle`).

## Map
- `index.html`, `styles.css`: the page and its look
- `BRAND.md`: the name, tagline, logo, app icon, colors and lettering
- `src/ui/app.js`: screens (home, resume, game, pass-the-device, menu, scorecards, game over), saving to localStorage, undo, celebrations
- `src/ui/dice3d.js`: the 3D dice table (CSS 3D cubes), the hold rail, tap targets
- `src/ui/physics.js`: pure dice physics for the roll (bounces, tumbling, landing on the engine's numbers); tested in `tests/physics.test.js`
- `src/ui/cups.js`, `cupshape.js`: the dice cup, its colors and its curved shape
- `src/ui/stickers.js`: making stickers and wrapping them around the cup
- `src/ui/cupstore.js`: whose cup is whose, and how much room cups may use (pure)
- `src/ui/cupeditor.js`: the sheet for decorating a cup
- `src/ui/shake.js`: when shaking the device or holding Roll starts and stops (pure)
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

## Docs live in Notion
Notion is the master copy of every Markdown file in this project: README, `CLAUDE.md`, ROADMAP, `docs/` and any other `.md` file. Scott reads and edits them in his **Claude Projects › Project Docs** database in Notion (data source `collection://438f3e50-5ea3-81b5-bf59-000bbbfe8aa9`): one page per file, with **Project** set to **Pass and Roll** and **Path** set to the file's path in this folder.
- **Start of a session that changes this project:** bring in Scott's Notion edits first. Query Project Docs for this project and update any file whose page changed since the file was last synced.
- **New Markdown file** (a ROADMAP, a plan, notes, anything `.md`): create its Project Docs page first, then write the file to match it. A new `.md` file isn't done until its page exists.
- **Changed Markdown file:** update its Notion page as part of the change. Never leave a doc change that isn't in Notion.
- If Notion can't be reached, tell Scott, and put the doc in Notion as soon as it can be reached.
- **Keep `CHANGELOG.md` and the decision records in `docs/adr/` current.** In the same commit as the work, add a line to the CHANGELOG (under today's date, or the next version) for every change people will notice, and add a decision record, listed in `docs/adr/README.md`, for every big choice, such as a new host, dependency, data source or rule. Both go to Notion first, like every other doc. The **Changelog** check fails a pull request that changes code without touching `CHANGELOG.md`; for a change nobody will notice (a refactor, a test), add the `no changelog` label instead.
- On Scott's Mac, `~/Projects/.notion-sync/SYNC.md` has the steps and a helper that does them.

## Hosting
**This project:** Tier 0: an installable web app on GitHub Pages, served from the public repo `bearhenson/rattle` (branch `main`, root folder), live at https://bearhenson.github.io/rattle/. The old https://bearhenson.github.io/pass-and-roll/ link stopped working when the repo was renamed on 22 December 2026.

Scott's hosting strategy applies (Notion: Project Docs › Notion Claude Projects › `docs/HOSTING.md`). When this project needs something its host can't do, pick the lowest tier that works:
1. Everything happens in the browser: GitHub Pages (Tier 0).
2. API data that needs a key: fetch it ahead of time with a scheduled GitHub Action (Tier 1).
3. A key, shared data or live play at the moment someone uses it: add a Cloudflare Worker (Tier 2).
4. Accounts, payments or a business: plan it with Scott first (Tier 3).
5. A desktop app: an installable web app first; otherwise Swift (Mac) or Tauri (Mac and Windows), shipped on GitHub Releases and signed before it goes beyond Scott.

Keep the "This project" line current when the host changes.

## Local device review

Use npm run preview for iPhone/iPad testing from this Mac. It serves the checked-out game's public offline assets over HTTPS on port 8444 using the existing certificate in ~/Library/Application Support/Earthword Preview/. Open https://Scotts-MacBook-Air-2.local:8444/ on devices on the same Wi-Fi and keep the Mac awake.

Read docs/LOCAL-HTTPS.md before restarting or handing off the preview. Keep certificate material outside Git; do not change trust settings or regenerate the CA. This preview does not publish the game. Scott completed his iPhone mini/Mac mini review and authorized publication of the current responsive iteration on 22 December 2026. Future changes still follow the project review workflow; the dedicated accessibility work remains deferred.
