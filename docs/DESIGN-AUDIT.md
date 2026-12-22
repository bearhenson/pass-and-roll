# Pass & Roll design audit — 22 December 2026

## Verdict and review status

The game has a distinctive, appealing family game-night identity. Keep the felt, wooden rim, plum cup, animal seats, warm paper, expressive dice and optional music. It is not yet consistently great across Scott's three devices: the main problems are loss of scoring context on phones, undersized dice in short landscape windows, inaccessible modal behavior, and layouts that fail to use larger screens.

This is an audit and proposal, not an implemented redesign or release approval. Runtime game files are unchanged. No commit, push, pull-request update or deployment was made for this audit. Baseline: local branch `codex/project-onboarding`, commit `81efd2f`. The four pre-existing icon changes were preserved.

The local screenshot review is `artifacts/design-audit-2026-12-22/review.html`, served at http://127.0.0.1:8013/artifacts/design-audit-2026-12-22/review.html while the local server is running. Evidence is in that directory. Synthetic final-turn and enlarged-text fixtures are clearly marked and use only this isolated test origin.

## Scope and method

Applied Scott's shared design standard and consulted Apple layout/accessibility guidance, WCAG 2.2 and the WAI modal dialog pattern. The earlier Earthword review reinforced three relevant lessons: keep actions reachable in long dialogs, use landscape width deliberately, and never solve enlarged text by making the game too small.

All views were rendered in the Mac's in-app browser. These are CSS viewport probes, not physical iPhone/iPad testing, Safari certification or native Dynamic Type tests. Safe-area insets were not emulated. Smaller heights approximate browser-bar pressure, not an exact Safari toolbar configuration. MacBook Air model year and display scaling are unconfirmed.

| Target | Viewports checked | Assessment |
| --- | --- | --- |
| iPhone 13 mini portrait | 375 × 812; 375 × 635 | Normal text fits horizontally. Rainbow requires substantial page scrolling, separating dice, selected box and confirmation. |
| iPhone 13 mini landscape | 812 × 375; 812 × 295 | Split layout is a good foundation. Short height makes dice too small; handoff requires scrolling. |
| iPad mini 6 portrait | 744 × 1133 | Comfortable normal-text board and readable scorecard; constrained to a 560px-wide composition. |
| iPad mini 6 landscape | 1133 × 744 | Split game fits at normal text. Menus and scorecards remain narrow; long content hides return actions. |
| MacBook Air representative window | 1440 × 800 | Play fits, but fixed-height columns separate Roll from the tray and leave excess empty scorecard space. Sheets and results remain phone-width. |
| iPad/window stress | 507 × 744 | Reflows without page-wide horizontal overflow at normal text; scoring still requires scrolling. |
| Narrow/reflow stress | 320 × 568 | Normal text fits horizontally; upper score boxes become 39px wide. |
| Enlarged-text stress | 200% root text at 375 × 635, 812 × 375, 1133 × 744, 1440 × 800 | Overlapping choices, horizontal overflow on phone, and an unusably compressed landscape dice area. |

Checked first use, two and four human players, long names, Classic and Rainbow rolls, holding, score selection/confirmation, pass screen, Undo, resume, menu, quit cancellation, scorecard comparison, empty/populated records, final results with many badges, muted/Calm settings, keyboard focus and radio behavior, and cached recovery after stopping the local server. A synthetic near-complete Rainbow game exercised the actual final scoring/records/results path; it was not a complete 68-turn human playthrough.

## Findings, in priority order

### Must fix before design sign-off

1. **A paused game can still change behind the menu.** Opening Menu leaves focus on its trigger; Tab moves to a die behind the overlay. Pressing Enter on Die 1 while Menu is open changed its label from “Tap to hold” to “held. Tap to put it back.” Escape did not dismiss Menu. The background remains in the accessibility tree. Fix focus entry, contained Tab order, Escape and restoration together; make background controls inert and guard game actions while an overlay is active. Preserve focus when settings redraw. This affects every device, especially Mac keyboard and assistive-technology users. Sources: `src/ui/app.js:481`, `src/ui/app.js:738`, `src/ui/dice3d.js:78`.

