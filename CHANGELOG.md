# Changelog

## v0.7.0-preview.3 — Reconnect and simulation fixes

- 修复战斗中断线重连：恢复服务器快照，避免大厅事件覆盖战斗画面。
- 重连时重置客户端输入序号基线，清除过期输入。
- 服务端输入超时后停止玩家移动与开火。
- 补齐服务端护盾拾取、伤害吸收和状态快照。
- 新增重连、输入超时和护盾行为测试；当前共 10 项单元测试通过。
- 尚未完成真实 WebSocket 依赖安装、双浏览器端到端测试、iPhone 真机测试或云端部署。

## v0.7.0-preview.1 — Cooperative multiplayer foundation

- 保留 v0.6.0 原有单人 HTML/CSS/JavaScript、四关数据、素材、道具、音效和本地进度代码。
- 新增 Node.js + ws 服务端入口、房间管理、玩家身份、消息校验和 25Hz 服务端战斗模拟。
- 新增多人创建/加入房间 UI、房间码、等待大厅和房主开始权限。
- 新增独立多人客户端输入与服务器状态渲染。
- 新增服务器房间与模拟单元测试。
- 状态：开发预览版。尚未完成公开云端部署、真实双浏览器端到端验证、iPhone 真机测试和完整单人回归测试。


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


## v0.8.0 integrated preview (2027-01-02)

- Added missions 5–6, dynamic campaign progression, capped permanent damage/armor upgrades, and first-win/Boss-kill achievement flags.
- Added server-authoritative PvP rooms, alternating teams, opponent-only damage, team-elimination victory, and quick-join.
- Preserved the existing cooperative room flow, reconnect token storage, server input validation, and fire cooldown.
- Integrated generated vehicle/fortification sprites into single-player and multiplayer rendering, retaining procedural fallback.
- Added low-health vignette, hit flash, screen shake, synthesized engine-track rumble, and a dark ambient music layer.
- Local checks: syntax validation and 14 unit tests pass. Browser and live Render end-to-end checks remain outstanding.


## v0.9.0-preview.2 — 10 missions, upgrade picker, achievements, mute

- Expanded the single-player campaign from six to ten authored missions; missions 1–6 are retained unchanged.
- Added three selectable permanent upgrades after victory: firepower, armor and movement speed. If the player redeploys without choosing, firepower is upgraded by default.
- Added first-victory and command-tank achievement indicators on the title banner.
- Added a synthesized-audio mute toggle persisted as `sf_muted`; no external audio files or dependencies were added.
- Fixed HP UI percentage calculation for damage and healing, and derive 4×4 atlas cell dimensions from the loaded image.
- Multiplayer battle props are drawn only in co-op, not PvP.
- Updated campaign list scrolling and two-column layout for ten missions.
- No server-side logic or existing test logic was changed.


## v0.10.0-visual-preview.1 — battlefield visual foundation
- Reworked the cached battlefield ground with layered soil/grass variation, worn intersecting roads, shell craters, tank-track impressions, scrub and debris marks.
- Expanded the decorative battlefield composition to use all eight environmental atlas cells, with grounded shadows and varied rotations/scales.
- Preserved the existing mission data, movement, combat, campaign progression, and multiplayer code paths.
- This is the first visual foundation pass, not a complete isometric conversion or final promotional-art match. Tank sprite replacement, perspective-aware scene composition, and live device QA remain follow-up work.
