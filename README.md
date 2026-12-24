# Rattle 🎲

Our family's pass-and-play dice game. It was called Pass & Roll until December 2026. It runs on phones, tablets and computers, and **works offline** once it's been opened (trains, planes, vacations).

**▶ Play it: https://bearhenson.github.io/rattle/**

The old pass-and-roll link no longer works. If your home screen icon still says Pass & Roll, delete it and add Rattle from the link above.

On iPhone or iPad, open the link in Safari, tap **Share**, then **Add to Home Screen**. When the home screen says **"✓ Ready to play without internet"**, it's saved for offline play. On a computer, Chrome and Edge offer **Install app**.

---

## Features

Responsive update approved for release on 22 December 2026. Details are recorded in docs/DESIGN-AUDIT.md. Scott approved the iPhone mini and Mac mini experience; iPad verification and deferred accessibility work remain documented in DESIGN.md.

### Ways to play
- **Classic**: 13 rounds. Fill every box on your scorecard and get the highest total.
- **Rainbow**: 17 rounds with red, green and blue dice. It adds Red, Green and Blue Flush boxes and a Color Full House box.
- **Duplicate** (a switch for Classic or Rainbow): everyone gets the same dice each round, so the best decisions win.
- **1 to 4 players on one device**, any mix of people and computer players.
- **Computer opponents**, each with its own personality:
  - 🦉 Wise Owl is careful and plays the long game.
  - 🦖 Daring Dino is risky and chases big rolls.
  - 🐐 Greedy Goat grabs the most points now.
  - 🦥 Sleepy Sloth is easy and good for younger kids.

### Rolling
- **A cup for every player.** Each player has their own leather cup with gold bands, so you can see whose turn it is. Everyone starts with a different color. Tap a cup on the home screen, or **Decorate the cups** in the Menu, to pick from 10 colors and add up to 5 stickers: an emoji, a photo, or a sticker from your phone's emoji keyboard. Drag, resize and turn them, and they bend around the cup. The cup shows on the Pass to… screen and on the table. Once you've played with a cup it belongs to your name, so it comes back the next time you play on that device, in any seat. Computer players have cups too. Pictures stay on the device.
- **A dice cup.** Each turn starts with all five dice in the cup, resting at the end of the HOLD rail. Tap it (or Roll) and it moves to the front of the table, rattles, then tips and pours the dice out. While you have rolls left it stays out, so if you can see the cup, you can roll. When you score, the dice hop back into the cup to be passed to the next player.
- **Real 3D dice with physics.** They're thrown across a felt table, then tumble, bounce off the walls and knock into each other before settling. A roll takes about 3 seconds from tap to settled, like real dice, for people and computer players alike.
- **Every die rolls its own way.** Each one is thrown at its own speed, height and spin, so you see its sides tumble past and they settle one at a time.
- **Keep it rattling.** Hold **Roll** (or the cup) and the cup rattles until you let go, then the dice pour out. With Shake to roll on, it rattles for as long as you shake the phone and pours when you stop.
- **Three ways to roll**: tap **Roll**, **flick the table upward** (a faster flick throws harder), or turn on **Shake to roll** in the Menu. Shake to roll has Hard and Light settings and starts off, so nobody rolls by accident. Shaking never brings up the iPhone's "Undo Typing" box.
- **Tap a die to hold it.** It slides onto the HOLD rail. Tap it again to put it back in the tray, in its old spot or the nearest open one, so it never lands on another die.
- **Celebrations when you score a great box**, never just for rolling. Pick the box and take the points, and then:
  - a doorbell "ding-dong" for a **Full House** or **Color Full House**
  - a whoosh and a blue banner for a **Small** or **Large Straight**
  - a fanfare for a **Flush**
  - **5 of a Kind** (or a later +100 bonus) is the biggest party in the game: fireworks, extra confetti and a gold banner
  Taking a zero gets no celebration. The next player's turn waits until the cheering is done.
