# Drag Cruise Fun, Emissive Lighting & Cold-Start Upgrade Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Deliver near-miss traffic risk-reward combos, a Midnight Neon emissive lighting track with car underglow/headlight cones/speed juice, a spendable garage progression shop, and lazy `raijin.glb` loading for ~5× smaller initial HTML.

**Architecture:** Extend existing modular `src/drag/` and `src/kit/` modules with zero new dependencies. Unit-test every pure gameplay/economy rule under `node --test tests/*.test.js` first, then wire visuals, HUD, audio, and UI cleanly into `src/game.js` and `src/page.html`, and split `raijin.glb` out of `build.mjs`.

**Tech Stack:** Three.js `0.185.0`, esbuild `0.25.0`, Node.js `22` (`node --test`), vanilla HTML/CSS/ESM.

**Spec:** [2026-12-31-drag-cruise-fun-upgrade-design.md](../specs/2026-12-31-drag-cruise-fun-upgrade-design.md)

## Global Constraints

- Zero new runtime dependencies (`three` 0.185.0 and `esbuild` 0.25.0 only).
- `npm run build` must output matching `index.html` / `public/index.html` and `raijin.glb` / `public/raijin.glb` (for GitHub Pages root and Vercel `public/`).
- Backward-compatible with existing `dragCruiseProgressV1` `localStorage` entries containing only `{credits, races}`.
- Do not break manual shifting, launch staging, or swept collision safety.
- Do not block the default procedural Red Coupe from rendering/starting while `raijin.glb` loads.
- Use reused meshes/instancing and CSS effects for mobile FPS; no dynamic shadow-casting point lights.
- Run `npm ci` before full test/build verification (`node_modules` is absent in fresh workspaces).

## Review Focus

- **Legacy `dragCruiseProgressV1` migration:** Saved data containing only `{credits: 120, races: 3}` or corrupted JSON must initialize missing upgrade/cosmetic/streak fields cleanly without throwing or wiping credits.
- **Near-miss vs. crash overlap:** Passing a traffic car at horizontal offset `< 1.6` is a crash, never a near-miss; passing the same car twice or at low speed (`< 28 m/s`) must not emit duplicate or unearned near-misses.
- **NOS refill & combo bounds:** Refilling NOS on near-miss must clamp at `100`, combo must cap at `4`, and combo timer must expire after `4.0 s` without another pass.
- **Duplicate/unaffordable shop purchases:** Buying an upgrade above level 3, buying a cosmetic already owned, or buying with insufficient credits must return `false` and leave credits unchanged.
- **Missing/offline `raijin.glb` fetch:** If `./raijin.glb` fails to load (e.g. `file://` or offline), the Red Coupe must still boot and play cleanly with the Raijin button staying hidden/disabled.

---

### File Structure

- **Create:** `src/drag/garage-shop.js` — pure catalog of upgrades (`engine`, `gearbox`, `nos`) and emissive cosmetics (`underglow`, `flame`), plus helper functions for costs and modifiers.
- **Modify:** `src/drag/progress.js` — backward-compatible schema migration, upgrade/cosmetic purchase & equip, `winStreak`, `bestStreak`, `bestTimes`, and `getPowertrainModifiers()`.
- **Modify:** `src/drag/powertrain.js` — support `nosEfficiency` modifier (reduces NOS burn rate) and `clutchScale` modifier (faster shifts for gearbox upgrades).
- **Modify:** `src/drag/traffic.js` — add `checkNearMiss(prevD, d, x, speed)` with per-vehicle deduplication cleared on `reset()`, plus optional emissive boost setter for Midnight Neon traffic lights.
- **Modify:** `src/drag/race-manager.js` — track `nearMissCount`, `combo`, `comboTimer`, `nearMissBonusCredits`, and `recordNearMiss(powertrain)`.
- **Modify:** `src/drag/audio.js` — add `playNearMiss(combo)`.
- **Modify:** `src/drag/tracks.js` — add `TRACKS.midnight` (`Midnight Neon`) and apply optional `neonVisible` / `trafficEmissive` fields.
- **Modify:** `src/drag/results.js` — display near-miss count/bonus credits and win streak.
- **Modify:** `src/kit/feedback.js` — add customizable `underglow` ground plane, twin `headlightCones`, customizable exhaust `flame` color, and `setVisuals({underglow, flame, nightBoost})`.
- **Modify:** `src/game.js` — wire Midnight Neon instanced gantries/strips, near-miss loop + floating callout, dynamic FOV, micro camera shake, `#speed-lines`, garage shop UI bindings, powertrain modifiers, and lazy `GLTFLoader().loadAsync('./raijin.glb')`.
- **Modify:** `src/page.html` — add `Midnight Neon` track button, `#speed-lines` overlay, `#near-miss-pop` floating callout, and compact Upgrade & Emissives controls inside `#msg`.
- **Modify:** `build.mjs` — remove `.glb` inline binary loader, copy `src/raijin.glb` to `raijin.glb` and `public/raijin.glb`.
- **Create:** `tests/garage-shop.test.js`, `tests/near-miss.test.js`.
- **Modify:** `tests/tracks.test.js` (update for 3 tracks including `midnight`).

