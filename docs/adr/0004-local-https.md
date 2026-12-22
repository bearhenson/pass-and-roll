# 0004 — Local HTTPS device review

Date: 22 December 2026. Status: Accepted.

## Context

Scott asked to review responsive game changes on his iPhone 13 mini and iPad mini 6 from this Mac before any GitHub or live-site change. HTTPS is needed to exercise service workers and browser capabilities in a useful device preview. Earthword already has a trusted development certificate on this Mac and Scott's devices.

## Decision

Reuse that certificate with a Python standard-library HTTPS preview on port 8444. Serve only Pass & Roll's existing public offline asset list through a temporary directory; keep certificates outside the repository. Keep Earthword's port 8443 and the published game unchanged.

## Consequences

Both devices can review the checked-out game on the same Wi-Fi without a public deployment or additional packages. The Mac must stay awake and the preview process must keep running. Saved progress is separate for each origin/device. Certificate renewal remains part of the existing Mac setup; this project does not create a CA or change device trust.
