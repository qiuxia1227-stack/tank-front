# Steel Frontier v0.7.0-preview.3 — Test report

Date: 2027-01-01

## Passed in the current development environment

- JavaScript syntax checks: all 11 files under `src/`, `server/`, and `tests/` passed `node --check`.
- Unit tests: 10/10 passed with `node --test tests/*.test.js`.
- Covered: room creation and capacity, host permissions, input validation, shared movement/combat simulation, host promotion/room cleanup, enemy damage, battle reconnect restoration, stale-input timeout, and shield absorption/snapshot synchronization.

## Blocked / not performed

- `npm install`: blocked because DNS resolution failed for `registry.npmjs.org` (`EAI_AGAIN`). An alternate npm mirror and `github.com` DNS lookup also failed in this environment.
- The `ws` dependency is not installed locally. The WebSocket server was therefore not started.
- Not performed: real WebSocket client/server handshake, two independent browser clients, reconnect over a real socket, iPhone Safari/Chrome touch test, Render deployment, public `wss://` verification, or complete single-player regression play-through.

## Interpretation

The 10 passing tests validate room-management and authoritative simulation logic only. They do not prove that the WebSocket transport, browser UI, public deployment, or full game acceptance criteria work end-to-end. This archive is a development preview, not a release-ready v0.7.0.


## 2027-01-02 integrated preview verification

- `npm run check`: PASS (all JavaScript files parse).
- `npm test`: PASS (14/14 tests, including PvP team assignment, friendly-fire prevention, quick-join, and fire cooldown).
- iPhone Safari single-player playthrough: NOT RUN.
- Desktop Chrome single-player playthrough: NOT RUN.
- Live Render two-client WebSocket create/join/start/disconnect/reconnect: NOT RUN.
- Render build environment install/check/test: NOT RUN.

This report distinguishes automated local verification from device and deployment verification.


## 2027-01-02 — v0.9.0-preview.2 verification

- Atlas dimensions: `assets/war-assets-atlas.png` verified as 1536×1024 (PNG RGBA).
- `npm run check`: PASS — all JavaScript files under `src/`, `server/`, and `tests/` passed `node --check`.
- `npm test`: PASS — 18/18 tests passed, 0 failed (16 existing room/simulation tests plus 2 new campaign-layout tests).
- iPhone Safari, desktop browser gameplay, and live Render end-to-end tests: NOT RUN.


## v0.10.0 code integration status (not yet accepted)

- New optimized 1536×1024 atlas committed at `assets/war-assets-atlas.png` on `v0.10.0-code-integration` (397,437 bytes).
- Updated `src/assets-config.js` to the new 4×4 atlas layout: player/scout/assault/heavy, boss/sandbag/bunker/ruins, crate/barrel/hedgehog/crater, and heal/shield/damage/speed.
- Updated `src/game.js` to use the configured atlas dimensions, remove a malformed duplicate renderer fragment, map tactical enemies to the assault sprite, render battlefield props from the new atlas, and render pickup icons from the pickup row.
- Added `.github/workflows/v010-code-check.yml` to run `npm run check` and `npm test` on pushes to this branch and PRs targeting `main`.
- GitHub Actions result: PENDING / no run returned yet at the time of this report.
- Local `npm run check` and `npm test`: NOT RUN in this environment.
- Browser/iPhone visual regression, 10-level playthrough, co-op/PvP regression, and Render end-to-end verification: NOT RUN.
- Keep this PR unmerged and do not deploy until automated checks and visual/device QA pass.