---

### Task 1: Garage Catalog & Backward-Compatible Progress Store

**Files:**
- Create: `src/drag/garage-shop.js`
- Modify: `src/drag/progress.js`
- Modify: `src/drag/powertrain.js`
- Test: `tests/garage-shop.test.js`

**Interfaces:**
- Produces in `src/drag/garage-shop.js`:
  - `UPGRADES` (`{ engine, gearbox, nos }`, each `{ id, name, maxLevel: 3, costs: number[] }`)
  - `UNDERGLOW_KITS` (`{ off, cyan, magenta, lime, amber }`, each `{ id, name, color: number|null, cost: number }`)
  - `FLAME_KITS` (`{ cyan, amber, violet, emerald }`, each `{ id, name, color: number, cost: number }`)
  - `getUpgradeCost(id, level): number|null`
  - `computePowertrainModifiers(upgrades): { acceleration, topSpeed, nosEfficiency, clutchScale }`
- Produces in `src/drag/progress.js`:
  - Existing getters (`credits`, `races`, `unlocks`, `next`) and `reward({ completed, won, launch, clean, bonusCredits })`
  - New getters: `upgrades`, `ownedUnderglow`, `ownedFlames`, `equippedUnderglow`, `equippedFlame`, `winStreak`, `bestStreak`, `bestTimes`
  - New methods: `buyUpgrade(id): boolean`, `buyCosmetic(kind, id): boolean`, `equipCosmetic(kind, id): boolean`, `recordBestTime(trackId, time): boolean`, `getPowertrainModifiers()`
- Consumes in `src/drag/powertrain.js`:
  - `createPowertrain({ acceleration=1, topSpeed=1, nosEfficiency=1, clutchScale=1 } = {})`

- [ ] **Step 1: Write the failing test `tests/garage-shop.test.js`**

Test:
- Legacy `{ credits: 120, races: 3 }` migrates cleanly with level-0 upgrades, free starter cosmetics (`off`, `cyan` underglow; `cyan` flame), `winStreak: 0`, `bestStreak: 0`, `bestTimes: {}`.
- Corrupted JSON falls back cleanly with 0 credits and starter defaults.
- `buyUpgrade('engine')` deducts `80`, advances level to `1`, rejects when credits insufficient, rejects above level `3`.
- `buyCosmetic('underglow', 'magenta')` deducts `60`, rejects duplicate purchase, auto-equips or allows `equipCosmetic('underglow', 'magenta')`.
- `equipCosmetic('flame', 'violet')` returns `false` when unowned and `true` after purchase.
- `computePowertrainModifiers({ engine: 3, gearbox: 2, nos: 1 })` returns `{ acceleration: 1.18, topSpeed: 1.10, nosEfficiency: 1.2, clutchScale: 0.84 }` (exact rounded/close checks).
- `reward({ completed: true, won: true, launch: 'PERFECT', clean: true, bonusCredits: 30 })` increments `winStreak`, updates `bestStreak`, and adds `bonusCredits`. A non-win resets `winStreak` to `0` without resetting `bestStreak`.
- `createPowertrain({ nosEfficiency: 1.2 })` burns less NOS than default over the same WOT boost step.

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test tests/garage-shop.test.js`
Expected: FAIL (`ERR_MODULE_NOT_FOUND` for `src/drag/garage-shop.js`).

- [ ] **Step 3: Implement `src/drag/garage-shop.js`**

Exact costs from spec:
- `engine`: `[80, 160, 280]`, `+0.06` acceleration per level.
- `gearbox`: `[75, 150, 260]`, `+0.05` topSpeed and `-0.08` clutchScale per level (min `0.7`).
- `nos`: `[60, 130, 220]`, `+0.20` nosEfficiency per level.
- `UNDERGLOW_KITS`: `off` (null, 0), `cyan` (0x00f0ff, 0), `magenta` (0xff2bd6, 60), `lime` (0x39ff14, 60), `amber` (0xffa600, 80).
- `FLAME_KITS`: `cyan` (0x7ecbff, 0), `amber` (0xff9b22, 50), `violet` (0xb24dff, 75), `emerald` (0x00ff99, 75).

- [ ] **Step 4: Update `src/drag/progress.js` and `src/drag/powertrain.js`**

In `src/drag/progress.js`, preserve `KEY='dragCruiseProgressV1'`, migrate missing/invalid fields defensively, persist on every mutation, and expose the interfaces above.
In `src/drag/powertrain.js`, accept `nosEfficiency=1` and `clutchScale=1`; set `this.clutchTimer = 0.12 * clutchScale` on shift and burn `28 * dt / nosEfficiency` during NOS.

- [ ] **Step 5: Run tests to verify they pass**

Run: `node --test tests/garage-shop.test.js tests/powertrain.test.js tests/progress.test.js`
Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add src/drag/garage-shop.js src/drag/progress.js src/drag/powertrain.js tests/garage-shop.test.js
git commit -m "feat: add garage shop catalog, spendable progress, and powertrain tuning"
```

