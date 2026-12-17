# Testing Pass & Roll

How to check a change before the family plays it. Someone else in the family plays a change before it's merged.

## Automatic tests

Run `npm test` (Node 18 or later, nothing to install). It uses Node's built-in test runner on `tests/*.test.js`:

| File | What it checks |
| --- | --- |
| `tests/scoring.test.js` | Every box: upper section, 3 and 4 of a kind, full house, straights, 5 of a Kind and chance, Rainbow flushes and Color Full House, the upper bonus at 63, and the Joker rules |
| `tests/game.test.js` | 1 to 4 players, 13 or 17 rounds, three rolls a turn, held dice, turn order and the end of the game, the 100-point 5 of a Kind bonus, and Duplicate mode (same dice for everyone, colors too in Rainbow) |
| `tests/bot.test.js` | Computer players keep good dice and every personality plays a whole legal game |
| `tests/records.test.js` | Badges, family and personal bests, coach hints, and which boxes earn a celebration |
| `tests/physics.test.js` | Thrown dice land showing the rolled values, inside the tray, without overlapping |

Add a test for every scoring rule or bug fix. A rules change updates `docs/RULES.md`, the engine and the tests together. The engine takes an `rng` so a test can fix the dice.

## By hand

1. `npm start`, then open http://localhost:8000.
2. In a phone-width window (375px), check the screens you changed, portrait and landscape, and that tap targets are 44px or bigger.
3. On a real phone, try what a browser can't fake: Shake to roll, the flick, sounds and music, and Calm motion.
4. Play a short game with a computer player to the game-over screen, and check Undo.
5. Check `CACHE` in `sw.js` was bumped and any new file is in `FILES`. Then turn on airplane mode and reload: the game should still open.
