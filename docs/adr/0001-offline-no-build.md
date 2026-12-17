# 0001. Offline first, with no build step or packages

Date: 2026-12-12 · Status: Accepted

## Context
The family played the original on a dedicated iPad mini on trains, planes and vacations. The new game has to run on any phone, tablet or computer, with or without signal, and family members who aren't programmers help build it.

## Decision
Plain HTML, CSS and JavaScript ES modules with no build step, frameworks or npm packages; `npm start` serves it. No network calls, accounts, analytics, ads or CDNs. A service worker caches every file in `FILES`, and `CACHE` is bumped on every change.

## Consequences
- It works anywhere once opened, and anyone can read and run the code.
- Adding a package or framework needs the family to agree.
- Forgetting to bump `CACHE` leaves devices on the old version, so it's part of every change.
