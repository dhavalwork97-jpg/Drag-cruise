# Drag Cruise — Fun, Emissive Lighting & Cold-Start Upgrade Design

**Date:** 2026-12-31  
**Approach:** Approach A — Modular Upgrade Pass  
**Scope:** Items 1, 2, 3, and 5 from the senior-dev audit (Item 4 — zero-backend viral links / shareable score cards — is intentionally deferred for a follow-up pass).

---

## Intent & Why

Turn Drag Cruise from a well-engineered manual-shift tech demo into a visceral, high-contrast, replayable arcade drag racer that feels exciting in the first 3 seconds and keeps players hitting **Race Again**:

1. **Risk-reward traffic loop** so weaving past cars at 280 km/h feels thrilling and pays off.
2. **Emissive lighting & speed juice** (including a **Midnight Neon** track, underglow, headlight ground cones, customizable exhaust flames, dynamic FOV, camera shake, and speed lines) so the game looks unforgettable.
3. **Spendable garage progression** so earned credits buy real performance upgrades and emissive cosmetics, paired with track personal bests and win streaks.
4. **Fast cold-start loading** by splitting the 2.6 MB `raijin.glb` binary out of the inline HTML bundle so mobile visitors load ~5× faster.

## Goals, Non-Goals, Anti-Goals

### Goals
- Add **near-miss detection**, **combo multiplier** (`x1`→`x4`), **NOS refill**, floating `NEAR MISS` callouts, audio chime, and credit bonuses in Drag mode.
- Add **Midnight Neon** track (`midnight`) with emissive overhead gantries, glowing lane/edge strips, wet road reflections, deeper fog/sky mood, and stronger bloom (`0.42`).
- Enhance car & scene emissives: customizable **underglow** plane beneath the player car, subtle **headlight ground cones**, customizable **exhaust flame colors**, and brighter traffic tail/headlight cues on Midnight Neon.
- Add tactile **speed juice**: dynamic FOV punch on acceleration/NOS, micro camera shake on shift/launch/near-miss/crash, and lightweight CSS/canvas speed lines during NOS or high speed.
- Make credits spendable via a backward-compatible `dragCruiseProgressV1` store and compact **Garage / Upgrades** panel (`Engine`, `Gearbox`, `NOS`, `Underglow`, `Exhaust Flame`), plus per-track best times and win streak tracking.
- Emit `src/raijin.glb` as a static file (`raijin.glb` and `public/raijin.glb`) and fetch it lazily in the background so `index.html` / `public/index.html` drops from ~4.3 MB to under ~1 MB.

### Non-Goals
- No backend server, accounts, or online leaderboards.
- No viral challenge links or shareable image cards (Item 4 deferred).
- No changes to Classic Cruise steering physics beyond sharing track/garage visuals and lazy GLB loading.

### Anti-Goals
- Never break existing manual-shift feel, launch staging, or swept collision safety.
- Never block the default procedural Red Coupe from rendering/starting while `raijin.glb` loads.
- Never tank mobile FPS: use reused meshes/instancing and CSS/lightweight effects instead of heavy per-frame allocations or dynamic shadow-casting point lights.

---

## Constraints

- Zero new runtime dependencies (`three` 0.185.0 and `esbuild` 0.25.0 only).
- Must keep `npm run build` outputting valid artifacts for both GitHub Pages (root `index.html` + `raijin.glb`) and Vercel (`public/index.html` + `public/raijin.glb`).
- Must stay compatible with existing `localStorage` data written by `dragCruiseProgressV1`.
- Must pass `node --test tests/*.test.js` (after `npm ci`). Update `tests/tracks.test.js` to reflect the new 3-track lineup.

---

## Approaches Considered

- **Approach A: Modular Upgrade Pass (Chosen)** — Extend `src/drag/` and `src/kit/` with small, testable modules (`near-miss` logic inside `traffic.js`/`race-manager.js`, `garage-shop.js`, Midnight Neon in `tracks.js` + emissive instanced props in `game.js`, lazy GLB fetch in `build.mjs` + `game.js`). Clean, zero new deps, hits all 4 goals including the ~5× cold-start reduction.
- **Approach B: All-In Single Bundle** — Same gameplay/visual changes, but keep `raijin.glb` base64-inlined in `index.html`. Rejected because it preserves the 4.3 MB+ cold start and fails Item 5.

---

## Architecture & Component Design

### 1. Risk-Reward Traffic Loop
- **Detection (`src/drag/traffic.js`)**: Track a `nearMissed` set (cleared on `reset()`). When the player passes a traffic car longitudinally (`prevD <= v.d && d >= v.d`, or overlapping Z range) with horizontal separation `1.6 <= |x - laneX| <= 4.0` and speed `>= 28 m/s` (~100 km/h), emit a near-miss event once per vehicle.
- **Combo & Reward (`src/drag/race-manager.js` / `src/drag/powertrain.js`)**:
  - Maintain `nearMissCount`, `combo` (increments up to `4`, resets after `4.0 s` without another near-miss or on crash/brake-stop), and `nearMissBonusCredits`.
  - Each near-miss refills **+12% NOS** (clamped to `100%`), awards `10 * combo` bonus credits on finish, and triggers a crisp audio chime (`playNearMiss(combo)` in `src/drag/audio.js`).
- **HUD Feedback (`src/drag/hud.js` & `src/page.html`)**: Show a punchy floating callout (`NEAR MISS x2  +NOS`) and show near-miss count + bonus credits in the results screen (`src/drag/results.js`).

