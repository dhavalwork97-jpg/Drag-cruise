import test from 'node:test';
import assert from 'node:assert/strict';
import { createLaneController } from '../src/drag/lanes.js';

test('createLaneController initializes at Center lane (offset 0)', () => {
  const lanes = createLaneController();
  assert.equal(lanes.currentLane, 1);
  assert.equal(lanes.targetX, 0);
  assert.equal(lanes.xOffset, 0);
});

test('moveLeft and moveRight transition across lanes within bounds 0-2', () => {
  const lanes = createLaneController();

  lanes.moveLeft();
  assert.equal(lanes.currentLane, 0);
  assert.equal(lanes.targetX, -3.5);

  lanes.moveLeft(); // clamped at 0
  assert.equal(lanes.currentLane, 0);
  assert.equal(lanes.targetX, -3.5);

  lanes.moveRight();
  assert.equal(lanes.currentLane, 1);
  assert.equal(lanes.targetX, 0);

  lanes.moveRight();
  assert.equal(lanes.currentLane, 2);
  assert.equal(lanes.targetX, 3.5);

  lanes.moveRight(); // clamped at 2
  assert.equal(lanes.currentLane, 2);
  assert.equal(lanes.targetX, 3.5);
});

test('update smoothly interpolates xOffset toward targetX with roll tilt', () => {
  const lanes = createLaneController();
  lanes.moveRight(); // targetX = 3.5

  lanes.update(0.1);
  assert.ok(lanes.xOffset > 0 && lanes.xOffset < 3.5, 'xOffset should interpolate smoothly');
  assert.ok(lanes.roll !== 0, 'roll tilt should be non-zero during lateral movement');

  // After enough time, should settle at 3.5
  for (let i = 0; i < 50; i++) lanes.update(0.05);
  assert.ok(Math.abs(lanes.xOffset - 3.5) < 0.01, 'xOffset should reach target');
  assert.ok(Math.abs(lanes.roll) < 0.01, 'roll should settle back to 0');
  assert.ok(Math.abs(lanes.yaw) < 0.01, 'yaw should settle back to 0');
});

test('roll and yaw stay clamped to subtle realistic angles during rapid double lane switch', () => {
  const lanes = createLaneController();
  lanes.moveLeft(); // 1 -> 0
  for (let i = 0; i < 20; i++) lanes.update(0.016);

  // Double jump 0 -> 2
  lanes.moveRight();
  lanes.moveRight();
  for (let i = 0; i < 30; i++) {
    lanes.update(0.016);
    assert.ok(Math.abs(lanes.roll) <= 0.056, `roll too large: ${lanes.roll}`);
    assert.ok(Math.abs(lanes.yaw) <= 0.141, `yaw too large: ${lanes.yaw}`);
  }
});
