import test from 'node:test';
import assert from 'node:assert/strict';
import { TRACKS, getTrackConfig } from '../src/drag/tracks.js';

test('TRACKS defines sunset, neon, and desert configurations', () => {
  assert.ok(TRACKS.sunset, 'sunset track must exist');
  assert.ok(TRACKS.neon, 'neon track must exist');
  assert.ok(TRACKS.desert, 'desert track must exist');

  assert.equal(TRACKS.sunset.name, 'Sunset Coast');
  assert.equal(TRACKS.neon.name, 'Midnight Neon');
  assert.equal(TRACKS.desert.name, 'Red Rock Desert');
});

test('getTrackConfig returns valid config with fallback', () => {
  const neon = getTrackConfig('neon');
  assert.equal(neon.id, 'neon');
  assert.ok(neon.lighting);
  assert.ok(neon.road);

  const fallback = getTrackConfig('unknown');
  assert.equal(fallback.id, 'sunset');
});
