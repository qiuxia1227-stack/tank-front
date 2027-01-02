# Changelog

## 0.3.0
- Combat rendering pass: layered tank hull, independent turret, metallic gradients, track-link details, muzzle flash and projectile trails.
- Added generated tank artwork to the title screen.
- Improved ground variation, obstacle shadows, smoke and particle presentation.
- Added grid-based A* navigation for enemy units, plus assault/flanker/guard behavior roles and a basic low-health cover-seeking heuristic.
- Smoothed player and enemy hull rotation.
- Updated documentation to accurately list implemented and unfinished systems.


## 0.4.0
- Fixed projectile impact resolution: damage is now applied at the exact collision substep instead of consuming a shell before the damage branch.
- Added tighter swept substep collision checks to reduce fast-projectile tunneling.
- Fixed track animation state so tread links animate while vehicles move.
- Made particle drag frame-rate independent.
- Capped simulation delta to reduce large update jumps after browser stalls or backgrounding.


## 0.5.0 — Campaign foundation
- Added a three-stage single-player campaign loop.
- Stage 1 and 2 use progressively larger enemy waves.
- Stage 3 introduces a larger command tank with a dedicated health bar and increased durability.
- Clearing a stage restores a small amount of player health and deploys the next wave.
- Added a persistent campaign stage indicator.
- This is a campaign foundation, not the full requested 10+ mission campaign; additional maps, boss mechanics, pickups and progression remain planned.

## 0.6.0 — Four-mission single-player campaign

### Modified
- `index.html`: added the campaign selection overlay, buff HUD, and ordered script loading for the new modules.
- `styles.css`: added campaign-card, locked-state and buff-indicator styling.
- `src/game.js`: replaced the three-stage same-map loop with level-driven mission loading; added unlock persistence, four separate AI decision functions, pickup collision/effects, buff timers/HUD, synthesized audio event hooks, and sampled AI trajectory diagnostics.
- `README.md`: updated the honest feature-status table, save format, implementation notes and validation limitations.

### Added
- `src/levels.js`: four authored obstacle layouts, enemy rosters and pickup spawn coordinates.
- `src/items.js`: heal, shield, damage and speed pickup definitions and effect helpers.
- `src/audio.js`: Web Audio API synthesized sound effects and ambient oscillator.

### Validation limitations
- This release has not been play-tested in a real browser or on iPhone. The AI trajectory diagnostic is available, but the required 30-second trajectory comparison has not been performed. Web Audio playback has not been heard/verified on iOS Safari.


## v0.7.0 — Cooperative networking preview
- Added Node.js WebSocket room server with room creation/joining, host start control, up to four players and disconnect cleanup.
- Added in-game co-op lobby and room-code sharing.
- Added host snapshots and guest input relay for cooperative play preview.
- Added Render deployment blueprint and Node package scripts.
- Limitations: host-prioritized enemy AI, incomplete shared pickup semantics, no reconnect/resume, no matchmaking/accounts, no anti-cheat audit, and no real multi-device QA.
