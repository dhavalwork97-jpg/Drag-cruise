# Design Document: Need for Speed Underground 2 Drag Race Mode & Multi-Track System for Coast Run

**Date:** 2026-12-30  
**Status:** Ready for Final Approval  
**Target File:** `coast-run-realistic-06erub.html`

---

## 1. Intent & The "Why"
*Coast Run* is a realistic, procedural 3D driving game built in Three.js with custom SDF car modeling, physically based post-processing, and procedural audio. Currently, it features a single coastal track with continuous manual throttle.

This project introduces:
1. An authentic **Need for Speed: Underground 2 (NFSU2) Drag Race Mode** featuring manual gear shifts via `Shift` and `Ctrl`, launch staging, automatic wide-open throttle (WOT), lane-snap maneuvering, civilian traffic hazards, engine blowout risks, and a custom circular 2D Canvas tachometer/speedometer HUD.
2. A **Multi-Track System** with 3 distinct environments:
   - **Sunset Coast** (the original golden hour coastal highway)
   - **Midnight Neon Expressway** (authentic NFSU2 midnight street racing with wet asphalt and neon lights)
   - **Red Rock Desert Sprint** (sunbaked canyon highway flanked by towering sandstone cliffs)
3. A redesigned start menu allowing players to choose both their **Game Mode** and **Track**, with independent best times saved in `localStorage`.

---

## 2. Goals, Non-Goals & Anti-Goals

### Goals
- **Mode & Track Selection Menu:**
  - Game Modes: `Classic Cruise` and `NFSU2 Drag Race`.
  - Tracks: `Sunset Coast`, `Midnight Neon`, and `Red Rock Desert`.
  - Independent best times saved per track and mode in `localStorage`.
- **Environment & Multi-Track Architecture:**
  - Procedural lighting, sky, materials, and terrain switching between the 3 tracks without requiring external texture downloads or heavy asset loads.
  - **Sunset Coast:** Golden hour sunlight, ocean on the right, seaside cliffs on the left, asphalt, seagulls.
  - **Midnight Neon:** Nighttime sky, wet dark reflective asphalt, cyan/magenta neon streetlights and highway signs, moonlight, moody street-racing atmosphere.
  - **Red Rock Desert:** High-noon sun, arid canyon cliffs on both sides, desert sand shoulders, heat haze/dust particles.
- **Start-Line Countdown & Launch Staging (Drag Mode):**
  - 3-2-1-GO Christmas tree / countdown sequence with tone beeps.
  - Hold `ArrowUp` (or touch Gas) during countdown to stage launch RPM in the green zone (5,500–6,500 RPM) for a **"PERFECT LAUNCH"**.
- **Automatic Wide-Open Throttle (WOT) During Drag Race:**
  - Upon **GO**, the engine locks into full throttle automatically (classic NFSU2 drag mechanics), freeing the player's hands to concentrate entirely on steering, shifting, and NOS.
- **Manual Gear Shifting on PC & Touch:**
  - Shift UP: `Shift` key (or touch `▲ SHIFT`).
  - Shift DOWN: `Ctrl` key (or touch `▼ CTRL`).
  - 6-speed manual transmission with clutch disengagement delay (~120ms).
  - Shift evaluation: **EARLY SHIFT**, **GOOD SHIFT**, **PERFECT SHIFT**, and **LATE SHIFT** with corresponding torque modifiers.
- **Engine Blowout & Rev-Limiter:**
  - Rev-limiter bounce audio stutter at 8,200 RPM.
  - If redlining continuously for >2.8 seconds, the engine overheats: radiator smoke erupts, speed drops to zero, and the HUD pulses **"BLOWN ENGINE"**.
- **Lane-Snap Steering & Civilian Traffic Hazards:**
  - 3 lanes (`[-3.5m, 0m, +3.5m]`) smoothly following the highway curvature `q(z)`.
  - Tapping `ArrowLeft` / `A` or `ArrowRight` / `D` snaps the car smoothly across lanes with tire skids and chassis roll.
  - Procedural civilian traffic vehicles (sedans/wagons) placed across lanes; dodging them is mandatory.
  - Hitting a vehicle triggers crash physics, camera shake, debris/sparks, and a dramatic **"TOTALED"** failure state.
