# Ahmedabad City mode: plan

## Status
- Phase 2 done: route module and tests, plain road, car and camera follow the road, barrier, finish.
- Change of direction (2 Jan): two modes, Race and Drag Race; Cruise is hidden; Ahmedabad City is a track in both.
- Done since: two-way traffic, three rivals, corner braking and turn warnings, buildings, Gujarati/English street signs and shop boards.
- Still to do: minimap, landmarks, a check on a real phone and GPU.
- Route: 2.91 km, minimum corner radius 30 m. Right at Income Tax onto C.G. Road (164 m), left onto Samartheshwar Mahadev Road (2001 m), right onto Netaji Road (2271 m), left to the finish (2732 m).
- The first surface stretch at Income Tax is unnamed in OSM; it is labelled Ashram Road. The Income Tax underpass is drawn flat.
- Rivals keep to their own side of the road; only the player can use the oncoming lanes. In Race mode rivals are capped near the player's top speed.

## Design
- `route.toWorld(s, lateral)` returns `{x, z, heading}`. Corners in the OSM centerline become circular arcs (radius 30 m), so position and heading stay continuous. Street order and junction points stay real; a 90° arc cuts about 10 m inside the junction centre.
- Existing tracks keep their own `x = curve(d) + lateral`, `z = -d` code; City mode branches beside it.
- Race logic, lanes, traffic and collisions use only `(s, lateral)`.
- Corner speed limit `sqrt(16 m/s² × radius)`: about 72 km/h at 25 m, to be tuned by driving. Above it the car drifts outward, hits the barrier and loses speed.
- Camera samples the route behind the car, so it stays inside the road corridor. A test checks that no building footprint enters that corridor.
- Road, kerbs and markings are meshes built from the route, not the current world-space shader.

## Every `z = -d` assumption
| Area | Where |
|---|---|
| Road, ground ribbons, lane markings, wet-road shader | `game.js` (`ribbon`, `CX`, `roadMat`) |
| Barriers, finish line and gate | `game.js` |
| Car position and heading, start placement, camera | `game.js` |
| Nitro, smoke, spark, debris and spray emit points and velocities | `game.js` |
| Traffic vehicles | `drag/traffic.js` (`fleet.update`) |
| Rival cars and start gantry | `kit/race-grid.js` |
| Tail-light trails | `kit/trails.js` (`z + 2.2`) |
| Gulls, sea, islands | `game.js`, hidden in City mode |
| Track scenery | `kit/ahmedabad.js`, `kit/riverfront.js`, `kit/scenery.js`, hidden in City mode |

## Files affected
**New**
- `src/city/route.js`: route geometry and `toWorld`
- `src/city/route-data.json`: processed OSM data, with attribution
- `scripts/build-route.mjs`: raw export to JSON; checks connectivity by shared node ids (one-way tags ignored), reports length and turns
- `src/city/corners.js`: safe speed, push-wide, turn warnings
- `src/city/road.js`: road, kerbs, markings, barriers, finish
- `src/city/scenery.js`: buildings, street signs, invented shop names, landmarks
- `src/city/minimap.js`
- `tests/route.test.js`, `tests/corners.test.js`, `tests/city-race.test.js`, `tests/city-scenery.test.js`

**Changed**
- `src/game.js`: City mode, route-based car, camera, effects and finish, per-mode race length, `?stats=1` overlay (FPS and draw calls)
- `src/drag/traffic.js`: place by route pose, slow for corners
- `src/drag/race-manager.js`, `src/drag/ai-racer.js`: optional speed limit so rivals brake
- `src/kit/race-grid.js`, `src/kit/trails.js`: follow route heading
- `src/page.html`: City button, turn cue, minimap, "© OpenStreetMap contributors"
- `index.html`, `public/index.html`: rebuilt by `npm run build`
- `README.md`: City mode and data licence (ODbL)

`build.mjs` should not need changes, since esbuild inlines the JSON into the single-file build.

## Phases
2. Route module, tests, plain grey road you can drive (car and camera follow heading).
3. Traffic, rivals, corner physics, turn warnings (arrow sign and HUD cue), camera polish, collisions, finish.
4. Scenery, signs, minimap.

Before calling it done: tests and build pass, a screenshot of every corner, draw calls and FPS before and after, and the single-file build checked.

## Baseline (before City mode, patch applied)
Headless Chromium, 1280×720, Med quality, first seconds of a race.

| Mode / track | Draw calls per frame, median (max) |
|---|---|
| Drag / Ahmedabad | 621 (786) |
| Cruise / Ahmedabad | 711 (760) |
| Drag / Riverfront | 350 (377) |
| Drag / Red Rock | 243 (389) |

FPS here is about 1.3 because there is no GPU (software rendering), so it says nothing about real devices. The `?stats=1` overlay is for reading real FPS on yours.

## Fixed on the way
- The lane-marking shader still used the old road curve since commit `0bfc315`, so markings crossed the straight tracks diagonally. It is now built from the same numbers as the road.
- The Pause and Sound buttons covered the speed and distance in Race mode.
- On a phone in landscape, the Drag Race position bar covered the steering buttons.

## Decisions
1. City controls are Cruise style: gas, brake, steer, no manual gears.
2. Three AI rivals plus traffic.
3. One-way tags in OSM are ignored (your call).
4. Traffic runs in both directions, keeping left: your direction in the two left lanes, oncoming in the two right lanes.
