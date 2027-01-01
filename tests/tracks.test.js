import test from 'node:test';
import assert from 'node:assert/strict';
import { TRACKS, getTrackConfig } from '../src/drag/tracks.js';

test('TRACKS contains Ahmedabad, Riverfront, Red Rock Desert, and removes Midnight Neon', () => {
  assert.ok(TRACKS.ahmedabad, 'ahmedabad track must exist');
  assert.ok(TRACKS.riverfront, 'riverfront track must exist');
  assert.ok(TRACKS.desert, 'desert track must exist');
  assert.equal(TRACKS.midnight, undefined, 'midnight track must be removed');

  assert.equal(TRACKS.ahmedabad.name, 'Ahmedabad');
  assert.equal(TRACKS.riverfront.name, 'Riverfront');
  assert.equal(TRACKS.desert.name, 'Red Rock Desert');
  assert.equal(TRACKS.ahmedabad.terrain.ahmedabadVisible, true);
  assert.equal(TRACKS.riverfront.terrain.riverfrontVisible, true);
});

test('getTrackConfig returns valid config with fallback to ahmedabad', () => {
  assert.equal(getTrackConfig('riverfront').id, 'riverfront');
  assert.equal(getTrackConfig('ahmedabad').id, 'ahmedabad');
  const desert = getTrackConfig('desert');
  assert.ok(desert.lighting);
  assert.ok(desert.road);

  const fallback = getTrackConfig('unknown');
  assert.equal(fallback.id, 'ahmedabad');
});