- **Nitrous Oxide (NOS):**
  - `Spacebar` (or touch `NOS`) delivers high-horsepower acceleration surge, camera FOV punch, and motion blur.
- **Authentic NFSU2 Drag HUD (2D Canvas Overlay):**
  - Circular tachometer with needle sweep (0–9,000 RPM), color-coded shift sweet spots, large gear number (`N`, `1`, `2`, `3`, `4`, `5`, `6`), digital speed (`km/h`), NOS meter, and glowing arcade notification banners.
- **Synthesized Audio Upgrades:**
  - True RPM-driven multi-oscillator pitch, turbo blow-off valve (BOV "psshh") on upshift, rev-limiter pops, tire squeals, and countdown tones.

### Non-Goals
- Multiplayer networking.
- Cosmetic car tuning garage.

### Anti-Goals
- Altering or breaking the physics, visuals, or performance of Classic Coast Run.
- Requiring a manual clutch pedal key (clutch is automatic upon shifting).

---

## 3. Constraints
- **Single-File Architecture:** The entire game must remain completely self-contained in `coast-run-realistic-06erub.html` with zero external build steps or external image/audio files.
- **Performance:** Retain full 60fps rendering with existing post-processing (Bloom, AO, AgX tone mapping).
- **Control Ergonomics:** Prevent browser keyboard conflicts (e.g. `Ctrl+A`, `Shift` key sticky-keys, default scrolling).

---

## 4. Detailed Technical Specifications

### 4.1 Menu & State Management
- Enhanced `#msg` modal with interactive selectors:
  - Mode buttons: `[ Classic Cruise ]` | `[ NFSU2 Drag Race ]`
  - Track buttons: `[ Sunset Coast ]` | `[ Midnight Neon ]` | `[ Red Rock Desert ]`
  - Start button and best time indicator (`Best: XX.XX s` dynamically loaded for selected mode/track).
- Global state:
  - `let gameMode = 'drag'; // 'classic' | 'drag'`
  - `let currentTrack = 'sunset'; // 'sunset' | 'neon' | 'desert'`
  - Race states: `WAITING`, `COUNTDOWN`, `RACING`, `FINISHED`, `BLOWN`, `TOTALED`.

### 4.2 Multi-Track Environment Engine
To swap tracks instantly without page reloads or memory leaks:
1. **Sunset Coast:**
   - Sky: Belfast sunset HDRI / procedural golden dusk sky.
   - Light: Warm directional sunlight (intensity 2.8, warm tint).
   - Surfaces: Standard asphalt, withered grass (left), coastal sand & ocean (right), seaside cliff (left).
   - Props: Seaside rocks, gulls, wooden posts.
2. **Midnight Neon Expressway:**
   - Sky: Dark deep blue/violet starry night sky texture.
   - Light: Low ambient moonlight + neon streetlights placed periodically along the highway.
   - Surfaces: Wet asphalt with high specularity/gloss (`wet: 0.8`), dark shoulders, glowing overhead highway signs.
   - Props: Overhead gantry signs with glowing neon text, illuminated road reflectors along lane dividers.
3. **Red Rock Desert Sprint:**
   - Sky: Scorching high-noon azure sky with blazing sun.
   - Light: Intense neutral/warm sunlight (intensity 3.4), subtle dust haze.
   - Surfaces: Weathered dry highway asphalt with faded yellow center line, red desert sand shoulders on both sides.
   - Props: Towering red sandstone cliffs mirrored on both sides of the road, desert scrub, desert boulders.

### 4.3 Drag Strip & Lane-Snap Steering
- Road lanes: 3 lanes with centerlines at `xOffset = -3.5m`, `0m`, `+3.5m`.
- World coordinates for lane `L`: `X = q(Z) + laneOffsets[L]`.
- Drag distance: 1,000 meters.
- Active lane index: `currentLane = 1` (0 = Left, 1 = Center, 2 = Right).
- Input triggers: `ArrowLeft` / `A` / Left Pad -> decrements lane. `ArrowRight` / `D` / Right Pad -> increments lane.
- Smooth damped interpolation (`se += (targetX - se) * Math.min(1, a * 14)`).
- Chassis roll angle `et` tilts into the lane change, and tire smoke particles (`Et.emit`) puff at rear tires.