---

### Task 2: Near-Miss Traffic Risk-Reward Loop & Audio Cue

**Files:**
- Modify: `src/drag/traffic.js`
- Modify: `src/drag/race-manager.js`
- Modify: `src/drag/audio.js`
- Modify: `src/drag/results.js`
- Test: `tests/near-miss.test.js`

**Interfaces:**
- Produces in `src/drag/traffic.js`:
  - `checkNearMiss(prevD, d, x, speed): { vehicle, gap } | null` (fires once per vehicle when passing `v.d`, `1.6 <= |x - offsets[v.lane]| <= 4.0`, and `speed >= 28`; cleared on `reset()`).
  - `setNightMode(isNight): void` (raises taillight emissive intensity on Midnight Neon when meshes exist).
- Produces in `src/drag/race-manager.js`:
  - `player` fields: `nearMissCount: 0`, `combo: 0`, `nearMissBonusCredits: 0`.
  - `recordNearMiss(powertrain): { combo, count, nosAdded, creditsAdded }`.
  - Combo decays to `0` after `4.0 s` without another near-miss during `advance(dt, ...)`.
- Produces in `src/drag/audio.js`:
  - `playNearMiss(combo = 1)` (ascending short chime gated by `allowed('nearMiss', .14)`).

- [ ] **Step 1: Write the failing test `tests/near-miss.test.js`**

Test:
- Passing a traffic vehicle at `|x - laneX| = 2.6` and `speed = 35` returns a near-miss object once; calling again for the same vehicle returns `null`.
- Passing at `|x - laneX| = 1.2` (collision zone) or `|x - laneX| = 5.0` (too far) returns `null`.
- Passing at `speed = 20` (`< 28 m/s`) returns `null`.
- `reset()` clears `nearMissed` so the next race triggers fresh near-misses.
- `recordNearMiss(powertrain)` increments `combo` up to cap `4`, adds `+12` NOS clamped at `100`, and adds `10 * combo` to `player.nearMissBonusCredits`.
- Advancing `4.1 s` without a near-miss resets `combo` back to `0`.

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test tests/near-miss.test.js`
Expected: FAIL (`checkNearMiss` is not a function).

- [ ] **Step 3: Implement near-miss logic in `src/drag/traffic.js` and `src/drag/race-manager.js`**

Use a `Set` on the traffic manager (`nearMissed`) cleared in `init()` and `reset()`. In `race-manager.js`, initialize `nearMissCount`, `combo`, `nearMissBonusCredits` on `player`, track `comboTimer`, decay it in `advance(dt, ...)`, and implement `recordNearMiss(powertrain)`.

- [ ] **Step 4: Add `playNearMiss(combo)` in `src/drag/audio.js` and surface bonuses in `src/drag/results.js`**

In `results.js`, pass `bonusCredits: p.nearMissBonusCredits || 0` into `progress.reward(...)` and include near-miss count / bonus and `progress.winStreak` in `.result-stats` and `.result-reward`.

- [ ] **Step 5: Run tests to verify they pass**

Run: `node --test tests/near-miss.test.js tests/race-manager.test.js tests/traffic.test.js`
Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add src/drag/traffic.js src/drag/race-manager.js src/drag/audio.js src/drag/results.js tests/near-miss.test.js
git commit -m "feat: add near-miss traffic combos, NOS refill, and audio chime"
```

---

### Task 3: Midnight Neon Track & Car Emissive Feedback

**Files:**
- Modify: `src/drag/tracks.js`
- Modify: `src/kit/feedback.js`
- Modify: `tests/tracks.test.js`

**Interfaces:**
- Produces in `src/drag/tracks.js`:
  - `TRACKS.midnight`: `id: 'midnight'`, `name: 'Midnight Neon'`, `lighting: { sunColor: 0x6ea8ff, sunIntensity: 0.75, fogColor: '#090d1a', fogDensity: 0.0028, exposure: 1.0, contrast: 1.32, bloom: 0.42 }`, `road: { tint: '#2a3040', wet: 0.55, roughness: 0.45 }`, `terrain: { cliffTint: '#1a2033', seaVisible: false, gullsVisible: false, neonVisible: true }`.
  - `applyTrack(trackId, ctx)` accepts optional `neonGroup` and `trafficManager` and toggles `neonGroup.visible` + `trafficManager.setNightMode(...)`.
