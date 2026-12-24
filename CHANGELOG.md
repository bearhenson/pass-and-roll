# Changelog

Changes players can see, newest first, in the [Keep a Changelog](https://keepachangelog.com) style, starting from the repo's git history. When you ship a change players will notice, add a line under today's date (start the section if it isn't there).

## Unreleased

### Added

- Your own cup: every player has one, in a different color. Tap a cup on the home screen, or Decorate the cups in the Menu, to pick from 10 colors and add up to 5 stickers (an emoji, a photo, or one from your phone's emoji keyboard). Stickers wrap around the cup, and your cup comes back the next time you play under the same name.
- Hold Roll, or the cup, to keep it rattling. The dice pour out when you let go. A quick tap still rolls the usual way.
- The Pass to… screen shows the next player's cup.

### Changed

- Shake to roll rattles for as long as you shake, and the dice pour out when you stop. Light and Hard both react to a slightly gentler shake than before.
- The cup is rounder, with a curved rim, bands that follow its shape, a soft shine and shading.

- The game is now called **Rattle**, with "Shake up game night." under the title on the home screen.
- New app icon: the plum dice cup with an ivory die coming out, on the night background.
- The game is now at https://bearhenson.github.io/rattle/. The old pass-and-roll link no longer works, so delete the old home screen icon and add Rattle again.
- The cup logo now sits next to the Rattle title, and the browser tab shows the cup instead of a 🎲.
- New "Shake" look: the cup icon has gold motion lines, the Rattle title letters tilt like they're being rattled, and both jiggle once when the home screen opens (Calm motion turns this off).
- Tap the Rattle title on the start screen to roll it: the cup rattles with dice sounds, the die flips out and lands on a new number.

## 2026-12-22

Scott approved publication after reviewing the update on his iPhone mini and Mac mini. iPad verification remains pending.

### Changed

- Shorter setup with Duplicate and Music under More game options.
- Saved games remain available during new setup; replacement asks first.
- Phone scoring keeps its place with a sticky action row; short landscape preserves useful dice size and compact handoff.
- Tablet/Mac menus, score comparisons and results use wider layouts with reachable return/replay actions.
- Badge details can be expanded without dominating final standings; dice are separated after rotation.
- Paused overlays block game actions. Saving and motion-capability failures show recovery messages.
- Updated all four app icon files, explicitly approved by Scott.

### Added

- A local HTTPS preview for the iPhone and iPad using the Mac's existing trusted development certificate, with public-file boundary tests.
- Focused UI state and dice-layout regression checks.
- The MIT License, copyright 2026 Scott Henson.

Dedicated accessibility work remains deferred at Scott's request.

## 2026-12-17

### Added
- A check on pull requests that flags code changes without a CHANGELOG line (add the `no changelog` label for changes nobody will notice).

## 2026-12-13

### Changed
- Full 3D rolls on every device; Calm motion is now a switch in the game.
- Rolls take about 3 seconds, and celebrations play only when a box is scored.

## 2026-12-12

### Added
- Computer players with four personalities.
- Shake and flick to roll, Duplicate mode (everyone gets the same dice), family records and badges, and Coach hints.
- 3D dice with physics and a redesign of every screen.
- A dice cup that rests on the rail while a roll is left (tap it to roll), and the dice live in the cup between turns.
- Celebrations for rolls, for earning the upper bonus, and a banner for a new leader.
- Three background jazz tracks.
- A landscape layout.
- Undo, a confirm before quitting, sticky dice, colorblind shapes on the dice, home-screen icons, sounds and celebrations.
- Offline play: a "Ready to play without internet" note, and the saved copy after 3 seconds on a weak connection.
- The first version: Classic and Rainbow modes for 1 to 4 players on one device, published on GitHub Pages.

### Changed
- Bigger board text, rolls left shown in words, and Confirm names the box it scores.
- Every die rolls and lands the same way (the last-two-dice reveal was removed).
- Shaking the phone no longer brings up iPhone's Undo Typing box, and dice that aren't held find an open spot.
- The offline copy always checks for a newer version when online.
