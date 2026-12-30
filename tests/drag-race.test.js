import test from 'node:test';
import assert from 'node:assert/strict';
import { createPowertrain } from '../src/drag/powertrain.js';

test('createPowertrain initializes in 1st gear at idle RPM', () => {
  const pt = createPowertrain();
  assert.equal(pt.gear, 1);
  assert.equal(pt.rpm, 1000);
  assert.equal(pt.isBlown, false);
});

test('shiftUp and shiftDown update gears within bounds 1-6', () => {
  const pt = createPowertrain();
  pt.shiftUp();
  assert.equal(pt.gear, 2);
  pt.shiftDown();
  assert.equal(pt.gear, 1);
  pt.shiftDown(); // clamped at 1
  assert.equal(pt.gear, 1);

  for (let i = 0; i < 10; i++) pt.shiftUp();
  assert.equal(pt.gear, 6); // clamped at 6
});

test('shift rating evaluates EARLY, GOOD, PERFECT, and LATE correctly', () => {
  const pt = createPowertrain();
  
  pt.rpm = 5000;
  assert.equal(pt.evaluateShift(pt.rpm), 'EARLY');

  pt.rpm = 6500;
  assert.equal(pt.evaluateShift(pt.rpm), 'GOOD');

  pt.rpm = 7400;
  assert.equal(pt.evaluateShift(pt.rpm), 'PERFECT');

  pt.rpm = 8100;
  assert.equal(pt.evaluateShift(pt.rpm), 'LATE');
});

test('engine blows after continuous redline for > 2.8 seconds', () => {
  const pt = createPowertrain();
  pt.gear = 1;
  pt.speed = 18; // ~65 km/h redline in 1st gear
  pt.rpm = 8200;

  // Update with 2.5 seconds at redline -> still running
  pt.update(2.5, true, false, false);
  assert.equal(pt.isBlown, false);

  // Update with additional 0.4 seconds (total 2.9s) -> blown!
  pt.update(0.4, true, false, false);
  assert.equal(pt.isBlown, true);
});
