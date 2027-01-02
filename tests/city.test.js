import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRoute } from '../src/city/route.js';
import { createCorners } from '../src/city/corners.js';
import { createLayout, overlaps, roadGap, roadSamples, SHOPS } from '../src/city/layout.js';
import { createTrafficManager } from '../src/drag/traffic.js';
import { createRaceManager } from '../src/drag/race-manager.js';
import { GRID_OFFSETS } from '../src/drag/opponents.js';

const data = JSON.parse(readFileSync(new URL('../src/city/route-data.json', import.meta.url)));
const route = createRoute(data.points);
const streets = data.streets.map((st) => ({ ...st, s: route.nearest(...data.points[st.point]).s }));
const corners = createCorners(route.turns);
const layout = createLayout(route, streets, 7);
const samples = roadSamples(route);

test('no building reaches the road or footpath, inside corners included', () => {
  assert.ok(layout.buildings.length > 250, `only ${layout.buildings.length} buildings`);
  for (const b of layout.buildings) assert.ok(roadGap(samples, b) >= 13.8, `building at s=${b.s}`);
});

test('buildings do not overlap each other', () => {
  const list = layout.buildings;
  for (let i = 0; i < list.length; i++) {
    for (let j = i + 1; j < list.length; j++) assert.ok(!overlaps(list[i], list[j]), `${i} and ${j}`);
  }
});

test('every street has its own shop boards and every turn a sign and chevrons', () => {
  assert.deepEqual(Object.keys(SHOPS).sort(), streets.map((s) => s.name).sort());
  for (const name of Object.keys(SHOPS)) {
    assert.ok(layout.shops.some((s) => s.street === name) || name === 'Law Garden', name);
  }
  assert.equal(layout.turnSigns.length, route.turns.length);
  assert.ok(layout.chevrons.length >= route.turns.length * 5);
});

test('trees and boards stay off the carriageway', () => {
  for (const item of [...layout.trees, ...layout.hoardings]) {
    const gap = Math.min(...samples.map((p) => Math.hypot(p.x - item.x, p.z - item.z)));
    assert.ok(gap > 8.4, `${gap.toFixed(1)} m at s=${item.s}`);
  }
});

test('corner speed falls into a turn, and too much speed pushes outward', () => {
  const [turn] = route.turns, vc = corners.speedFor(turn);
  assert.ok(vc > 18 && vc < 30);
  assert.equal(corners.limitAt((turn.s0 + turn.s1) / 2), vc);
  assert.ok(corners.limitAt(turn.s0 - 50) > vc);
  assert.equal(corners.push(0.1, turn.s0 + 5, vc - 1), null);
  const wide = corners.push(0.1, turn.s0 + 5, 55);
  assert.equal(Math.sign(wide.drift), -Math.sign(turn.angle));
  const cue = corners.warning(turn.s0 - 30, 55);
  assert.equal(cue.dir, Math.sign(turn.angle));
  assert.ok(cue.brake);
});

const cityTraffic = () => {
  const traffic = createTrafficManager(null, null, GRID_OFFSETS, {
    twoWay: true, limit: (d, dir) => corners.limitAt(d, { dir, speed: 11, brake: 5 }),
  });
  traffic.init(route.length);
  return traffic;
};

test('City traffic keeps left, runs both ways, slows for turns and never stacks up', () => {
  const traffic = cityTraffic();
  for (const v of traffic.vehicles) assert.equal(v.dir, v.lane < 2 ? 1 : -1);
  let slowest = Infinity;
  for (let i = 0; i < 2400; i++) {
    traffic.update(0.05);
    for (const v of traffic.vehicles) if (corners.at(v.d)) slowest = Math.min(slowest, Math.abs(v.speed));
    for (let lane = 0; lane < 4; lane++) {
      const ds = traffic.vehicles.filter((v) => v.lane === lane).map((v) => v.d);
      for (let k = 1; k < ds.length; k++) assert.ok(ds[k] - ds[k - 1] > 20, `lane ${lane}`);
    }
  }
  assert.ok(slowest <= 11.01);
});

test('rivals can finish the City route through two-way traffic and its turns', () => {
  for (const difficulty of ['easy', 'normal', 'hard']) {
    for (let run = 0; run < 3; run++) {
      let seed = run + 1;
      const random = () => ((seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296);
      const traffic = cityTraffic(), race = createRaceManager({ random });
      race.reset(difficulty, 0, {
        length: route.length, keepLeft: true,
        speedLimit: (d) => Math.min(54, corners.limitAt(d)),
      });
      for (let i = 0; i < 60 * 150 && race.opponents.some((a) => a.status === 'racing'); i++) {
        traffic.update(1 / 60);
        race.advance(1 / 60, { x: -5.25 }, (d, x) => traffic.occupied(d, x), (d, x, v) => traffic.ahead(d, x, v),
          (d, x, v) => traffic.laneClear(d, x, v));
        for (const ai of race.opponents) {
          if (corners.at(ai.distance)) assert.ok(ai.p.speed <= corners.speedFor(corners.at(ai.distance)) + 3, 'too fast in a turn');
        }
      }
      const done = race.opponents.filter((a) => a.status === 'finished').length;
      assert.equal(done, 3, `${difficulty} run ${run}: ${race.opponents.map((a) => a.status + ' ' + Math.round(a.distance))}`);
    }
  }
});

test("the player's two lanes are never blocked side by side", () => {
  const traffic = cityTraffic();
  for (let i = 0; i < 60 * 240; i++) {
    traffic.update(1 / 60);
    if (i % 30) continue;
    const ahead = (lane) => traffic.vehicles.filter((v) => v.lane === lane && v.d < route.length);
    for (const a of ahead(0)) {
      for (const b of ahead(1)) assert.ok(Math.abs(a.d - b.d) > 60, `side by side at ${Math.round(a.d)} m`);
    }
  }
});

test('traffic does not hold the rivals far below their open-road pace', () => {
  const finish = (withTraffic) => {
    let seed = 1;
    const random = () => ((seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296);
    const traffic = cityTraffic(), race = createRaceManager({ random });
    if (!withTraffic) traffic.vehicles = [];
    race.reset('normal', 0, { length: route.length, keepLeft: true, speedLimit: (d) => corners.limitAt(d) * 0.94 });
    for (let i = 0; i < 60 * 150; i++) {
      traffic.update(1 / 60);
      race.advance(1 / 60, { x: -5.25 }, (d, x) => traffic.occupied(d, x), (d, x, v) => traffic.ahead(d, x, v),
        (d, x, v) => traffic.laneClear(d, x, v));
    }
    return race.opponents.map((a) => a.finishTime);
  };
  const open = finish(false), busy = finish(true);
  for (let i = 0; i < 3; i++) assert.ok(busy[i] < open[i] * 1.25, `rival ${i}: ${busy[i]} s in traffic, ${open[i]} s alone`);
});
