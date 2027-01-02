import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRoute } from '../src/city/route.js';
import { buildRoute } from '../scripts/build-route.mjs';

const city = JSON.parse(readFileSync(new URL('../src/city/route-data.json', import.meta.url)));
const near = (a, b, tol = 0.01) => assert.ok(Math.abs(a - b) <= tol, `${a} is not ${b} (±${tol})`);
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

// Position and heading never jump, on the centre line or at the road edges.
function assertContinuous(route) {
  for (const lateral of [-7, 0, 7]) {
    let last = route.toWorld(-20, lateral);
    for (let s = -19.5; s <= route.length + 20; s += 0.5) {
      const p = route.toWorld(s, lateral);
      assert.ok(Math.hypot(p.x - last.x, p.z - last.z) < 0.8, `position jump at s=${s} lateral=${lateral}`);
      assert.ok(Math.abs(wrap(p.heading - last.heading)) < 0.05, `heading jump at s=${s}`);
      last = p;
    }
  }
}

test('straight road: s runs forward, positive lateral is to the right', () => {
  const r = createRoute([[0, 0], [0, -100]]);
  near(r.length, 100);
  const p = r.toWorld(40, 3);
  near(p.x, 3); near(p.z, -40); near(p.heading, 0);
});

test('right-angle corner becomes a continuous arc of the asked radius', () => {
  const r = createRoute([[0, 0], [0, -200], [200, -200]], { radius: 30 });
  near(r.length, 400 - 60 + Math.PI * 15, 0.01);
  near(r.minRadius, 30);
  assert.equal(r.turns.length, 1);
  near(r.turns[0].angle, 90);
  near(r.curvature(r.turns[0].s0 + 5), 1 / 30, 1e-6);
  const end = r.toWorld(r.length);
  near(end.x, 200); near(end.z, -200); near(end.heading, -Math.PI / 2);
  assertContinuous(r);
});

test('a corner split into short segments is joined into one drivable turn', () => {
  const r = createRoute([[0, 0], [0, -200], [2, -207], [8, -212], [16, -214], [216, -214]], { radius: 30 });
  assert.ok(r.minRadius >= 29.9, `radius ${r.minRadius}`);
  assert.equal(r.turns.length, 1);
  assertContinuous(r);
});

test('an offset junction (S bend) stays continuous', () => {
  const r = createRoute([[0, 0], [0, -200], [14, -200], [14, -400]]);
  assertContinuous(r);
});

test('beyond both ends the road carries straight on', () => {
  const r = createRoute([[0, 0], [0, -100]]);
  near(r.toWorld(-10).z, 10); near(r.toWorld(110).z, -110);
});

test('a U turn is rejected', () => {
  assert.throws(() => createRoute([[0, 0], [0, -200], [1, 0]]), /doubles back/);
});

test('committed Ahmedabad route: length, real turns, drivable, attributed', () => {
  const r = createRoute(city.points);
  assert.match(city.attribution, /OpenStreetMap contributors/);
  assert.ok(r.length > 2300 && r.length < 3100, `length ${r.length}`);
  assert.ok(r.turns.length >= 4, `turns ${r.turns.length}`);
  assert.ok(r.minRadius >= 25, `radius ${r.minRadius}`);
  assert.deepEqual(city.streets.map((s) => s.name), ['Ashram Road', 'C.G. Road', 'Samartheshwar Mahadev Road', 'Netaji Road', 'Law Garden']);
  assertContinuous(r);
  // The smoothed road stays close to the mapped streets.
  for (const [x, z] of city.points) assert.ok(r.nearest(x, z).distance < 20, `road leaves the map at ${x},${z}`);
});

// Two named streets crossing at node 2; coordinates are about 100 m apart.
const way = (name, ids, extra = {}) => ({ type: 'way', tags: { highway: 'primary', name, ...extra }, nodes: ids,
  geometry: ids.map((id) => ({ lat: 23 + [0, 0, 0.001, 0.001][id - 1], lon: 72.5 + [0, 0.001, 0.001, 0.002][id - 1] })) });
const spec = { name: 't', start: { on: 'A', near: [23, 72.5] }, legs: [
  { street: 'A', to: { at: ['A', 'B'], near: [23, 72.501] }, label: 'A', gu: 'અ' },
  { street: 'B', to: { on: 'B', near: [23.001, 72.501] }, label: 'B', gu: 'બ' }] };

test('converter follows shared map nodes and ignores one-way tags', () => {
  const data = buildRoute({ elements: [way('A', [2, 1], { oneway: 'yes' }), way('B', [2, 3])] }, spec);
  assert.equal(data.points.length, 3);
  assert.deepEqual(data.points[0], [0, 0]);
  assert.deepEqual(data.streets.map((s) => [s.name, s.point]), [['A', 0], ['B', 1]]);
});

test('converter refuses to invent a connection or use an empty export', () => {
  assert.throws(() => buildRoute({ elements: [] }, spec), /No roads/);
  assert.throws(() => buildRoute({ elements: [way('A', [1, 2]), way('B', [3, 4])] }, spec), /No node|do not connect/);
});
