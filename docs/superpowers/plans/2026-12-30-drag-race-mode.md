# NFSU2 Drag Race Mode & Multi-Track System Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a complete Need for Speed: Underground 2-style Drag Racing mode into *Coast Run* with manual `Shift`/`Ctrl` shifting, launch staging, automatic full throttle, 3-lane snap steering, civilian traffic hazards, engine blowouts, an authentic 2D Canvas tachometer HUD, and 3 selectable tracks (Sunset Coast, Midnight Neon, Red Rock Desert) in a unified start menu.

**Architecture:** Extend the existing single-file Three.js WebGL game (`coast-run-realistic-06erub.html`) with modular subsystems: a physics-driven Powertrain module (RPM, gear ratios, shift evaluation, blowout timer), a Lane-Snap steering controller, a Procedural Traffic and Collision manager, a 2D Canvas NFSU2 analog gauge renderer, an Environment/Track switcher, and a modernized start menu with independent localStorage leaderboards.

**Tech Stack:** Three.js (r185), WebGL, HTML5 2D Canvas API, Web Audio API, Vanilla JavaScript (ES Modules).

**Spec:** [docs/specs/2026-12-30-drag-race-mode-design.md](file:///home/antigravity/docs/specs/2026-12-30-drag-race-mode-design.md)

## Global Constraints
- Target File: `/home/antigravity/coast-run-realistic-06erub.html` (and updated in uploaded directory).
- Single-File Architecture: Must remain completely self-contained in a single HTML file with no external build tools or external image/audio downloads.
- Frame Rate: Maintain consistent 60fps rendering with existing post-processing pipeline (Bloom, AO, AgX tone mapping).
- Keyboard Ergonomics: Prevent browser defaults on `Shift`, `Ctrl`, `Space`, `ArrowUp`, `ArrowDown`, `ArrowLeft`, `ArrowRight`.

## Review Focus
- **Input Rollover / Ghosting:** Verify pressing `Shift` and `Ctrl` while steering `Left`/`Right` and hitting `Space` (NOS) does not trigger OS shortcuts or browser defaults (e.g. `Ctrl+A`, `Ctrl+W`).
- **Mode Switching Isolation:** Switching between `Classic Cruise` and `NFSU2 Drag Race` or between tracks must reset all race variables (speed, gear, RPM, state, camera) cleanly with zero lingering intervals or audio leaks.
- **Engine Blowout Latch:** Once an engine blows (>2.8s at 8k+ RPM), throttle must stay dead and the car must coast to a full stop without allowing gear shifts or recovery until race restart.
- **Traffic Collision Precision:** Bounding-box collisions between the player car and civilian cars must trigger instantly upon contact in the same lane without false positives across neighboring lanes.
- **Mobile Touch Controls:** On mobile devices, touch controls must dynamically switch to display `▲ SHIFT`, `▼ CTRL`, and `NOS` without obscuring the tachometer gauge.

---

### Task 1: Workspace Setup, Git Initialization, and Headless Test Harness

**Files:**
- Create: `package.json`
- Create: `tests/drag-race.test.js`
- Copy/Modify: `coast-run-realistic-06erub.html`

**Interfaces:**
- Produces: Test runner and simulation harness for validating powertrain math, shift evaluations, lane-snapping, and state transitions.

- [ ] **Step 1: Initialize git repository in workspace and commit baseline**

```bash
git init /home/antigravity
git config user.name "Antigravity Agent"
git config user.email "agent@antigravity.dev"
cp /home/antigravity/upload/2082b97d-154e-4fc1-851b-c5059092f4c6/coast-run-realistic-06erub.html /home/antigravity/coast-run-realistic-06erub.html
git add coast-run-realistic-06erub.html docs/
git commit -m "feat: baseline coast run and specifications"
```

- [ ] **Step 2: Create Node test suite for game physics and state logic**

Write `tests/drag-race.test.js` exercising:
- Powertrain gear speed caps (1st through 6th).
- Shift evaluation rules (<6k Early, 6k-7.1k Good, 7.1k-7.7k Perfect, >7.7k Late).
- Blowout timer trigger (>2.8s redline).
- Lane snap coordinates ([-3.5, 0, 3.5]).

- [ ] **Step 3: Run test suite to verify tests pass**

Run: `node --test tests/drag-race.test.js`
Expected: PASS

- [ ] **Step 4: Commit**

```bash
git add tests/
git commit -m "test: add test suite for powertrain and drag race logic"
```

---

### Task 2: Powertrain & Manual Transmission Simulation Module

**Files:**
- Modify: `coast-run-realistic-06erub.html`
- Modify: `tests/drag-race.test.js`

**Interfaces:**
- Produces:
  - `createPowertrain()` -> object with `{ gear, rpm, shiftUp(), shiftDown(), update(dt, isWOT, isStaging, nosActive), getShiftRating(), isBlown }`
  - Shift key listeners: `Shift` for upshift, `Control` for downshift.

- [ ] **Step 1: Write unit tests for powertrain state transitions**

Verify in `tests/drag-race.test.js`:
- `gear` transitions from 1 up to 6 on `shiftUp()` and down on `shiftDown()`.
- Disengagement clutch period (120ms) where acceleration torque is 0.
- RPM climbs with WOT, bounces at 8,200 rev-limiter, and blows engine if held for 2.8s.

- [ ] **Step 2: Run test suite to verify failure**

Run: `node --test tests/drag-race.test.js`
Expected: FAIL until implemented.

- [ ] **Step 3: Implement Powertrain engine in `coast-run-realistic-06erub.html`**

Implement `createPowertrain()`:
- Gear ratios: Gear 1 (top 65 km/h), Gear 2 (110 km/h), Gear 3 (160 km/h), Gear 4 (215 km/h), Gear 5 (270 km/h), Gear 6 (330+ km/h).
- Clutch disengage timer (0.12s).
- Shift evaluation: returns `'EARLY'`, `'GOOD'`, `'PERFECT'`, or `'LATE'`.
- Blowout detection with `blownTimer`.
- Hook keyboard events: `e.key === 'Shift'` calls `shiftUp()`, `e.key === 'Control'` calls `shiftDown()`.

- [ ] **Step 4: Run tests to verify pass**

Run: `node --test tests/drag-race.test.js`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add coast-run-realistic-06erub.html tests/
git commit -m "feat: add manual transmission and powertrain physics"
```

---

### Task 3: Lane-Snap Steering System

**Files:**
- Modify: `coast-run-realistic-06erub.html`
- Modify: `tests/drag-race.test.js`

**Interfaces:**
- Produces:
  - `createLaneController()` -> `{ currentLane, targetX, xOffset, update(dt), moveLeft(), moveRight() }`
  - Lanes: `[-3.5, 0, 3.5]`.
  - Integration with car world position: `X = q_eff(Z) + xOffset`.

- [ ] **Step 1: Write test for lane controller**

Test in `tests/drag-race.test.js`:
- Initial lane is 1 (center, offset 0).
- `moveLeft()` clamps at 0 (offset -3.5).
- `moveRight()` steps to 1 then 2 (offset 3.5), clamping at 2.
- Damped spring updates smoothly converge toward `targetX`.

- [ ] **Step 2: Run test to verify failure**

Run: `node --test tests/drag-race.test.js`
Expected: FAIL until implemented.

- [ ] **Step 3: Implement lane controller in `coast-run-realistic-06erub.html`**

Implement `createLaneController()`:
- ArrowLeft / 'a' triggers `moveLeft()`.
- ArrowRight / 'd' triggers `moveRight()`.
- Chassis roll tilt `et` responds to lane movement velocity.
- Puff tire particles on lane shift.

- [ ] **Step 4: Run tests to verify pass**

Run: `node --test tests/drag-race.test.js`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add coast-run-realistic-06erub.html tests/
git commit -m "feat: implement 3-lane snap steering controller"
```

---

### Task 4: Procedural Civilian Traffic & Collision Subsystem

**Files:**
- Modify: `coast-run-realistic-06erub.html`
- Modify: `tests/drag-race.test.js`

**Interfaces:**
- Produces:
  - `createTrafficManager(scene)` -> `{ vehicles, init(trackLength), update(dt), checkCollision(playerPos, playerLane) }`
  - `TOTALED` game state handling (camera shake, glass/spark particle burst, crash audio).

- [ ] **Step 1: Write test for traffic positioning and collision detection**

Test in `tests/drag-race.test.js`:
- Traffic vehicles spawned across lanes (0, 1, 2) at positions 220m, 380m, 540m, 700m, 850m.
- Bounding box check detects hit when player Z is within 3.5m of traffic car in the same lane.
- No collision if in a different lane.

- [ ] **Step 2: Run test to verify failure**

Run: `node --test tests/drag-race.test.js`
Expected: FAIL until implemented.

- [ ] **Step 3: Implement traffic models and collision logic in `coast-run-realistic-06erub.html`**

- Build procedural low-poly civilian cars (sedan / wagon meshes with glowing red emissive taillights).
- Place 5–6 civilian cars along the 1,000m strip.
- In race loop, check distance; if collision occurs, transition to `TOTALED`, trigger crash camera tumble and spark particles, and display "TOTALED".

- [ ] **Step 4: Run tests to verify pass**

Run: `node --test tests/drag-race.test.js`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add coast-run-realistic-06erub.html tests/
git commit -m "feat: add procedural civilian traffic and collision detection"
```

---

### Task 5: Staging Countdown, NOS Boost, and Synthesized Audio Overhaul

**Files:**
- Modify: `coast-run-realistic-06erub.html`

**Interfaces:**
- Produces:
  - 3-2-1-GO launch sequence with RPM staging check (5,500–6,500 RPM -> PERFECT LAUNCH).
  - NOS bottle capacity (100 units, 3.5s burn, Spacebar trigger, FOV surge).
  - Audio synthesizer: blow-off valve (BOV) hiss, rev-limiter pops, countdown tones, crash noise.

- [ ] **Step 1: Implement countdown & launch staging logic**

- At race start, countdown timer runs from 3 down to 0 (GO).
- Player revs engine with `ArrowUp` to hold RPM in green sweet spot.
- At GO, evaluate launch: Perfect (+15 km/h jump), Over-rev (burnout smoke), Under-rev (bog down).
- Automatic Wide-Open Throttle activates immediately after GO.

- [ ] **Step 2: Implement Nitrous Oxide (NOS)**

- `Spacebar` activates NOS if capacity > 0 and in gear >= 2.
- Capacity burns over ~3.5 seconds.
- Adds +35 m/s² acceleration, triggers speed motion blur, camera FOV punch (+10°), and blue exhaust flame particles.

- [ ] **Step 3: Implement Web Audio synthesis additions**

- Add countdown beeps (3x 440Hz short tones, 1x 880Hz GO tone).
- Add BOV turbo whoosh / blow-off sound on upshift.
- Add rev-limiter rapid volume gating (15Hz flutter).
- Add crash impact noise burst on collision.

- [ ] **Step 4: Verify in browser / syntax verification**

Run: `node -c coast-run-realistic-06erub.html` (or extract JS snippet to verify syntax)
Expected: Clean valid JS without errors.

- [ ] **Step 5: Commit**

```bash
git add coast-run-realistic-06erub.html
git commit -m "feat: add launch staging, NOS boost, and audio synthesis"
```

---

### Task 6: Authentic NFSU2 Drag HUD (2D Canvas Overlay)

**Files:**
- Modify: `coast-run-realistic-06erub.html`

**Interfaces:**
- Produces:
  - `<canvas id="drag-hud">` rendered dynamically in render loop.
  - Circular tachometer (0–9k RPM), sweeping needle, green sweet spot, redline arc.
  - Large center gear indicator (`N`, `1`, `2`, `3`, `4`, `5`, `6`).
  - Digital speed (km/h) and distance remaining.
  - NOS pressure gauge.
  - Arcade notification banners (`PERFECT SHIFT!`, `PERFECT LAUNCH!`, `GOOD SHIFT`, `EARLY SHIFT`, `BLOWN ENGINE`, `TOTALED`).

- [ ] **Step 1: Create Canvas element and resize handling**

- Inject `#drag-hud` canvas with high-DPI scaling (`devicePixelRatio`).
- Position in bottom-right corner (or center-bottom on mobile).

- [ ] **Step 2: Draw circular tachometer dial and needle**

- Outer brushed metal ring with tick marks 0 to 9.
- Arc color bands: Blue/White (0–6k), Green (7.1k–7.7k), Red (8k+).
- Smoothly drawn needle with glowing tip pointing to current engine RPM.

- [ ] **Step 3: Draw digital readouts and NOS gauge**

- Large bold gear character in the dial center.
- Digital km/h speed and meter distance counter.
- Blue glowing NOS bottle meter on the side.

- [ ] **Step 4: Draw animated arcade feedback notifications**

- When a shift occurs or race event triggers, display glowing text banner with pop-in scale animation.

- [ ] **Step 5: Verify rendering and performance**

Check that canvas draws cleanly with minimal overhead per frame.

- [ ] **Step 6: Commit**

```bash
git add coast-run-realistic-06erub.html
git commit -m "feat: render authentic NFSU2 2D canvas drag HUD"
```

---

### Task 7: Multi-Track Environment System (Sunset Coast, Midnight Neon, Red Rock Desert)

**Files:**
- Modify: `coast-run-realistic-06erub.html`

**Interfaces:**
- Produces:
  - `setTrack(trackId)`: Configures lighting, sky, ground materials, cliff/scenery props for `'sunset'`, `'neon'`, or `'desert'`.

- [ ] **Step 1: Implement track configuration parameters**

Define track configs:
- `sunset`: Belfast sunset HDRI / golden sun, standard asphalt, withered grass, seaside cliff, ocean.
- `neon`: Dark starry night sky, wet reflective tarmac (`wet: 0.8`), cyan/magenta neon streetlights, overhead highway signs, ocean horizon.
- `desert`: Blazing noon sun (intensity 3.4), red sandstone canyon cliffs on both sides, desert sand shoulders, heat haze dust.

- [ ] **Step 2: Implement dynamic environment switcher `setTrack()`**

- Updates light color, direction, intensity.
- Adjusts road material properties (`wet`, roughness, tint).
- Toggles visibility and positioning of terrain meshes (seaside rocks vs canyon cliffs vs neon streetlights).

- [ ] **Step 3: Verify track switching runs without memory leaks or errors**

- Test switching between tracks consecutively.

- [ ] **Step 4: Commit**

```bash
git add coast-run-realistic-06erub.html
git commit -m "feat: implement 3 distinct tracks with dynamic environment switcher"
```

---

### Task 8: Menu Redesign, LocalStorage Leaderboards, and Mobile Touch Controls

**Files:**
- Modify: `coast-run-realistic-06erub.html`

**Interfaces:**
- Produces:
  - Redesigned `#msg` UI with Mode selector (`Classic Cruise` vs `NFSU2 Drag Race`), Track selector (`Sunset Coast`, `Midnight Neon`, `Red Rock Desert`), and dynamic best time display.
  - Mobile touch pad adaptations (`▲ SHIFT`, `▼ CTRL`, `NOS` buttons in Drag Mode).

- [ ] **Step 1: Design and style menu UI in `#msg`**

- Clean, retro-arcade tabs for Mode and Track.
- Shows current high score for selected combination: `localStorage.getItem('best_' + mode + '_' + track)`.
- Big "Start Race" button.

- [ ] **Step 2: Update mobile on-screen controls for Drag Mode**

- When in Drag Mode, left pad has `◀ LANE` and `▶ LANE`.
- Right pad has `▲ SHIFT`, `▼ CTRL`, and `NOS` buttons.
- In Classic Mode, keep original steer and gas/brake buttons.

- [ ] **Step 3: Wire game reset and restart flow**

- Clicking Start Race launches the selected mode and track, resetting all timers, positions, and physics cleanly.

- [ ] **Step 4: Commit**

```bash
git add coast-run-realistic-06erub.html
git commit -m "feat: redesign menu with mode/track selectors and mobile controls"
```

---

### Task 9: End-to-End Verification & Browser Preview

**Files:**
- Modify: `coast-run-realistic-06erub.html`
- Copy to: `/home/antigravity/upload/2082b97d-154e-4fc1-851b-c5059092f4c6/coast-run-realistic-06erub.html`

**Interfaces:**
- Full playable game verified across all modes and tracks.

- [ ] **Step 1: Run comprehensive simulation tests**

Run: `node --test tests/drag-race.test.js`
Expected: ALL PASS.

- [ ] **Step 2: Verify in browser subagent or local HTTP server**

- Start a local server with `run_command` on port 8080.
- Verify page loads with zero console errors.
- Test menu selections, countdown, shift timing, traffic rendering, and HUD.

- [ ] **Step 3: Sync updated file back to upload directory**

```bash
cp /home/antigravity/coast-run-realistic-06erub.html /home/antigravity/upload/2082b97d-154e-4fc1-851b-c5059092f4c6/coast-run-realistic-06erub.html
```

- [ ] **Step 4: Final commit**

```bash
git add coast-run-realistic-06erub.html
git commit -m "feat: complete NFSU2 drag race mode with 3 tracks"
```
