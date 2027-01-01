# 钢铁战线 / STEEL FRONTIER

**v0.7.0 — Cooperative Room Networking Preview**

A mobile-first, top-down tank combat prototype built with Canvas 2D, HTML and CSS. No build step or external runtime dependency is required.

## Run locally

Open `index.html` in a modern browser. For a local server:

```bash
python3 -m http.server 8080
```

Then visit `http://localhost:8080`.

## Controls

- **Mobile:** landscape recommended; left stick moves, right stick aims the independent turret, FIRE fires continuously while held.
- **Desktop:** WASD / arrow keys move, mouse aims, hold mouse button or Space to fire.
- Pause button freezes the simulation.

## v0.3 changes

- Reworked tank rendering with layered metallic hulls, track links, armor plates, bolts, independent turret/barrel, muzzle flash and a subtle moving-track effect.
- Added a generated, transparent tank illustration for the title screen.
- Added more varied ground texture, obstacle shadows, projectile trails, and softer particle/smoke rendering.
- Replaced the previous local steering-only enemy movement with grid-based A* pathfinding around obstacles. Enemy roles include assault, flanker and guard; low-health enemies may seek cover positions.
- Improved hull turning interpolation and muzzle origin alignment.

## Honest feature status

| Feature | Status |
|---|---|
| Single-player training / four authored campaign missions | Implemented in code; gameplay QA still required |
| Four distinct obstacle layouts and mission enemy rosters | Implemented in `src/levels.js`; gameplay balance not validated |
| Campaign selection, unlock progression and local persistence | Implemented; uses `sf_campaign_unlocked` (integer string 1–4) |
| Independent hull movement and turret aiming | Retained from v0.5 |
| Mobile dual-stick + desktop controls | Retained from v0.5; iPhone device QA not performed |
| Enemy AI: scout / assault / heavy / tactical | Four separate behavior functions implemented; trajectory distinction needs runtime observation |
| Tactical cover re-selection | Implemented using `findCover`, `clearShot` and periodic goal refresh; not device-tested |
| Pickups: heal / shield / damage / speed | Implemented with collision pickup, durations and HUD countdown |
| Synthesized audio effects and ambient tone | Web Audio synthesis implemented; actual browser playback not verified here |
| Detailed tank/terrain/effects rendering | Procedural Canvas rendering + title illustration; not a complete production asset pack |
| 10+ missions | Not implemented (4 missions in this milestone) |
| Online co-op / PvP / matchmaking / server authority | Not implemented; requires a separately deployed multiplayer backend |
| Cloud saves | Not implemented |

## v0.6.0 implementation notes

- Added `src/levels.js` with four distinct obstacle layouts and authored enemy/item rosters. Mission 4 includes a boss unit.
- Added a campaign-selection screen. Completion unlocks the next mission; progress is stored in `localStorage` under `sf_campaign_unlocked` as a string integer from `1` to `4`.
- Added four independent AI decision functions in `src/game.js`: `thinkScout`, `thinkAssault`, `thinkHeavy`, and `thinkTactical`. A diagnostic trace is exposed as `window.__SF_AI_TRACE`, sampled approximately once per second for each role.
- Added `src/items.js`: heal restores 35 HP; shield prevents incoming damage for 8 seconds; damage doubles player projectile damage for 10 seconds; speed multiplies movement speed by 1.45 for 10 seconds.
- Added `src/audio.js`: synthesized firing, hit, explosion, pickup, UI, victory and defeat effects plus a low-level ambient oscillator. AudioContext is created/resumed after the first pointer or keyboard gesture, including iOS Safari's user-activation requirement.
- Audio playback, trajectory differences and gameplay balance have not been verified in a real browser/device session.

## Next development milestones

1. Device QA and combat tuning (movement acceleration, touch dead zones, collision edge cases).
2. Distinct authored tank, terrain, building and effects asset packs.
3. Campaign framework, map rotation, pickups, upgrades and boss encounter.
4. Audio, accessibility and persistent progression.
5. Dedicated authoritative WebSocket server for co-op and PvP.

Do not treat the unfinished items above as available features.


## v0.4.0 changes
- Projectile impacts now resolve damage immediately at the collision point.
- Faster substep collision checks reduce tunneling.
- Track-link animation now reflects actual movement.
- Particle damping is frame-rate independent; simulation delta is capped to reduce tab-resume spikes.

## v0.4.0 validation
- JavaScript syntax check: passed with Node.js.
- Archive integrity: checked.
- Browser/device gameplay test: not performed in this environment. Verify on iPhone and desktop before publishing.


## v0.5.0 campaign foundation
This build adds a playable three-stage campaign loop: two escalating enemy waves followed by a command tank encounter. Stage transitions restore a small amount of player health. The campaign indicator is displayed at the top of the screen.

Not yet included: 10+ distinct authored missions, multiple map layouts, collectible upgrade items, persistent progression, advanced boss phases, multiplayer, and device-level QA.

## v0.5.0 validation
- JavaScript syntax check: passed with Node.js.
- Archive integrity: checked.
- Browser and iPhone gameplay test: not performed in this environment.

## v0.6.0 validation record

- Archive integrity: source ZIP passed `ZipFile.testzip()` before extraction.
- Source inventory: confirmed the six original project entries, including the five requested project files and the existing tank illustration.
- JavaScript syntax: see the exact Node.js commands and results recorded with this release. Syntax checks do not prove gameplay correctness.
- Not performed: real browser play-through, iPhone/iOS Safari audio playback test, 30-second per-role trajectory capture/visual comparison, and balance/performance testing.


## v0.7.0 cooperative networking preview

- Added a Node.js + WebSocket service (`server.js`) with room creation, six-character room codes, join/leave, host start control, up to four connected players, input relay and host-to-client world snapshots.
- Added a cooperative lobby in the browser client. The room host runs the campaign simulation and publishes snapshots; guests receive host snapshots and send movement/aim/fire input.
- The co-op service must be deployed to a Node-capable host. GitHub Pages alone cannot run the WebSocket server. The same Node service serves the game and `/ws`, so opening its HTTPS URL uses secure WebSockets automatically.
- Start locally with `npm install` then `npm start`; open `http://localhost:3000`. Health endpoint: `/health`.
- Room capacity: 4. Room codes are temporary and disappear when all players leave. This is a prototype, not a hardened public service.
- **Important limitations:** host-authoritative prototype synchronization is implemented, but enemy targeting prioritizes the host player; shared pickup handling, reconnect/resume, persistent accounts, matchmaking, anti-cheat hardening and real-world multi-device QA are not complete.
- Not performed: two-device live network gameplay test, mobile Safari testing, load testing, security audit or production uptime validation.
