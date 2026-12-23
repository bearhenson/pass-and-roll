# Building Rattle together

You don't need to know how to code. You describe what you want and Claude Code does the typing. The rest of the family reviews it, and then we play.

## One-time setup (each person)
1. **Make a GitHub account** at github.com, and accept Scott's invite to the `rattle` repository.
2. **Open Claude Code** in whichever way you like:
   - **In a browser:** claude.ai/code. Connect GitHub and pick `rattle`. Nothing to install.
   - **On a computer:** the Claude desktop app, or `claude` in a terminal, inside a copy of the project.
3. That's it. Claude reads `CLAUDE.md` automatically, so it already knows our rules and constraints.

## How a change happens
1. **Pick something** from `docs/ROADMAP.md` or the GitHub Issues list, and say in the Issue that you're on it.
2. **Ask Claude**, for example:
   - "Read docs/RULES.md and the photos in docs/reference. Fix anything in the Rainbow rules that doesn't match the iPad."
   - "Add an Undo button that takes back the last score, with a test."
   - "Make the dice tumble when they roll. Keep it short and respect reduced motion."
   - "Add a sound when someone rolls 5 of a kind, with a mute toggle in the menu."
3. **Try it.** Claude can run it and tell you how to open it on your phone.
4. **Open a pull request.** Ask Claude to "open a pull request for this". Someone else plays it, then merges it.

## House rules
- Small changes merge faster. One idea per pull request.
- Game-rule changes get a family vote (and a line in `docs/RULES.md`).
- `npm test` has to pass.
- The old iPad mini is our referee for "how it's supposed to work."

## Playing it
- **At home:** open https://bearhenson.github.io/rattle/.
- **On iPhone or iPad:** open the link in Safari, tap Share, then **Add to Home Screen**. It then works offline on trains and planes.
- **On a computer:** same link; in Chrome or Edge, choose "Install app".
- **Still have the old Pass & Roll icon?** The old link stopped working when the game became Rattle. Delete the old icon (press and hold it, then Remove App), open https://bearhenson.github.io/rattle/ in Safari and add it to the Home Screen again. On iPhone and iPad the new icon may start with empty family records, because each home screen app keeps its own.
