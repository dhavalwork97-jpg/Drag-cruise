import test from 'node:test';
import assert from 'node:assert/strict';
import { TRACKS, getTrackConfig } from '../src/drag/tracks.js';

test('TRACKS contains only Sunset Coast and Red Rock Desert', () => {
  assert.ok(TRACKS.sunset, 'sunset track must exist');
  assert.ok(TRACKS.desert, 'desert track must exist');

  assert.equal(TRACKS.sunset.name, 'Sunset Coast');
  assert.equal(TRACKS.neon, undefined);
  assert.equal(TRACKS.desert.name, 'Red Rock Desert');
});

test('getTrackConfig returns valid config with fallback', () => {
  assert.equal(getTrackConfig('neon').id, 'sunset');
  const desert = getTrackConfig('desert');
  assert.ok(desert.lighting);
  assert.ok(desert.road);

  const fallback = getTrackConfig('unknown');
  assert.equal(fallback.id, 'sunset');
});