2. **Enlarged text can remove the game from view.** With 200% root text at 375 × 635, game content became 394px wide in a 375px viewport. Music labels overlap; Lounge needs about 121px inside a 68px choice. At 812 × 375, enlarged instructions, headers and controls squeeze the dice area until dice are not visible in the rolled screenshot and the HOLD rail overlaps the hint. This was a CSS text-enlargement probe, not OS Dynamic Type or browser zoom certification. Allow choice groups and score grids to wrap, let rows grow, and switch away from the forced split composition when its remaining play area is too small. Keep a readable dice minimum and permit intentional scrolling. Sources: `styles.css:502`, `styles.css:560`, `src/ui/app.js:546`.

3. **Valid zero scores look unavailable and fail measured contrast.** Enabled zero numerals use #b4adbf on white: 2.17:1, below even the 3:1 large-text threshold. Their ordinary labels measure 4.45:1; bonus progress on paper measures 4.27:1, below 4.5:1. A zero is a legitimate move, sometimes the only one, so it must remain readable and clearly actionable. Darken the muted palette and distinguish available, selected and already-scored boxes by more than fading. Keep disabled states separate. Source: `styles.css:349`; calculations: `contrast-measurements.json`.

4. **Starting a new game discards the saved game before setup is complete.** From Welcome back, Start a new game immediately opens setup without warning; its shared handler calls `setGame(null)`. Changing one's mind or reloading after entering setup cannot restore that saved game. Menu's End this game correctly offers Keep playing, so protection is inconsistent. Reuse the existing confirmation treatment, or preserve the old save until the replacement game actually starts. Source: `src/ui/app.js:724`. Verified with disposable audit data.

### Should fix for a great cross-device experience

5. **Phone scoring loses the context of the choice.** At 375 × 635, selecting Chance moves the page back toward the header: Confirm appears around y369–427 while the selected Chance box is around y694–756, below the viewport. Focus also falls to the document when the tile is replaced. The six-row Rainbow lower section extends the page to about 988px with four players. Stop scrolling the whole document to the current player chip on every redraw; confine chip scrolling to its own strip. Keep the roll/confirm action available while the scorecard scrolls and retain the selected tile's focus. Avoid adding a second competing confirmation mechanism. Source: `src/ui/app.js:308`. Evidence: `iphone-short-score-selected.jpg`.

6. **Short landscape shrinks dice below comfortable touch size.** At 812 × 295, projected die targets measured roughly 39–41px wide and 36–37px high, below the project's 44px aim. The cup was about 42px wide. Normal 812 × 375 is much better. Do not obtain a one-screen fit by shrinking essential game pieces indefinitely: preserve larger targets and recover space from repeated turn/instruction text; allow the secondary panel to scroll. At 320px width, upper score boxes are 39px wide; use fewer columns when necessary. This is below Scott's 44px design target, not automatically a failure of WCAG's separate 24px minimum. Sources: `styles.css:560`, `src/ui/dice3d.js:250`.

7. **Handoff is oversized in phone landscape.** A 13-character name, Alexandrianna, wraps across two lines in the fixed narrow pass panel. At 812 × 375, I've got it! begins near y408, outside the first view; at 295px height it is farther out. Scrolling does work, and tapping the pass background also continues, so this is a discoverability/reach problem rather than a dead end. Use a compact landscape handoff: avatar/name together, score secondary, action visible immediately; preserve the joyful color and animal. Source: `styles.css:423`. Evidence: `iphone-landscape-pass-long-name.jpg`.

