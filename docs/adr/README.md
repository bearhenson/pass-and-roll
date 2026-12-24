# Decision records

Short notes on the big choices in Rattle: what we decided, why, and what it costs us. One file per decision, numbered in order. When a decision changes, write a new record that replaces the old one, and mark the old one "Replaced by" the new number rather than deleting it.

| No. | Decision | Status |
| --- | --- | --- |
| 0001 | `0001-offline-no-build.md`: offline first, with no build step or packages | Accepted |
| 0002 | `0002-rules-doc-and-pure-engine.md`: `docs/RULES.md` is the source of truth, and the engine stays pure | Accepted |
| 0003 | `0003-original-name-and-art.md`: our own name and art, not the original game's | Accepted; name updated by 0006 |
| 0004 | `0004-local-https.md`: trusted local HTTPS device review with public assets only | Accepted |
| 0005 | `0005-mit-license.md`: MIT License, copyright 2026 Scott Henson | Accepted |
| 0006 | `0006-rattle-name.md`: the game is called Rattle | Accepted |
| 0007 | `0007-player-cups.md`: each player's cup is kept on the device, under their name | Accepted |
| 0008 | `0008-ponytail-coding-rules.md`: Claude writes code by the Ponytail rules, kept in `docs/PONYTAIL.md` | Accepted |

## Writing a new one

Name it `docs/adr/NNNN-short-title.md` with the next number, create its Project Docs page in Notion first, and add a row above. Each record has:
- a title with its number, and a line with the date and status (Proposed, Accepted, or Replaced by NNNN)
- **Context:** the problem and what pushed us to decide
- **Decision:** what we chose, in a sentence or two
- **Consequences:** what gets easier, what gets harder, and what we gave up
