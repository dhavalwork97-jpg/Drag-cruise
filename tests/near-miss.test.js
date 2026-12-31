import test from 'node:test';
import assert from 'node:assert/strict';
import { createTrafficManager } from '../src/drag/traffic.js';
import { createRaceManager } from '../src/drag/race-manager.js';
import { createPowertrain } from '../src/drag/powertrain.js';

test('checkNearMiss triggers once per vehicle within tight lateral margin and high speed', () => {
  const offsets = [-4.5, -1.5, 1.5, 4.5];
  const traffic = createTrafficManager(null, null, offsets);
  traffic.init(600);
  const v = traffic.vehicles[0];
  const laneX = offsets[v.lane];

  // Too slow (< 28 m/s)
  assert.equal(traffic.checkNearMiss(v.d - 2, v.d + 2, laneX + 2.6, 20), null);
  // Too close (collision zone < 1.6)
  assert.equal(traffic.checkNearMiss(v.d - 2, v.d + 2, laneX + 1.2, 35), null);
  // Too far (> 4.0)
  assert.equal(traffic.checkNearMiss(v.d - 2, v.d + 2, laneX + 5.0, 35), null);

  // Valid near miss
  const hit = traffic.checkNearMiss(v.d - 2, v.d + 2, laneX + 2.6, 35);
  assert.ok(hit);
  assert.equal(hit.vehicle, v);
  assert.ok(Math.abs(hit.gap - 2.6) < 1e-6);

  // Duplicate pass for same vehicle must not fire again
  assert.equal(traffic.checkNearMiss(v.d - 2, v.d + 2, laneX + 2.6, 35), null);

  // Reset allows fresh near-miss in next race
  traffic.reset();
  assert.ok(traffic.checkNearMiss(v.d - 2, v.d + 2, laneX + 2.6, 35));
});

test('recordNearMiss increments combo up to 4, refills NOS clamped at 100, and decays after 4s', () => {
  const race = createRaceManager();
  race.reset('normal', 0);
  const pt = createPowertrain();
  pt.nosRemaining = 70;

  const r1 = race.recordNearMiss(pt);
  assert.deepEqual(r1, { combo: 1, count: 1, nosAdded: 12, creditsAdded: 10 });
  assert.equal(pt.nosRemaining, 82);

  const r2 = race.recordNearMiss(pt);
  assert.deepEqual(r2, { combo: 2, count: 2, nosAdded: 12, creditsAdded: 20 });
  assert.equal(pt.nosRemaining, 94);

  // Clamps NOS at 100
  const r3 = race.recordNearMiss(pt);
  assert.equal(r3.combo, 3);
  assert.equal(r3.nosAdded, 6);
  assert.equal(pt.nosRemaining, 100);

  const r4 = race.recordNearMiss(pt);
  assert.equal(r4.combo, 4);

  // Caps combo at 4
  const r5 = race.recordNearMiss(pt);
  assert.equal(r5.combo, 4);
  assert.equal(race.player.nearMissCount, 5);
  assert.equal(race.player.nearMissBonusCredits, 10 + 20 + 30 + 40 + 40);

  // Decay after > 4.0s without another near miss
  race.advance(4.1, { previousDistance: 100, distance: 110, speed: 35, nos: pt.nosRemaining });
  assert.equal(race.player.combo, 0);
});