### 4.4 Civilian Traffic Cars & Collision System
- 5–7 procedural civilian cars distributed along the 1,000m strip (e.g. at 250m, 420m, 580m, 720m, 860m, 930m).
- Placed in specific lanes, cruising forward at ~50–70 km/h.
- Procedural boxy civilian vehicles with glowing red taillights (especially striking on Midnight Neon!).
- Collision Detection:
  - Bounding box distance check between player car and civilian cars in the same lane.
  - If player collides:
    - State transitions to `TOTALED`.
    - Camera tumbles with impact velocity and heavy shake.
    - Glass/spark particles erupt (`Et.emit`).
    - Crashing sound (noise burst + low-frequency impact).
    - Large pulsing banner: **"TOTALED"** with restart button.

### 4.5 Staging & Countdown Launch
- 3-2-1-GO countdown (1 second intervals):
  - 3 beeps (440Hz), 1 GO horn (880Hz).
  - During countdown, player holds `ArrowUp` to rev engine.
  - Staging sweet spot: 5,500 – 6,500 RPM.
  - At GO:
    - Perfect Launch (RPM 5,500–6,500): +15 km/h instant bite, green popup **"PERFECT LAUNCH!"**.
    - Over-rev (RPM > 7,500): Wheelspin burnout, tire smoke, traction delay.
    - Under-rev (RPM < 4,000): Engine bogs down to 1,500 RPM.
- Once GO triggers, Wide-Open Throttle (WOT) is automatically maintained throughout the race.

### 4.6 Powertrain & Manual Transmission
- **Gears:** 1st through 6th.
- **Controls:** `Shift` = Upshift, `Ctrl` = Downshift (or mobile on-screen buttons).
- **Speed Limits per Gear:**
  - 1st: ~65 km/h
  - 2nd: ~110 km/h
  - 3rd: ~160 km/h
  - 4th: ~215 km/h
  - 5th: ~270 km/h
  - 6th: ~330+ km/h
- **Shift Evaluation:**
  - Early (`< 6,000 RPM`): **"EARLY SHIFT"** (torque cut, acceleration pauses).
  - Good (`6,000 – 7,100 RPM`): **"GOOD SHIFT"** (clean pull).
  - Perfect (`7,100 – 7,700 RPM`): **"PERFECT SHIFT!"** (+10% torque surge, BOV whoosh).
  - Late (`> 7,700 RPM`): **"LATE SHIFT"** (time lost in rev-limiter).
- **Engine Blowout:**
  - Redline duration accumulator when RPM >= 8,000.
  - If continuously bouncing at redline for > 2.8s:
    - State transitions to `BLOWN`.
    - Radiator smoke bursts from hood, throttle cuts, car coasts to stop.
    - HUD shows **"BLOWN ENGINE"**.

### 4.7 Nitrous Oxide (NOS)
- Key: `Spacebar` (or touch `NOS`).
- Capacity: 1 full bottle (~3.5 seconds burn duration).
- Boosts acceleration by +35 m/s², triggers screen motion blur, FOV kick, and blue exhaust flame effects.

### 4.8 NFSU2 Drag HUD (2D Canvas Overlay)
- Canvas element overlaid in lower-right:
  - 240px circular analog tachometer dial (0 to 9,000 RPM).
  - Sweeping needle with realistic inertia.
  - Arc color zones: Blue/White (0–6k), Neon Green Sweet Spot (7.1k–7.7k), Red Redline (8k+).
  - Huge bold center gear digit (`N`, `1`, `2`, `3`, `4`, `5`, `6`).
  - Digital speed readout (`km/h`) and distance counter.
  - Vertical/curved blue NOS pressure gauge.
  - Arcade animated popup messages (`PERFECT SHIFT!`, `GOOD SHIFT`, `PERFECT LAUNCH!`, `TOTALED`, `BLOWN ENGINE`).

### 4.9 Procedural Audio Synthesis
- Dynamic multi-sawtooth oscillator mapped precisely to simulated RPM.
- Rev limiter stutter (rapid 15Hz volume chopping at 8,200 RPM).
- Turbo blow-off valve (BOV) hiss/whistle on upshift.
- Tire screech noise on lane shift and hard launch.
- Countdown sequence beeps.
- Crash impact sound on collision.