- Clacking dice sounds and a chime when you score.
- **New leader announcements**: when someone moves into first place, their animal pops up with a crown and "Bear has taken the lead!"
- **Background jazz** with three tracks to pick from: **Lounge** (slow and smoky), **Bebop** (quick and bouncy) and **Bossa** (breezy). Choose it on the home screen or in the Menu. It starts Off, is made in code so it works offline, pauses when the app is in the background, and goes quiet with the Sound switch.

### Scoring
- A big-tile scorecard with large, easy-to-read labels and numbers. It shows what each box would score as soon as the dice settle.
- **Rolls left in words** on the Roll button ("3 rolls left", "Last roll" in red, then "No rolls left").
- Tap a box, then confirm with the button, which names your choice and its points (for example **Confirm Full House 25**). Tapping the box again also confirms, so mis-taps don't count.
- An **upper bonus progress bar** (63 points for +35). Reaching it sets off a celebration: confetti, a fanfare, a green **Top Bonus! +35** banner with the player's name, and the bar glows.
- **Undo** the last score. It stays available until the next player rolls.
- **Coach hints** (Menu): a 💡 highlights a good box after your last roll, or right away for a great roll.
- **Everyone's scorecards** in the Menu, or tap a player at the top.

### Family
- **Rattle** is the name on the home screen: the plum dice cup logo, mid-shake with gold motion lines, next to a title whose letters tilt as if they're being rattled, with "Shake up game night." under it. When the home screen opens, the cup shakes and the letters jiggle once (not with Calm motion on). Tap the title to roll it: the cup rattles, the die flips out and lands on a new number, and the letters jiggle (with Calm motion on, the cup just rattles and the number changes). The app icon and browser tab icon are the shaking cup with a die coming out.
- Each player picks an animal (tap it to change) and gets their own color.
- A **Pass to…** screen between people's turns. It's skipped when the same person is still holding the device, such as in a solo game against computers.
- **Game over podium** with medals and counting-up scores.
- **Family records** (🏆 button on the home screen): the best score for each mode, each player's games, wins and bests, and **9 badges** to earn, such as Five Alive, Top Shelf, Clean Sheet and Champion. Records are saved on each device.

### Comfort and access
- Works one-handed on a small phone and scales up to a desktop. Large primary controls support touch play; remaining accessibility exceptions are recorded in DESIGN.md.
- **Portrait or landscape.** Turn the device sideways and the table and Roll button sit on the left with the scorecard on the right, with the scorecard scrolling when needed. The home screen splits the same way, and the welcome-back, pass and game-over screens keep their buttons in view.
- Rainbow dice show a **shape as well as a color** (red ▲, green ◆, blue ■) for colorblind players.
- **Full 3D rolls on every device**, iPhone and iPad alike, even with the phone's Reduce Motion setting on. Anyone who wants less movement can turn on **Calm motion** in the Menu: the dice don't fly and there's no confetti, but the cup still rattles for about two seconds before the result appears.
- Sound on/off switch in the Menu.
- Saves the game in progress if the app gets closed. New setup retains the old game until replacement is confirmed; saving failures explain what happened.
- More game options holds Duplicate and Music, keeping setup focused on players and starting.
- Wider menus and score comparisons keep return controls visible. Results put standings and replay first, with badge details available to expand.
- Asks before ending a game.

---

## Run it on your computer
```
npm start      # then open http://localhost:8000
npm test       # check the rules, computer players, records and dice physics
```
No installs are needed beyond Node.js and Python 3, which most Macs already have.

## Where things are
- Rules: [`docs/RULES.md`](docs/RULES.md)
- What's next: [`docs/ROADMAP.md`](docs/ROADMAP.md)
- How to help: [`docs/FAMILY-GUIDE.md`](docs/FAMILY-GUIDE.md)
- Notes for Claude Code: [`CLAUDE.md`](CLAUDE.md)

*A family project released under the [MIT License](https://github.com/bearhenson/rattle/blob/main/LICENSE). Not affiliated with Hasbro or Electronic Arts.*

## Local phone and iPad review

Run npm run preview on the Mac, then open https://Scotts-MacBook-Air-2.local:8444/ on the same Wi-Fi. Keep the Mac awake. This uses the existing trusted development certificate and separate preview saves; it does not publish the game. See docs/LOCAL-HTTPS.md for details.
