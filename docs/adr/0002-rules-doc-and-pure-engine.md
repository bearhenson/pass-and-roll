# 0002. RULES.md is the source of truth, and the engine stays pure

Date: 2026-12-12 · Status: Accepted

## Context
The game recreates rules the family knows from the iPad, some of them still being checked against it. Rules spread through UI code are hard to check, and random dice make tests flaky.

## Decision
`docs/RULES.md` states the rules. `src/engine/` implements them with no DOM, no storage and no `Math.random` outside `rng` parameters; the UI only draws and handles taps. Any rules change updates RULES.md, the engine and the tests together, and every scoring rule has a test.

## Consequences
- The rules can be read by the family and checked by tests without a browser.
- Duplicate mode and computer players were easy to add, since dice can be seeded.
- A rules question goes to the family, not to a guess in code.
