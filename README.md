# Drag Cruise & Coast Run

A realistic 3D racing game built with Three.js with two modes, **Race** and **Drag Race**.

## Features

### 🏁 Game Modes
1. **Drag Race Mode:**
   - **Manual Gear Shifting:** Shift UP with `Shift`, Shift DOWN with `Ctrl`.
   - **Launch Staging:** Hold `↑` during 3-2-1 countdown to hold RPM in the green zone (5.5k–6.5k RPM) for a **PERFECT LAUNCH**.
   - **Manual Throttle:** Hold W or Up to accelerate.
   - **Free Steering:** Hold `←` and `→` (or `A`/`D`) to move across the lanes.
   - **Civilian Traffic Dodging:** Maneuver around traffic cars cruising ahead. Crashing totals your ride (**TOTALED**).
   - **Engine Blowouts:** Continuous redlining (>2.8s) overheats and blows your engine (**BLOWN ENGINE**).
   - **Nitrous Oxide (NOS):** Hold `Space` while accelerating for a boost. The camera stays fixed.
   - **Authentic 2D Canvas Drag HUD:** Circular analog tachometer dial (0–9k RPM), needle sweep, green power band, gear number, digital speedometer (`KM/H`), NOS pressure meter, and floating arcade shift notifications.
2. **Race:** free steering with continuous throttle and braking, against three rivals.

Both modes run on every track.

### 🛣️ Tracks
- **Ahmedabad City:** a fixed 2.9 km route on real streets with four turns: Ashram Road → C.G. Road → Samartheshwar Mahadev Road → Netaji Road → past Law Garden. Traffic runs both ways and keeps left. Brake for the turns: an arrow sign and a HUD cue warn you, and going too fast pushes you into the outside barrier. The street is lined with buildings, Gujarati/English street signs and shop boards (all business names are invented). No minimap or landmarks yet.
- **Ahmedabad**, **Riverfront**, **Red Rock:** the straight scenic tracks.

Map data © OpenStreetMap contributors, [ODbL](https://www.openstreetmap.org/copyright). The game makes no map requests; the route is committed in `src/city/route-data.json`. To rebuild it from an Overpass JSON export: `node scripts/build-route.mjs export.json`.

### 🚗 Cars
- **Red Coupe:** Custom procedural SDF model.
- **Kurogane Raijin S92:** Realistic 3D sports coupe model.

## Controls

| Action | Drag Race | Race |
|---|---|---|
| **Shift Up** | `Shift` (or on-screen `▲ SHIFT`) | — |
| **Shift Down** | `Ctrl` (or on-screen `▼ CTRL`) | — |
| **Steer** | `←` / `→` | `←` / `→` |
| **Throttle** | `W` / `↑` (hold to accelerate) | `W` / `↑` (Accelerate) |
| **Brake** | `↓` | `↓` (Brake) |
| **NOS Boost** | `Space` (or on-screen `NOS`) | — |

## Play
- **GitHub Pages:** Settings → Pages → Deploy from branch → `main`, folder `/ (root)`.
- **Locally:** Run `python3 -m http.server 8080` and open [http://localhost:8080](http://localhost:8080).

Add `?stats=1` to the address to see frame rate and draw calls per frame.

## Build & Test

```bash
npm install
npm test       # Run the automated tests
npm run build  # Rebundles src/ into index.html
```