8. **Menus and scorecards remain phone-shaped on iPad and Mac.** At 1440 × 800, the scorecard dialog is only 560px wide. Four long names truncate, and Rainbow's approximately 974px content puts Done near y994, outside the viewport. At 375px width the table scrolls horizontally from 351px of visible space to 431px of content. That horizontal table scrolling is legitimate; missing persistent headers and closing controls make it harder. Keep a visible close/return action, sticky player headers and row labels where needed. Widen landscape tablet/Mac sheets and group menu sections into balanced columns when space allows. Use row-header semantics in the score table. Sources: `styles.css:381`, `src/ui/app.js:391`. Evidence: `macbook-scorecards.jpg`.

9. **A great game ends as a long badge list.** In a synthetic, badge-rich four-player result, the Mac card stays 420px wide and grows to about 1029px tall; Play again is near y855, below an 800px window. On phone portrait the card grows to about 1349px and Play again is near y1175. Short landscape already puts actions beside scores, an existing pattern worth extending to wider screens. Lead with winner, standings and replay; disclose badge details beneath or in expandable groups. Keep celebrations and newly earned badges, but prevent them from dominating the next step. Source: `styles.css:438`. Evidence: `macbook-gameover-badges.jpg`.

10. **First use spends too much space before the primary task.** With the default two players at 375 × 812, Let's roll begins near y861. At 812 × 375, the initial right panel is all game options; player setup and Start are below view. This is scrollable, not broken, but advanced Duplicate and Music get priority over entering a game. Retain the toy dice and wordmark with a more compact phone hero; put mode and players together and keep Start close. Move optional music/advanced choices behind a clear disclosure or below the primary setup. Evidence: `iphone-portrait-home.jpg`, `iphone-landscape-home.jpg`.

11. **Large-screen gameplay fits, but its proportions feel disconnected.** On the Air, the left column reserves about 605px between header region and Roll; the rendered table sits in the middle while Roll is at the bottom of the window. The right card stretches to 784px despite much shorter content, leaving a large blank area. Use height as well as width when choosing layout. Keep the tray, hold rail and Roll as a coherent play group, align scorecard content deliberately, and retain some background breathing room. This is a composition issue, not a normal-text overflow failure. Evidence: `macbook-rainbow.jpg`. Source: `styles.css:560`.

12. **Accessibility details lag behind the otherwise friendly controls.** Music/shake choices are 38px high. Radio groups expose radio roles but ArrowRight on Music Off leaves Off selected; there is no matching arrow-key implementation. All score tiles are rebuilt on selection and settings are rebuilt on changes, losing focus. The ordinary play hint and turn text are outside the sole live region, while the entire overlay region is live. Make choice groups keyboard-complete with comfortable targets, preserve the operated control and announce a concise turn/roll/score status rather than a whole dialog. Sources: `styles.css:502`, `src/ui/app.js:308`, `src/ui/app.js:481`, `index.html:19`. Actual VoiceOver speech remains untested.

13. **Motion, transparency and some accent colors need an explicit accessibility decision.** Code deliberately ignores system Reduce Motion; Calm motion works when selected. There is no reduced-transparency rule. Keep full physics as the expressive default for people who want it, but recommend initially honoring the system preference and allowing an explicit game override. Avoid blur-dependent separation. Reference white-on-orange and white-on-teal seat colors measure only 2.35:1 and 2.24:1; yellow focus against white is 1.55:1. The pass background is a gradient, so those reference ratios are not a full pixel audit of every location. Use dark text or a reliable backing where bright seat colors carry text, and use a dark focus ring on paper. Sources: `src/ui/app.js:36`, `styles.css:72`, `styles.css:423`.

14. **Unavailable saving and motion permissions are silent.** Storage exceptions are swallowed; the UI can continue as though progress is saved. Shake permission denial/rejection also provides no useful explanation. Reuse a small status treatment to say progress cannot be saved, or shake is unavailable and Roll remains available. Keep normal play unblocked. These failure paths were reviewed in source, not simulated on physical devices. Sources: `src/ui/app.js:27`, `src/ui/app.js:851`.

## Recommended direction

**A. Repair the foundations first.** Fix findings 1–6 and consistent dismissal/return actions from 8. Preserve the current palette's personality while correcting contrast. This addresses mistakes, accessibility and phone scoring without replacing the visual identity.

