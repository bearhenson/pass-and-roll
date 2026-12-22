# Pass & Roll design baseline

## Status and authority

This baseline documents existing code and intended acceptance checks during Codex onboarding on 22 December 2026. It is not a completed visual or accessibility audit. Notion Project Docs, Project = Pass and Roll, Path = DESIGN.md is the master; this file is its mirror.

Follow the shared DESIGN-STANDARD.md master (Project = All projects, same data source `collection://438f3e50-5ea3-81b5-bf59-000bbbfe8aa9`), mirrored at `~/Projects/DESIGN-STANDARD.md`. Consult relevant Apple Human Interface Guidelines and WCAG 2.2 when changing interactions.

## Players and personality

Family members of different ages share one phone, tablet or computer, with one to four human or computer players. Primary goals are to start quickly, understand whose turn it is, hold dice confidently, choose a score without accidental commitment, and resume offline without losing progress.

Keep the warm game-night identity: felt table, dice cup, tumbling dice, animal avatars, expressive colors, optional jazz and score celebrations. Delight must support readable controls and clear feedback.

## Key flows

- Setup: choose Classic or Rainbow, optional Duplicate, players and animals; start with Let's roll.
- Turn: roll using the button or cup; optionally use flick or shake; hold dice; select a score and confirm. Preserve button alternatives to gestures.
- Recovery: cancel a score selection, undo the last score until the next roll, confirm before ending a game, resume a saved game after closing the app.
- Handoff and completion: clearly identify the next human, allow computer turns, then show final standings and device-local records.
- Offline: show readiness after caching; saved play must remain usable without a connection. Explain unavailable browser capabilities through accessible feedback.

## Responsive acceptance

Support 375px phone width through tablet and desktop, portrait and landscape, safe areas and changing browser height. Phone landscape places the table and Roll control beside the scorecard. Larger sheets should use available width; long scorecards and enlarged text must leave essential actions reachable.

Use phone, tablet and desktop browser sizes for review. Actual family hardware and a project-specific primary device list still need confirmation; Earthword's named devices are not automatically Pass & Roll's review devices.

## Accessibility acceptance and known gaps

- Aim for 44 CSS px touch targets, readable labels, sufficient text and control contrast, visible keyboard focus and meaningful screen-reader names. Measure them during rendered review rather than relying on README claims.
- Dialogs need sensible focus entry, contained navigation, Escape dismissal where appropriate and focus restoration. Existing overlay code rebuilds HTML without explicit focus management; keyboard and screen-reader behavior needs review.
- Essential feedback must work with sound muted and calmer animation. Rainbow uses shapes as well as color.
- Current implementation intentionally uses the game's Calm motion switch and ignores the system Reduce Motion preference. This predates the shared standard's reduced-motion expectation and remains an unresolved design exception; do not silently change it or claim accessibility conformance.
- Test larger text, zoom, long labels, reduced transparency, muted audio and browser capability failures. Saving failures are currently caught silently; the recovery experience needs review.

## Onboarding evidence and remaining work

- Code and documentation reviewed: pure scoring and turn engine, seeded Duplicate dice, bots and coach, records, persistence, UI event flow, dice rendering and physics, sound/music, service worker and manifest.
- `npm test`: 31 tests passed on 22 December 2026, covering scoring, turns, Duplicate, bot games, records, coach and physics.
- Local baseline `main` at d6eb410 matches GitHub main. GitHub reports no open issues or pull requests; Pages deployment for that commit succeeded. The committed workflow checks CHANGELOG coverage; it does not run the Node tests.
- Four icon PNGs were already modified before onboarding and have not been changed or included in onboarding work.
- Notion rule answers confirm Color Full House = 15 and five matching colors score a flush, not Color Full House. Joker applicability to color boxes is answered yes; combined number/color bonuses and original scorecard order still require investigation.
- Rendered phone/tablet/desktop review, complete human playthrough, offline reload, installation/update behavior, contrast measurements, keyboard/screen-reader review and real-device shake/flick/audio checks remain unverified in this onboarding.

Before a meaningful interface release, record sizes, orientations, states, measured observations and defects here and in TESTING.md, and obtain family play review before merging.