### 2. Emissive Lighting & Speed Juice
- **Midnight Neon Track (`src/drag/tracks.js` + `src/game.js`)**:
  - Add `TRACKS.midnight` (`id: 'midnight'`, `name: 'Midnight Neon'`, wet reflective road `wet: 0.55`, darker cool fog `#090d1a`, `fogDensity: 0.0028`, `exposure: 1.0`, `contrast: 1.32`, `bloom: 0.42`, lower ambient sun intensity).
  - Add instanced roadside neon edge strips (cyan/magenta alternating) and overhead emissive gantry light bars toggled on when `trackId === 'midnight'`.
  - Update traffic material emissive intensity on Midnight Neon (bright crimson taillights + subtle white/amber headlight strips).
- **Car Emissives (`src/kit/feedback.js`)**:
  - Add a soft radial-gradient **underglow** plane mounted directly under the car (`y = 0.03`), additive blended, tinted to the selected underglow color (`off`, `cyan`, `magenta`, `lime`, `amber`). Pulses stronger during NOS and near-misses.
  - Add twin additive **headlight ground cones** projected forward onto the road (stronger on Midnight Neon, subtle on Sunset/Desert).
  - Allow dynamic **exhaust flame color** (`cyan`, `amber`, `violet`, `emerald`) wired from the garage.
  - Add a backfire spark burst when triggering `PERFECT` shifts or NOS.
- **Camera & Screen Juice (`src/game.js` + `src/page.html`)**:
  - Dynamic FOV lerp from base FOV toward `+8°` based on speed and an extra `+6°` kick during NOS.
  - Decaying micro camera shake triggered by launch, shifts, near-misses, and crash.
  - Lightweight fixed `#speed-lines` overlay driven by CSS opacity/scale when speed > 200 km/h or NOS is active (`pointer-events: none`, zero GPU texture readback).

### 3. Spendable Garage, Tuning & Progression
- **Catalog & Economy (`src/drag/garage-shop.js`)**:
  - Performance upgrades (max Level 3 each, linear cost curve):
    - `engine`: `+6%` acceleration per level (costs `80`, `160`, `280`).
    - `gearbox`: `+5%` top speed & slightly faster clutch shift (costs `75`, `150`, `260`).
    - `nos`: `+20%` NOS burn efficiency/capacity feel (costs `60`, `130`, `220`).
  - Emissive cosmetics (one-time unlock, equippable anytime):
    - `underglow`: `off` (free), `cyan` (free starter!), `magenta` (`60`), `lime` (`60`), `amber` (`80`).
    - `flame`: `cyan` (free starter), `amber` (`50`), `violet` (`75`), `emerald` (`75`).
- **Persistence (`src/drag/progress.js`)**:
  - Keep `dragCruiseProgressV1` key and existing `credits`/`races` fields.
  - Add optional fields with safe defaults: `upgrades: { engine: 0, gearbox: 0, nos: 0 }`, `ownedUnderglow: ['off', 'cyan']`, `ownedFlames: ['cyan']`, `equippedUnderglow: 'cyan'`, `equippedFlame: 'cyan'`, `winStreak: 0`, `bestStreak: 0`, `bestTimes: {}`.
  - Expose `buyUpgrade(id)`, `buyCosmetic(kind, id)`, `equipCosmetic(kind, id)`, `recordBestTime(trackId, time)`, and `getPowertrainModifiers()`.
  - Apply `getPowertrainModifiers()` when creating/resetting the powertrain in `src/game.js`.
- **UI (`src/page.html` & `src/game.js`)**:
  - Add compact Upgrade & Emissives controls inside the existing Garage section of `#msg` (with clear credit balance and locked/owned/equipped state).
  - Show win streak and near-miss bonus in `src/drag/results.js`.

### 4. Cold-Start Optimization
- **Build (`build.mjs`)**:
  - Remove `loader: { '.glb': 'binary' }` and remove static `import glb from './raijin.glb'` from `src/game.js`.
  - Copy `src/raijin.glb` to both `./raijin.glb` (GitHub Pages root) and `public/raijin.glb` (Vercel `outputDirectory`).
- **Lazy Load (`src/game.js`)**:
  - Boot immediately with the procedural Red Coupe and hide the loading screen.
  - Fetch `./raijin.glb` asynchronously via `GLTFLoader().loadAsync('./raijin.glb')` in the background; reveal/enable the Raijin S92 button once loaded (and gracefully hide/disable it with a quiet console warning if fetch fails offline or on `file://`).

---

## Testing Strategy

- New unit tests:
  - `tests/garage-shop.test.js` — buying upgrades, insufficient funds, duplicate purchases, cosmetic equipping, backward-compatible `dragCruiseProgressV1` migration, win streaks, and powertrain modifiers.
  - `tests/near-miss.test.js` — near-miss trigger bounds, no double-count per vehicle, speed threshold, combo increment/expiry, and NOS refill clamping.
- Update `tests/tracks.test.js` for `sunset`, `desert`, and `midnight`.
- Run `npm ci && npm test && npm run build` and verify:
  - All tests pass.
  - `index.html` and `public/index.html` are identical and significantly smaller (< 1.2 MB).
  - `raijin.glb` and `public/raijin.glb` exist and match `src/raijin.glb`.

---

## Left to the Builder
- Exact CSS/pixel tuning of `#speed-lines`, Midnight Neon gantry spacing, and underglow/headlight cone alpha curves.
- Exact synth pitch scaling for `playNearMiss(combo)`.
- Exact placement of the compact Garage shop controls inside `#msg` so mobile layouts (`375px` width) stay clean and scrollable.