**B. Make each size feel intentional.** Then compact phone setup/handoff, widen tablet/Mac sheets, extend the existing wide-results treatment, and tighten the relationship between table and Roll. Keep portrait stacked and landscape split only where usable height remains. Do not add settings, game modes, dependencies or ornamental features for this work.

I recommend A plus B as one design direction, implemented in small local iterations after Scott reviews this audit. No implementation has been approved by this report.

## Acceptance checks for the next iteration

- At 375 × 635 and 812 × 295, every primary action is discoverable and stays reachable; dice do not shrink below the agreed readable/tappable minimum.
- At 200% text, choices wrap without collision and the live game remains visible or deliberately scrollable; no page-wide horizontal overflow.
- Open every overlay using keyboard: focus enters it, Tab stays within it, Escape dismisses appropriate sheets, focus returns, and background game state cannot change.
- Selecting a lower Rainbow box preserves its location/focus; confirming, canceling and Undo remain clear.
- At 744 × 1133, 1133 × 744 and a representative Air window, menus, score comparisons and final results use available space without unnecessary narrow columns.
- Badge-rich results keep replay/return actions available. Long names do not force a poor handoff.
- Essential text meets measured contrast thresholds; target sizing and focus are checked in context.
- Verify on Scott's actual iPhone 13 mini, iPad mini 6 and MacBook Air, with both orientations where applicable, Safari bars expanded/collapsed, keyboard open, zoom/larger text, reduced motion, muted sound and installed mode.
- Review those local results with Scott. Keep GitHub/live unchanged until he authorizes the next release step.

## Checks that passed and limits

All 31 Node tests pass. Normal-text gameplay had no page-wide horizontal overflow at the tested primary sizes, 507px and 320px. Core controls and normal-size score tiles generally meet the 44px aim. Rolling, holding, confirming, Undo, pass, resume, menu quit cancellation and populated records worked in the tested sequences. Sound mute and Calm switches changed state and Calm rolling completed. With the local server stopped, the cached app reloaded and retained the exact held die and remaining roll count.

No claim of WCAG conformance or physical-device sign-off is made. Not checked: actual Safari/WebKit, VoiceOver, hardware shake/flick accuracy, audio quality, keyboard/browser chrome on actual phones, real safe areas, installed app/update behavior, every celebration, permission-denial and storage-failure rendering, or a full human/bot game through every turn. The final-turn fixture exercises completion but is intentionally not evidence of a complete playthrough.

## References

