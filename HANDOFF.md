# Release handoff

## Changes
- Added a consistent dark menu, loading and recovery screens, pause/resume, responsive touch layout, persistent mute and garage paint finishes.
- Added instanced roadside barriers and finish markers. Cached textures, reduced shadow and reflection updates, and lowered mobile rendering cost.
- Balanced and pooled synthesized audio cues, added finish audio, and disconnected finished audio nodes.
- Fixed tab-switch timing, graphics context recovery, classic-finish menu transitions and invalid saved settings.

## Verification
- `npm test` passed 36 tests. `npm run build` succeeded and both generated HTML files have identical hashes.
- A Node CPU simulation completed 50 hard-difficulty races in 234 ms on this workspace. This excludes rendering and is not a device FPS measurement.
- Browser gameplay QA could not be completed because the browser policy blocks the local file. Desktop/375 px layouts, touch hardware, GPU performance and audio playback still need hands-on verification.
- No local commit was created because this workspace has no Git metadata. Nothing was pushed or deployed.

## Run
Install Node.js, run `npm ci`, `npm test`, then `npm run build`. Open `index.html` in a WebGL-capable browser. W/A/S/D drive, Shift/Ctrl change gears, Space boosts, and Escape pauses.
