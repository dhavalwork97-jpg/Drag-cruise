import test from 'node:test';
import assert from 'node:assert/strict';
import { createTrafficManager } from '../src/drag/traffic.js';

test('createTrafficManager initializes vehicles distributed across lanes', () => {
  const tm = createTrafficManager();
  tm.init(1000);
  assert.ok(tm.vehicles.length >= 5, 'should spawn at least 5 civilian vehicles');
  
  // Verify vehicles have valid lanes (0, 1, or 2) and positive distances
  for (const v of tm.vehicles) {
    assert.ok(v.lane >= 0 && v.lane <= 2, 'lane must be 0, 1, or 2');
    assert.ok(v.d > 100 && v.d < 1000, 'distance must be along the track');
    assert.ok(v.speed > 0, 'civilian car should have forward speed');
  }
});

test('checkCollision detects collision when player is in same lane and near distance', () => {
  const tm = createTrafficManager();
  tm.vehicles = [
    { lane: 0, d: 300, speed: 15 },
    { lane: 1, d: 500, speed: 15 },
    { lane: 2, d: 700, speed: 15 }
  ];

  // Player at 300m in Lane 0 (offset -3.5) -> Hit!
  const hit = tm.checkCollision(300, -3.5);
  assert.ok(hit !== null, 'should detect collision in Lane 0');
  assert.equal(hit.lane, 0);

  // Player at 300m in Lane 1 (offset 0) -> Miss (different lane)!
  const missLane = tm.checkCollision(300, 0);
  assert.equal(missLane, null, 'should not collide when in different lane');

  // Player at 350m in Lane 0 (offset -3.5) -> Miss (far distance)!
  const missDist = tm.checkCollision(350, -3.5);
  assert.equal(missDist, null, 'should not collide when distance is far');
});

test('update advances civilian cars along the track', () => {
  const tm = createTrafficManager();
  tm.vehicles = [{ lane: 1, d: 300, speed: 15 }];

  tm.update(1.0); // 1 second
  assert.equal(tm.vehicles[0].d, 315);
});

test('extended course has staggered traffic across its full length', async () => {
  const {FINISH}=await import('../src/drag/race-manager.js');
  const {GRID_OFFSETS}=await import('../src/drag/opponents.js');
  const tm=createTrafficManager(null,null,GRID_OFFSETS);
  tm.init(FINISH);
  assert.ok(tm.vehicles.length>=20);
  assert.equal(new Set(tm.vehicles.map(v=>v.lane)).size,4);
  assert.ok(tm.vehicles.at(-1).d>FINISH-200);
});