- [Apple layout guidance](https://developer.apple.com/design/human-interface-guidelines/layout): adapt to available space, text size and safe areas.
- [Apple accessibility guidance](https://developer.apple.com/design/human-interface-guidelines/accessibility): readable controls, alternatives and accessible feedback.
- [WCAG 2.2](https://www.w3.org/TR/WCAG22/): contrast, text resizing/reflow, keyboard, focus and status checks.
- [WAI modal dialog pattern](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/): focus containment, background inactivity and dismissal.

## Iteration 1 — local responsive implementation

Scott approved the Must fix and Should fix work with dedicated accessibility work deferred. Implemented locally on codex/responsive-local-review, based on 81efd2f. Nothing from this iteration is committed, pushed, merged or released.

### Implemented

- Finding 1, interaction protection: holding, choosing and confirming scores are blocked while an overlay is open. The separate keyboard/focus overhaul remains deferred.
- Finding 4: entering setup retains the saved game. Back to saved game resumes it; starting its replacement asks before discarding the old scores.
- Finding 5: the player strip scrolls within itself. Lower score selection keeps its place, and a sticky phone action row keeps confirmation available.
- Finding 6: the playable die size has a 40px floor. Very short landscape uses a compact round header instead of shrinking the game away. The existing freeSpot helper separates dice after rotation and at the end of a resized throw. Narrow upper grids use three columns.
- Finding 7: short landscape handoff uses avatar and name beside one another, leaving continuation and Undo reachable.
- Finding 8: tablet/Mac menu and scorecard sheets expand to 900px. Menus group controls into two columns. Headers and return actions stay in view; scorecard player/row labels remain attached while scores scroll.
- Finding 9: wide results use an 820px panel with replay beside standings. Badge/record details are in a disclosure; replay remains reachable when details expand.
- Finding 10: the phone hero is compact, mode and players come before Start, and Duplicate/Music move into More game options.
- Finding 11: the table, hold rail and Roll form a content-sized group; the scorecard no longer stretches into unnecessary blank space.
- Finding 14: failed saves and unavailable/denied shake access produce plain-language recovery messages.

Findings 2 and 3 and the dedicated work in 12 and 13 remain deferred: contrast palette, keyboard/focus/screen-reader behavior, OS motion/transparency preferences and comprehensive 200% text support. Existing accessibility features were preserved. These remain known review/release exceptions, not conformance claims.

### Rendered and functional evidence

The Mac in-app browser checked phone portrait/landscape, tablet portrait/landscape, a representative Air window and a narrow window. Evidence is under artifacts/design-audit-2026-12-22/iteration-1/.

- Default two-player setup at 375 × 635: Start is at y563–621, now visible initially.
- At 375 × 635, selecting lower Color Full House kept its tile at approximately y482–563 and confirmation at y53–126, without jumping back to the player strip.
- Final 812 × 295 HTTPS game: page dimensions 812 × 295, Roll at y237–289, and projected die target height at least 48px in the checked state.
- A 13-character pass name stayed on one line in short landscape; the continuation button was within the viewport. Pass/Undo also worked over HTTPS.
- At 744 × 1133, the normal-text Rainbow card remained within the viewport. At 1133 × 744 and 1440 × 800, menus and comparisons used the wider sheets with return controls in view.
- Badge-rich synthetic completion produced an approximately 820 × 431px Mac result panel, with replay in view. Phone portrait and short landscape kept replay reachable; badges remained available by disclosure.
- Full 3D rolling, holding, rerolling, scoring, handoff and Undo were exercised on the HTTPS preview. Undo restored the held die and remaining roll count.
- 35 Node tests pass, including new saved-game protection, background-action guards, capability/storage messages and rotation layout checks. Two Python preview-boundary tests pass. JavaScript syntax and git diff checks pass.

The only preview origin manipulated by final-turn fixtures was the isolated audit origin. The HTTPS preview serves game assets only; it does not expose those fixtures. A viewport override initially applied to a second tab during one results batch; that batch was discarded and results were rechecked with the sole active tab. The saved final screenshots use the verified viewports.

### Device review

Open https://Scotts-MacBook-Air-2.local:8444/ on the phone and iPad on the Mac's Wi-Fi, keeping the Mac awake. The fallback is https://192.168.4.207:8444/ if hostname resolution fails. Restart with npm run preview when necessary. Details are in docs/LOCAL-HTTPS.md.

The server reuses the existing trusted Earthword development certificate on a separate port. All 19 public game URL requests passed certificate-verified HTTPS checks; five private/development URL probes returned 404. The HTTPS origin also opened and ran on the Mac browser without a privacy warning. No device trust, router or firewall settings changed.

Scott subsequently confirmed the iPhone mini and Mac mini experience and authorized GitHub main publication. Detailed Safari toolbar/safe-area and hardware checks, plus iPad verification, remain open. The broader accessibility work remains explicitly deferred.

## Publication approval — 22 December 2026

Scott reported that the update looks good on his iPhone mini and Mac mini, authorized committing/publishing to GitHub main, approved including all four previously modified icon files, and requested the MIT License. The preceding sections preserve the audit and local implementation history; this approval supersedes their earlier hold on publishing.

The approved scope is the responsive/interaction iteration, icons, MIT License and synchronized documentation. Dedicated accessibility work remains deferred. User-reported iPhone/Mac mini review is recorded accurately; no physical iPad sign-off is claimed. Final release validation passes 36 Node tests and two Python preview tests.
