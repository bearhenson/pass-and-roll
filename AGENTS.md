# Pass & Roll: Codex entry point

Read `CLAUDE.md` before working: its project constraints, code map, Notion sync and family review workflow apply to Codex too. Use one assistant at a time on this checkout.

## Shared design standard

Read `~/Projects/DESIGN-STANDARD.md`. Its master is Project Docs, Project = All projects, Path = DESIGN-STANDARD.md, in Notion data source `collection://438f3e50-5ea3-81b5-bf59-000bbbfe8aa9`. Keep this reference; do not duplicate the shared policy. `DESIGN.md` records this game's goals, acceptance checks and verification gaps.

## Start here

- `README.md`: features, install and local run instructions.
- `ARCHITECTURE.md`: layers, data ownership and persistence.
- `docs/RULES.md`: scoring authority; ask Scott about unresolved rules.
- `docs/ROADMAP.md`: planned work; a checklist is not proof of implementation.
- `TESTING.md`: automatic and manual checks.
- `CHANGELOG.md` and `docs/adr/`: history and major decisions.
- `docs/FAMILY-GUIDE.md`: family contribution and review process.

## Working rules

- Keep plain HTML, CSS and ES modules, with no build step or dependencies. Keep game rules pure in `src/engine/`; reuse existing UI and physics helpers.
- Preserve saved games, setup, settings and records, including older save migration. Do not clear storage during testing on a player's browser profile.
- Run `npm test`; run locally with `npm start` at http://localhost:8000. No install is needed beyond Node.js and Python 3.
- Preserve offline play. Follow `CLAUDE.md` for runtime files in `sw.js` FILES and cache version changes.
- Before edits, query the Notion masters for Project = Pass and Roll. Follow `~/Projects/.notion-sync/SYNC.md`; new Markdown pages go to Notion before their mirrors. Check the plan again before handoff, and report any unresolved sync actions.
- Use a focused `codex/` branch from current `main`; preserve unrelated local changes. Open draft pull requests for family review. Merging to `main` publishes the game, so wait for the family's play review before merging.
- Update affected docs before committing. Player-visible changes need a CHANGELOG entry; the GitHub Changelog check permits documentation-only changes without one.
- For meaningful interface changes, inspect phone, tablet and desktop layouts and affected accessibility states; record evidence and remaining checks in `DESIGN.md` and `TESTING.md`. Do not treat engine tests as a design audit.

## Project locations

- Mac checkout: `~/Projects/Pass and Roll`
- GitHub: https://github.com/bearhenson/pass-and-roll
- Published game: https://bearhenson.github.io/pass-and-roll/
- Notion: Project Docs, Project = Pass and Roll, Path = each Markdown file's relative path.
