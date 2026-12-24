# Testing Rattle

How to check a change before the family plays it. Someone else in the family plays a change before it's merged.

## Automatic tests

Run `npm test` (Node 18 or later, nothing to install). It uses Node's built-in test runner on `tests/*.test.js`:

| File | What it checks |
| --- | --- |
| `tests/scoring.test.js` | Every box: upper section, 3 and 4 of a kind, full house, straights, 5 of a Kind and chance, Rainbow flushes and Color Full House, the upper bonus at 63, and the Joker rules |
| `tests/game.test.js` | 1 to 4 players, 13 or 17 rounds, three rolls a turn, held dice, turn order and the end of the game, the 100-point 5 of a Kind bonus, and Duplicate mode (same dice for everyone, colors too in Rainbow) |
| `tests/bot.test.js` | Computer players keep good dice and every personality plays a whole legal game |
| `tests/records.test.js` | Badges, family and personal bests, coach hints, and which boxes earn a celebration |
| `tests/cups.test.js` | Stickers stay on the cup and bend around it, each player gets their own cup back, saved cups never use up the room for the game, and every script is listed in `sw.js` |
| `tests/shake.test.js` | When a shake or a hold starts, keeps rattling and pours |
| `tests/physics.test.js` | Thrown dice land showing the rolled values, inside the tray, without overlapping |

Add a test for every scoring rule or bug fix. A rules change updates `docs/RULES.md`, the engine and the tests together. The engine takes an `rng` so a test can fix the dice.

## By hand

1. `npm start`, then open http://localhost:8000.
2. In a phone-width window (375px), check the screens you changed, portrait and landscape, and that tap targets are 44px or bigger.
3. On a real phone, try what a browser can't fake: Shake to roll, holding Roll, adding a sticker from the emoji keyboard and a photo, the flick, sounds and music, and Calm motion.
4. Play a short game with a computer player to the game-over screen, and check Undo.
5. Check `CACHE` in `sw.js` was bumped and any new file is in `FILES`. Then turn on airplane mode and reload: the game should still open.

## Local design audit — 22 December 2026

Full findings, device matrix, evidence and proposed acceptance checks are in docs/DESIGN-AUDIT.md. The local screenshot review is artifacts/design-audit-2026-12-22/review.html, served at http://127.0.0.1:8013/artifacts/design-audit-2026-12-22/review.html while the audit server is running.

- All 31 Node tests passed.
- Browser viewport review covered 375 × 812/635 and 812 × 375/295 phone views, 744 × 1133 and 1133 × 744 iPad views, 1440 × 800 representative Mac, 507 × 744 split view and 320 × 568 narrow reflow.
- Exercised two/four players, long names, Classic/Rainbow rolls, holding, score confirmation, Undo, handoff, resume, menu quit cancellation, scorecards, records and a synthetic near-complete Rainbow game through actual final scoring and badge results.
- CSS root text enlargement to 200% exposed overlapping music labels, phone horizontal overflow and an unusably compressed landscape dice area. This is not a native Dynamic Type or browser zoom certification.
- Keyboard review confirmed focus behind open Menu, background die activation and missing Escape dismissal. Reference contrast calculations exposed enabled zero text at 2.17:1. Music/shake choices are 38px high; short-landscape dice targets shrink below the project's 44px aim.
- With the local server stopped, cached reload and resume retained the exact held die and remaining roll count. The audit server was then restarted.
- Sound mute and Calm settings changed state; Calm rolling completed. Actual audio quality was not assessed.
- No runtime fixes, commits, pushes or deployment were made for this audit. Existing icon changes remain untouched.
- Physical iPhone/iPad Safari, actual safe areas and browser bars, VoiceOver, hardware gestures/audio, installed mode/update behavior, every celebration, permission/storage failure rendering and a full human/bot playthrough remain pending. Findings are not a conformance claim.

For repeatable local review, fixtures.html in the evidence directory creates disposable final-turn data only on the dedicated audit origin; app-text200.html imports the actual app with a 200% root font. Do not use the fixture against a player's normal saved-game origin.

## Responsive iteration 1 — local review, unreleased

Implemented on codex/responsive-local-review; see docs/DESIGN-AUDIT.md for the finding-by-finding scope and evidence.

- npm test: 35 passed. New tests run the actual UI handlers to check saved-game retention/replacement, paused-action guards and storage/motion recovery; a DiceTable layout check verifies the die-size floor and non-overlap after rotation.
- python3 tools/test-preview.py: two passed, covering live public assets and rejection of hidden/traversal/external-symlink paths.
- JavaScript syntax checks and git diff --check passed.
- Rendered normal-text checks covered 375 × 635, 812 × 375/295, 744 × 1133, 1133 × 744, 1440 × 800, 507 × 744 and narrow-grid behavior. The final 812 × 295 HTTPS view fits without page overflow, with Roll at y237–289 and projected die targets at least 48px high.
- Verified lower score selection without a header jump, persistent dialog return actions, wider comparisons, compact handoff, saved-game replacement confirmation, and collapsed/expanded badge-rich results using an isolated synthetic final-turn fixture.
- Verified a full 3D roll, hold/reroll, score, pass and Undo on the HTTPS device-preview origin; Undo restored the held die and roll count.
- HTTPS certificate verification passed for the 19 public game URLs. Git metadata, Markdown, a private-key path, preview source and audit fixture URLs returned 404. The preview also opened in the Mac browser.
- Physical iPhone/iPad review remains pending. Dedicated contrast, keyboard/focus/screen-reader, OS motion/transparency and comprehensive 200% text work is deferred at Scott's request.
- No commit, push or release was made. Existing icon edits were preserved.

Run npm run preview, then open https://Scotts-MacBook-Air-2.local:8444/ on the devices on the same Wi-Fi. Keep the Mac awake; use docs/LOCAL-HTTPS.md for restart and review steps.

## Release verification — 22 December 2026

- Scott reported that the update looks good on his iPhone mini and Mac mini and explicitly authorized publishing to main. This is user-reported device review; it does not certify the untested iPad or every Safari/hardware state.
- npm test: 36 passed. The additional release check proves that published audit fixtures cannot overwrite a player's saved game; fixture writes are restricted to the isolated local audit origin.
- Both Python public-preview tests, JavaScript syntax checks and git diff --check pass.
- All four updated PNG icons have their expected dimensions: 180, 192, 512 and 512 pixels square. Scott explicitly approved including them.
- MIT License added with Copyright (c) 2026 Scott Henson.
- The dedicated accessibility work remains deferred by Scott's decision. Detailed iPad, VoiceOver and hardware verification remain open.
