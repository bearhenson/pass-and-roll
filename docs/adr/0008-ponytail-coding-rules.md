# 0008. Claude writes code by the Ponytail rules

Date: 2026-12-23 · Status: Accepted

## Context
Claude writes most of this project's code, and many of the family members who build it aren't programmers, so nobody easily spots code that is bigger or more elaborate than it needs to be. Ponytail ([github.com/DietrichGebert/ponytail](https://github.com/DietrichGebert/ponytail), MIT license) is a short set of rules for AI coding agents that pushes the other way: the smallest change that fully works. Pale Blue already uses it.

## Decision
Keep Ponytail's rules, unchanged and credited, in `docs/PONYTAIL.md`, and have `CLAUDE.md` load that file into every Claude Code session. Where the two differ, `CLAUDE.md` wins. We use only the rules, not Ponytail's plugin, which runs its own scripts at the start of each session and on every message.

## Consequences
- Changes should come out smaller, reuse more of what's already here, and end with a line or two on what was skipped and any risk.
- It works on any computer and in cloud sessions with nothing to install, but the plugin's extra commands (such as `/ponytail-review`) aren't available.
- `AGENTS.md` stays the Codex entry point. It sends Codex to `CLAUDE.md`, so Codex is pointed at the same rules.
- `docs/PONYTAIL.md` doesn't update itself. It is only ever updated by copying a newer Ponytail, never edited by hand.
- Ponytail's "skip what nobody asked for" never covers this project's own rules: tests, README, CHANGELOG, decision records and Notion stay part of every change.
