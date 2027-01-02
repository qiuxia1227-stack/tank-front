# 钢铁战线 / STEEL FRONTIER

**v0.9.0-preview.2 — Ten-Mission Campaign, Upgrade Picker, Achievements & Mute**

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
| Single-player campaign / ten authored missions | Implemented in code; gameplay QA still required |
| Four distinct obstacle layouts and mission enemy rosters | Implemented in `src/levels.js`; gameplay balance not validated |
| Campaign selection, unlock progression and local persistence | Implemented; uses `sf_campaign_unlocked` (integer string 1–10) |
| Independent hull movement and turret aiming | Retained from v0.5 |
| Mobile dual-stick + desktop controls | Retained from v0.5; iPhone device QA not performed |
| Enemy AI: scout / assault / heavy / tactical | Four separate behavior functions implemented; trajectory distinction needs runtime observation |
| Tactical cover re-selection | Implemented using `findCover`, `clearShot` and periodic goal refresh; not device-tested |
| Pickups: heal / shield / damage / speed | Implemented with collision pickup, durations and HUD countdown |
| Synthesized audio effects and ambient tone | Web Audio synthesis implemented; actual browser playback not verified here |
| Detailed tank/terrain/effects rendering | Procedural Canvas rendering + title illustration; not a complete production asset pack |
| 10+ missions | Implemented (10 authored missions) |
| Online co-op / PvP / matchmaking / server authority | Not part of the v0.6.0 baseline; an experimental co-op foundation is added in v0.7.0-preview.3, but end-to-end networking is not yet verified |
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

## v0.7.0-preview.3 多人合作开发预览版

本版本在 v0.6.0 源码上增加 Node.js + WebSocket 合作房间与服务端权威战斗模拟。原有单人战役代码和资源保留；多人模式首阶段使用第一关地图数据。

### preview.3 修复记录
- 战斗中重连会恢复服务器当前快照；重连后重置输入序号，避免刷新页面后旧序号导致新输入被忽略。
- 战斗阶段重连不再向客户端广播大厅状态，避免恢复战斗后大厅覆盖战斗界面。
- 断线期间清空输入；服务端对超过 500ms 未更新的输入停止移动与开火。
- 护盾道具与护盾吸收伤害由服务端统一计算并同步。
- 新增重连、输入超时和护盾测试。

### 启动多人服务器

要求 Node.js 20 或更高版本。

```bash
npm install
npm start
```

默认监听 `0.0.0.0:3000`，健康检查：`http://localhost:3000/health`。

### 前端与房间操作

前端仍为静态 HTML/CSS/JavaScript，可由 GitHub Pages 托管。多人页面填写服务器地址，例如 `wss://your-service.example.com`（本地开发可填写 `ws://localhost:3000`）。服务器地址保存在当前浏览器 localStorage；它不保存或模拟战斗状态。

1. 玩家 A 填写服务器地址和昵称，创建房间。
2. A 把六位房间码分享给队友。
3. 玩家 B 使用相同服务器地址和房间码加入。
4. 房主开始战斗。预览版上限为 4 人。
5. 手机使用移动摇杆、瞄准摇杆和 FIRE 键；桌面使用 WASD/方向键移动、鼠标瞄准和左键开火。

### 部署

- GitHub Pages 只托管静态前端，不运行 Node.js/WebSocket 服务端。
- 将本仓库部署到支持 Node.js 长连接 WebSocket 的服务（例如 Render Web Service），启动命令 `npm start`。
- 使用服务商分配的 HTTPS/WSS 地址，在游戏多人页面填写 `wss://...`。
- `PORT` 由平台注入；本地默认 3000。
- 免费实例可能休眠并产生冷启动，不能视为始终在线的生产服务。

### 当前实现范围与已知限制

- 已实现：服务器端房间码生成、加入与人数上限、房主开始权限、玩家身份、输入验证、固定 25Hz 模拟、共享玩家/敌人/子弹状态、服务端移动与射击伤害结算、玩家死亡状态、短暂断线重连凭证（15 秒）、空房间清理、基础频率和消息大小限制。
- 多人地图：当前使用第一关地图/敌人配置；原四关仍在单人模式中。
- 多人敌人 AI 是独立的简化合作 AI，不等同于单人版完整 A* 战术 AI；多人模式道具效果尚未完整覆盖所有类型。
- 多人模式尚未实现复杂客户端预测/插值、账号系统、PvP、跨进程房间持久化或多实例共享状态。
- 浏览器端 UI 和触摸交互尚需真实 iPhone Safari/Chrome 验证。
- 客户端支持短时自动重连尝试；本预览版已修复战斗中重连恢复状态、避免战斗阶段误弹大厅，并在重连后重置输入序号。完整断线恢复仍需真实 WebSocket 端到端测试。
- 单人模式源码保留不代表本次已经完成完整回归测试；请按测试报告区分已执行项目。

### 测试命令

```bash
npm test
npm run check
```

本次预览版当前在开发环境中通过 10 项房间/模拟单元测试和 JavaScript 语法检查。由于该环境无法解析 npm registry 域名，`ws` 依赖未能安装，因此尚未启动真实 WebSocket 服务，也未完成双浏览器、iPhone 真机或公开云端部署测试。单元测试通过不等于多人联机验收通过。


## v0.8 integrated preview

- Campaign expanded from four to six authored missions; unlock progression now follows `window.LEVELS.length`.
- Local progression stores capped damage/armor upgrades in `sf_upgrades`, plus `sf_ach_first_win` and `sf_ach_boss_kill` achievement flags.
- Multiplayer rooms support `coop` and server-authoritative `pvp` modes, alternating teams, friendly-fire prevention, team elimination, and quick-join of open PvP lobbies.
- Server-side fire cadence remains authoritative (0.24s cooldown); clients cannot accelerate the fire rate by sending repeated input messages.
- Added a generated top-down vehicle/fortification atlas at `assets/war-assets-atlas.png`; the renderer uses tank variants and battlefield props with procedural fallback.
- Added low-health vignette, impact flash, screen shake, track rumble, and a synthesized low-frequency ambient music bed.

## Verification status

`npm run check` and `npm test` pass locally (14 tests). Real iPhone Safari/desktop Chrome playthroughs and two-browser Render WebSocket end-to-end tests have not yet been performed; do not treat this preview as production-verified.


## v0.9.0-preview.2 — current preview

- Expanded the single-player campaign to ten authored missions while preserving missions 1–6.
- Added three-choice permanent upgrade selection after victories (firepower, armor, speed); declining the picker defaults to firepower.
- Added achievement badges for first victory and command-tank defeat.
- Added a persistent synthesized-audio mute toggle (`sf_muted`) without external audio assets.
- Fixed health UI to display current/max HP percentages and changed atlas slicing to derive cell dimensions from the loaded image.
- Multiplayer fixed battlefield props are rendered only in co-op; PvP omits those decorative props.
- Atlas verified at 1536×1024 pixels (4×4 cells).
- Automated validation: see `TEST-REPORT.md`. iPhone, desktop-browser and live Render end-to-end testing remain unperformed.


## v0.10.0 visual integration (draft)

- Added an explicit sprite registry in `src/assets-config.js` for the currently committed `assets/war-assets-atlas.png` (1536×1024, 4×4).
- Tank hulls use fixed 3/4-view artwork without full-body 360° rotation; turret aiming remains independent.
- Added sprite-based prop rendering, layered cached terrain, and drawn pickup symbols.
- This branch is not released. The separately generated draft atlas PNG is not yet in the repository; this integration intentionally points to the existing committed atlas until the new binary asset can be added and validated.
