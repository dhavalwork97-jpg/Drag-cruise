# Drag Cruise & Coast Run

A realistic 3D racing game built with Three.js featuring both **Classic Coast Cruise** and an authentic **Need for Speed: Underground 2-Style Drag Race Mode**.

## Features

### 🏁 Game Modes
1. **NFSU2 Drag Race Mode:**
   - **Manual Gear Shifting:** Shift UP with `Shift`, Shift DOWN with `Ctrl`.
   - **Launch Staging:** Hold `↑` during 3-2-1 countdown to hold RPM in the green zone (5.5k–6.5k RPM) for a **PERFECT LAUNCH**.
   - **Automatic Wide-Open Throttle (WOT):** Full throttle engages on green light; focus entirely on shifting and steering.
   - **3-Lane Snap Steering:** Tap `←` and `→` (or `A`/`D`) to quickly hop lanes.
   - **Civilian Traffic Dodging:** Maneuver around traffic cars cruising ahead. Crashing totals your ride (**TOTALED**).
   - **Engine Blowouts:** Continuous redlining (>2.8s) overheats and blows your engine (**BLOWN ENGINE**).
   - **Nitrous Oxide (NOS):** Press `Space` for a massive burst of acceleration, camera FOV punch, and motion blur.
   - **Authentic 2D Canvas Drag HUD:** Circular analog tachometer dial (0–9k RPM), needle sweep, green power band, gear number, digital speedometer (`KM/H`), NOS pressure meter, and floating arcade shift notifications.
2. **Coast Cruise Mode:**
   - Original free-steering scenic drive along the coast with continuous throttle and braking.

### 🌴 3 Selectable Tracks
- **Sunset Coast:** Golden hour coastal highway flanked by rocky cliffs and ocean surf.
- **Midnight Neon:** Rain-slicked dark asphalt with wet reflections, neon streetlights, and starry night sky.
- **Red Rock Desert:** Sunbaked canyon sprint flanked by towering sandstone cliffs and arid sands.

### 🚗 Cars
- **Red Coupe:** Custom procedural SDF model.
- **Kurogane Raijin S92:** Realistic 3D sports coupe model.

## Controls

| Action | Drag Mode | Cruise Mode |
|---|---|---|
| **Shift Up** | `Shift` (or on-screen `▲ SHIFT`) | — |
| **Shift Down** | `Ctrl` (or on-screen `▼ CTRL`) | — |
| **Steer / Lane** | `←` / `→` (Lane Snap) | `←` / `→` (Analog Steer) |
| **Throttle** | Auto-WOT (Hold `↑` at line to stage) | `↑` (Accelerate) |
| **Brake** | `↓` | `↓` (Brake) |
| **NOS Boost** | `Space` (or on-screen `NOS`) | — |

## Play
- **GitHub Pages:** Settings → Pages → Deploy from branch → `main`, folder `/ (root)`.
- **Locally:** Run `python3 -m http.server 8080` and open [http://localhost:8080](http://localhost:8080).

## Build & Test

```bash
npm install
npm test       # Run 17 automated tests for powertrain, HUD, traffic, and lanes
npm run build  # Rebundles src/ into index.html
```
