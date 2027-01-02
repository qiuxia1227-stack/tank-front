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
