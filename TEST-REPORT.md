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

- Static source transformation completed for `src/game.js`, `src/multiplayer.js`, `index.html`, and `src/assets-config.js`.
- `npm run check`: NOT RUN in this environment.
- `npm test`: NOT RUN in this environment.
- Browser/iPhone visual regression: NOT RUN.
- The newly generated `war-assets-atlas-v010.png` is not yet committed. Current code explicitly uses the existing committed `assets/war-assets-atlas.png`; new atlas adoption remains blocked pending binary upload.
- Do not deploy this draft until the new atlas is committed and tests/device checks pass.
