import test from 'node:test';
import assert from 'node:assert/strict';
import { TRACKS, getTrackConfig } from '../src/drag/tracks.js';

test('TRACKS contains Sunset Coast, Red Rock Desert, Midnight Neon, and Ahmedabad', () => {
  assert.ok(TRACKS.sunset, 'sunset track must exist');
  assert.ok(TRACKS.desert, 'desert track must exist');
  assert.ok(TRACKS.midnight, 'midnight track must exist');
  assert.ok(TRACKS.ahmedabad, 'ahmedabad track must exist');

  assert.equal(TRACKS.sunset.name, 'Sunset Coast');
  assert.equal(TRACKS.desert.name, 'Red Rock Desert');
  assert.equal(TRACKS.midnight.name, 'Midnight Neon');
  assert.equal(TRACKS.ahmedabad.name, 'Ahmedabad');
  assert.equal(TRACKS.midnight.lighting.bloom, 0.42);
  assert.equal(TRACKS.midnight.terrain.neonVisible, true);
  assert.equal(TRACKS.ahmedabad.terrain.ahmedabadVisible, true);
});

test('getTrackConfig returns valid config with fallback', () => {
  assert.equal(getTrackConfig('midnight').id, 'midnight');
  assert.equal(getTrackConfig('ahmedabad').id, 'ahmedabad');
  const desert = getTrackConfig('desert');
  assert.ok(desert.lighting);
  assert.ok(desert.road);

  const fallback = getTrackConfig('unknown');
  assert.equal(fallback.id, 'sunset');
});
