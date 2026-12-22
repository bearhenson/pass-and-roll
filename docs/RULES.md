# Rules

This file is the **source of truth** for how the game plays. The engine in `src/engine/` must match it, and the tests in `tests/` prove that it does. To change a rule, change it here first, then ask Claude to update the engine and the tests.

Our reference is the old iPad mini running the 2010 EA iPad game. When this file and the iPad disagree, the iPad wins (unless the family votes otherwise). Items marked **🔍 VERIFY** still need checking against the iPad.

---

## Basics (both modes)

- 1 to 4 players share one device and pass it between turns.
- Each turn: roll five dice up to **3 times**. After any roll you can tap dice to **hold** them; held dice are not rerolled.
- After rolling, the player must fill **exactly one** empty box on their scorecard, even if it scores 0.
- The game ends when every box is filled. The highest total wins.

## Classic mode (13 rounds)

### Upper section
| Box | Scores |
|---|---|
| Ones … Sixes | Sum of the dice showing that number |
| **Upper bonus** | +35 if the upper boxes total 63 or more |

### Lower section
| Box | Needs | Scores |
|---|---|---|
| 3 of a Kind | At least 3 dice the same | Sum of all 5 dice |
| 4 of a Kind | At least 4 dice the same | Sum of all 5 dice |
| Full House | 3 of one number + 2 of another | 25 |
| Small Straight | 4 in a row | 30 |
| Large Straight | 5 in a row | 40 |
| 5 of a Kind | All 5 the same | 50 |
| Chance | Anything | Sum of all 5 dice |

### Extra 5-of-a-kinds (bonus and "Joker")
When you roll 5 of a kind and your 5-of-a-kind box is **already filled**:
1. If that box holds 50, you get a **+100 bonus** (no bonus if it holds 0).
2. You must still fill a box, using the official "forced Joker" rule:
   - If the matching upper box is empty (e.g. Fours for 4-4-4-4-4), you **must** use it.
   - Otherwise you may use any empty lower box at full value (Full House = 25, Small Straight = 30, Large Straight = 40).
   - If all lower boxes are full, you take a 0 in any empty upper box.

🔍 VERIFY: does the iPad force the matching upper box, or let you choose freely?

## Rainbow mode (17 rounds)

Everything in Classic, plus colored dice and four extra lower boxes.

- Each die has a **number and a color**. Colors: **red, green, blue**. 🔍 VERIFY the three colors.
- Every time a die is rolled it gets a new random number *and* a new random color. A held die keeps both.

| Box | Needs | Scores |
|---|---|---|
| Red Flush | All 5 dice red | 35 |
| Green Flush | All 5 dice green | 35 |
| Blue Flush | All 5 dice blue | 35 |
| Color Full House | 3 dice of one color + 2 of another | 15 🔍 VERIFY |

Open questions to check on the iPad:
- 🔍 Is Color Full House worth 15 or 35? (Published guides disagree.)
  - Answer: 15
- 🔍 Do 5 dice of the same color count as a Color Full House?
  - Answer: No, they are worth 35 points
- 🔍 Is there any extra bonus for 5 of a kind that are also all one color?
  - Answer:  Needs investigation
- 🔍 Does the Joker rule apply to the color boxes?
  - Answer: Yes
- 🔍 What order are the boxes listed in on the iPad scorecard?

Tip: take photos of the iPad's scorecard and help screens and put them in `docs/reference/`. Then Claude can read them.

## Duplicate (an option for Classic or Rainbow)

Every player gets the same dice, so the game is about decisions, not luck.

- For each round, each roll of the turn (1st, 2nd, 3rd) and each die position, the result is fixed for the whole game. Rainbow colors are fixed the same way.
- So every player's first roll of a round is identical. If two players reroll the same die on the same roll, it lands the same for both. Holding different dice leads to different results.
- Everything else (boxes, bonuses, Joker rule) is the same as the chosen mode.

## Not yet built
- **Battle mode**: hit points instead of points. See `docs/ROADMAP.md`.
