# 0007. Each player's cup is kept on the device, under their name

Date: 2026-12-23 · Status: Accepted

## Context
Scott wanted the cup colors and stickers from Liar's Dice in Rattle, with a different cup for each player. In Liar's Dice one phone has one cup. In Rattle the family shares a device, players change seats, and photos take up room next to the saved game.

## Decision
Cups are saved on the device, apart from the game. Once a game has been played with a cup it belongs to that player's name, and it comes back whenever that name plays on that device. Stickers are small pictures made on the device; nothing is uploaded.

## Consequences
- Mom gets her cup back in any seat. Renaming a row to someone else gives that person their own cup.
- Spelling matters: "Mom" and "Mommy" have different cups.
- Cups may use about 2 million characters of storage. Past that, the cups unused longest are forgotten, so the game itself can always be saved.
- Cups don't follow a player to another device, and clearing the browser's data removes them.
- "Keep stickers right side up" stayed in Liar's Dice: Rattle's cup never turns upside down.