- Produces in `src/kit/feedback.js`:
  - `createFeedback(scene, car)` returns `{ emit, update, setVisuals, pulse }`.
  - `setVisuals({ underglowColor, flameColor, nightBoost })` updates the additive underglow plane, exhaust flame color, and headlight ground-cone intensity.
  - `pulse(amount)` briefly boosts underglow glow on NOS/near-miss/perfect shift.

- [ ] **Step 1: Update `tests/tracks.test.js` for 3 tracks (`sunset`, `desert`, `midnight`)**

Assert `TRACKS.midnight.name === 'Midnight Neon'`, `TRACKS.midnight.lighting.bloom === 0.42`, `getTrackConfig('midnight').id === 'midnight'`, and `getTrackConfig('unknown').id === 'sunset'`.

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test tests/tracks.test.js`
Expected: FAIL (`TRACKS.midnight` is undefined).

- [ ] **Step 3: Implement `TRACKS.midnight` in `src/drag/tracks.js` and emissive feedback in `src/kit/feedback.js`**

In `src/kit/feedback.js`, reuse a single radial-gradient `CanvasTexture` for the underglow plane (`y = 0.03`, additive blending, `depthWrite: false`) and two forward-projected triangular/trapezoidal ground cone meshes (`y = 0.035`, soft white-cyan additive gradient) parented to `car`. Never allocate per frame in `update()`.

- [ ] **Step 4: Run tests to verify they pass**

Run: `node --test tests/tracks.test.js`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/drag/tracks.js src/kit/feedback.js tests/tracks.test.js
git commit -m "feat: add Midnight Neon track config and car underglow/headlight emissives"
```

---

### Task 4: Wire UI, Speed Juice, Midnight Neon Scenery & Lazy `raijin.glb`

**Files:**
- Modify: `src/page.html`
- Modify: `src/game.js`
- Modify: `build.mjs`

- [ ] **Step 1: Update `build.mjs` to emit `raijin.glb` separately**

Remove `loader: { '.glb': 'binary' }` from the esbuild options and copy `src/raijin.glb` to both `raijin.glb` and `public/raijin.glb` via `copyFile` from `node:fs/promises`.

- [ ] **Step 2: Update `src/page.html`**

Add:
- `<button data-track="midnight">Midnight Neon</button>` inside `#tracks`.
- `#speed-lines` fixed full-viewport overlay (`pointer-events: none`, radial CSS speed streaks fading in during high speed / NOS).
- `#near-miss-pop` floating callout banner (`pointer-events: none`).
- Compact `#shop-upgrades`, `#underglow-options`, and `#flame-options` button rows inside the Garage section of `#msg`, plus `#progress` showing credits and win streak.

- [ ] **Step 3: Wire everything in `src/game.js`**

- Replace `import glb from './raijin.glb'` with lazy background `new GLTFLoader().loadAsync('./raijin.glb')` after the Red Coupe is ready and the loading overlay is dismissed; reveal the Raijin button once loaded and degrade quietly on failure.
- Build an instanced `neonGroup` (alternating cyan/magenta roadside strip bars + overhead emissive highway gantries along the drag track) passed into `applyTrack(...)`.
- Apply `progress.getPowertrainModifiers()` when initializing/resetting `powertrain`, and wire shop upgrade/cosmetic buttons to `progress.buyUpgrade`, `progress.buyCosmetic`, `progress.equipCosmetic`, and `feedback.setVisuals(...)`.
- In the drag race loop: call `trafficManager.checkNearMiss(prevD, d, off, v)`, trigger `race.recordNearMiss(powertrain)`, `dragAudio.playNearMiss(ev.combo)`, `feedback.pulse(1)`, `shake = Math.max(shake, .28)`, and `#near-miss-pop`.
- Add dynamic FOV lerp (speed + NOS kick), decaying camera `shake` (on launch, shift, near-miss, crash), and `#speed-lines` opacity scaling (`v > 55 m/s` or `nosActive`).
- Record per-track best time via `progress.recordBestTime(currentTrack, race.player.finishTime)` on drag finish.

- [ ] **Step 4: Install dependencies, run full test suite, and build**

Run: `npm ci && npm test && npm run build`
Expected: All unit tests pass, `index.html` and `public/index.html` have identical SHA-256 hashes and are under `1.2 MB`, and `raijin.glb` matches `public/raijin.glb` and `src/raijin.glb`.

- [ ] **Step 5: Verify bundle sizes & commit**

Run: `ls -lh index.html public/index.html raijin.glb public/raijin.glb`
```bash
git add build.mjs src/page.html src/game.js index.html public/index.html raijin.glb public/raijin.glb
git commit -m "feat: wire Midnight Neon scenery, speed juice, garage shop UI, and lazy GLB loading"
```
