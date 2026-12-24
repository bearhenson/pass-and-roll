# Rattle brand

How Rattle looks and sounds, so the game, its icon and anything we make about it feel like one thing. The game screens themselves follow DESIGN.md; this file covers the name, logo, colors and lettering. Scott chose this direction in December 2026 (see docs/adr/0006-rattle-name.md).

## Name and tagline

- The name is **Rattle**, one word, capital R. It was Pass & Roll until December 2026; don't use the old name in anything new.
- The tagline is **Shake up game night.**, with the full stop. It sits under the title on the start screen only. Don't add other slogans or marketing lines; in-game text stays plain and useful.
- Never use the name, logo, artwork or look of the original iPad game, or any other commercial dice game. The 50-point box is "5 of a Kind".

## Logo: Shake

- **The mark** is a plum dice cup, tipped slightly, with one ivory die coming out of the top and gold motion lines on both sides, as if it's mid-shake.
- **Players' cups** share the logo cup's shape and gold bands but come in 10 colors with stickers. Plum is one of them; the logo itself is always plum.
- **The wordmark** is the cup followed by "Rattle" in heavy rounded lettering, ivory on night, with each letter tilted a little (about -7° to +6°) and nudged up or down, as if being rattled.
- **Full lockup:** cup, wordmark, and "Shake up game night." in gold underneath.
- **Motion:** when the start screen opens, the cup shakes and the letters jiggle once. Tapping the title rolls it: the cup rattles with dice sounds, tips, and the die flips out, spins, bounces and lands on a new number. With Calm motion on, the cup only rattles and the number changes. Never loop the animation or play it on its own after the opening.
- The logo is drawn in code (`LOGO_CUP` in `src/ui/app.js`), so it stays sharp and works offline. Don't replace it with an image file.

## App icon

- The cup alone, with its motion lines, centered on the night background. No words on the icon.
- Files: `icons/icon-512.png`, `icons/icon-192.png`, `icons/apple-touch-icon.png` (180), and `icons/icon-maskable-512.png`, which has extra space around the cup so Android's round crop doesn't cut it.
- The browser tab uses `icons/icon-192.png`.
- When an icon changes, bump `CACHE` in `sw.js`. Phones keep the old home screen icon until it's removed and added again.

## Colors

| Role | Color | Hex |
| --- | --- | --- |
| Night (background) | deep indigo | `#2b2457`, `#17163a`, `#0f0f29` |
| Cup | plum | `#8e3b70`, highlight `#b0558c`, shadow `#3f1636` |
| Accent | gold | `#ffc83d` (bands `#e6b44a`) |
| Die and title | ivory | `#fbf7ee` |
| Pips and dark text | ink | `#26223f` |
| Cards | paper | `#fffaf0` |
| Table | felt green and wood | `#2a9474`, `#d79a5c` |

Gold is the one accent: use it for the tagline, motion lines and the main action button. Player seat colors and Rainbow dice colors belong to the game, not the brand.

## Lettering

- Heavy rounded type, weight 900. On Apple devices that's SF Pro Rounded; elsewhere it falls back to Nunito or the system font. The game ships no font files, so it works offline.
- For artwork made outside the game (posters, cards), use Nunito Black for the title and Nunito ExtraBold for the tagline.

## Voice

Warm, short and family-friendly. Say what something does in plain words. No hype, exclamation-mark slogans or "AI-sounding" copy. Playful touches belong in the motion and the sounds more than in the words.

## Where the brand work lives

The brainstorm canvas with the name options, the earlier logo ideas and the six Rattle concepts (A Shake was chosen) is a Claude artifact: https://claude.ai/artifact/JcqeCEgMTGSbjdQnZsLb3e
