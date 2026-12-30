import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateRpmAngle, getShiftAlertColor } from '../src/drag/hud.js';

test('calculateRpmAngle maps 0 to 9000 RPM to sweep angles (-135deg to +135deg)', () => {
  const angle0 = calculateRpmAngle(0);
  const angle4500 = calculateRpmAngle(4500);
  const angle9000 = calculateRpmAngle(9000);

  // In radians: -135deg is ~ -2.356, 0deg is 0, +135deg is ~ 2.356
  assert.ok(Math.abs(angle0 - (-135 * Math.PI / 180)) < 0.01);
  assert.ok(Math.abs(angle4500 - 0) < 0.01);
  assert.ok(Math.abs(angle9000 - (135 * Math.PI / 180)) < 0.01);
});

test('getShiftAlertColor returns appropriate colors for ratings', () => {
  assert.equal(getShiftAlertColor('PERFECT'), '#00ff88');
  assert.equal(getShiftAlertColor('GOOD'), '#aaff00');
  assert.equal(getShiftAlertColor('EARLY'), '#00d0ff');
  assert.equal(getShiftAlertColor('LATE'), '#ff4444');
  assert.equal(getShiftAlertColor('BLOWN'), '#ff0033');
  assert.equal(getShiftAlertColor('TOTALED'), '#ff0000');
});
