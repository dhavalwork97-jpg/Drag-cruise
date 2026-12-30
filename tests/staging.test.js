import test from 'node:test';
import assert from 'node:assert/strict';
import { createCountdownManager } from '../src/drag/staging.js';

test('createCountdownManager initializes with 3 seconds countdown', () => {
  const cd = createCountdownManager();
  assert.equal(cd.timeLeft, 3.0);
  assert.equal(cd.isGo, false);
});

test('countdown counts down and triggers GO at 0', () => {
  const cd = createCountdownManager();

  cd.update(1.0);
  assert.equal(cd.getCountDisplay(), '2');
  assert.equal(cd.isGo, false);

  cd.update(1.0);
  assert.equal(cd.getCountDisplay(), '1');
  assert.equal(cd.isGo, false);

  cd.update(1.0);
  assert.equal(cd.getCountDisplay(), 'GO!');
  assert.equal(cd.isGo, true);
});

test('evaluateLaunch awards PERFECT, BURNOUT, or BOG based on RPM', () => {
  const cd = createCountdownManager();

  assert.equal(cd.evaluateLaunch(6000), 'PERFECT');
  assert.equal(cd.evaluateLaunch(7800), 'BURNOUT');
  assert.equal(cd.evaluateLaunch(3000), 'BOG');
});
