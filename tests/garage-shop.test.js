import test from 'node:test';
import assert from 'node:assert/strict';
import {
  UPGRADES,
  UNDERGLOW_KITS,
  FLAME_KITS,
  getUpgradeCost,
  computePowertrainModifiers
} from '../src/drag/garage-shop.js';
import { createProgress } from '../src/drag/progress.js';
import { createPowertrain } from '../src/drag/powertrain.js';

function makeStorage(initial = {}) {
  const map = new Map(Object.entries(initial));
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v))
  };
}

test('legacy dragCruiseProgressV1 migrates cleanly without losing credits', () => {
  const storage = makeStorage({
    dragCruiseProgressV1: JSON.stringify({ credits: 120, races: 3 })
  });
  const progress = createProgress(storage);
  assert.equal(progress.credits, 120);
  assert.equal(progress.races, 3);
  assert.deepEqual(progress.upgrades, { engine: 0, gearbox: 0, nos: 0 });
  assert.deepEqual(progress.ownedUnderglow, ['off', 'cyan']);
  assert.deepEqual(progress.ownedFlames, ['cyan']);
  assert.equal(progress.equippedUnderglow, 'cyan');
  assert.equal(progress.equippedFlame, 'cyan');
  assert.equal(progress.winStreak, 0);
  assert.equal(progress.bestStreak, 0);
  assert.deepEqual(progress.bestTimes, {});
});

test('corrupted storage JSON falls back cleanly', () => {
  const storage = makeStorage({ dragCruiseProgressV1: '{not-json' });
  const progress = createProgress(storage);
  assert.equal(progress.credits, 0);
  assert.equal(progress.races, 0);
  assert.deepEqual(progress.upgrades, { engine: 0, gearbox: 0, nos: 0 });
  assert.equal(progress.equippedUnderglow, 'cyan');
});

test('buyUpgrade enforces costs, balance, and max level 3', () => {
  const storage = makeStorage({
    dragCruiseProgressV1: JSON.stringify({ credits: 600, races: 5 })
  });
  const progress = createProgress(storage);
  assert.equal(getUpgradeCost('engine', 0), 80);
  assert.equal(getUpgradeCost('engine', 1), 160);
  assert.equal(getUpgradeCost('engine', 2), 280);
  assert.equal(getUpgradeCost('engine', 3), null);

  assert.equal(progress.buyUpgrade('engine'), true);
  assert.equal(progress.credits, 520);
  assert.equal(progress.buyUpgrade('engine'), true);
  assert.equal(progress.credits, 360);
  assert.equal(progress.buyUpgrade('engine'), true);
  assert.equal(progress.credits, 80);
  assert.equal(progress.upgrades.engine, 3);
  assert.equal(progress.buyUpgrade('engine'), false);
  assert.equal(progress.credits, 80);

  // Insufficient funds for gearbox (cost 75 -> succeeds, leaves 5; next costs 150 -> fails)
  assert.equal(progress.buyUpgrade('gearbox'), true);
  assert.equal(progress.credits, 5);
  assert.equal(progress.buyUpgrade('gearbox'), false);
  assert.equal(progress.credits, 5);
});

test('buyCosmetic and equipCosmetic validate ownership and prevent duplicates', () => {
  const storage = makeStorage({
    dragCruiseProgressV1: JSON.stringify({ credits: 150, races: 2 })
  });
  const progress = createProgress(storage);
  assert.ok(UPGRADES.engine && UNDERGLOW_KITS.magenta && FLAME_KITS.violet);

  assert.equal(progress.equipCosmetic('flame', 'violet'), false);
  assert.equal(progress.buyCosmetic('underglow', 'magenta'), true);
  assert.equal(progress.credits, 90);
  assert.equal(progress.buyCosmetic('underglow', 'magenta'), false);
  assert.equal(progress.credits, 90);
  assert.equal(progress.equipCosmetic('underglow', 'magenta'), true);
  assert.equal(progress.equippedUnderglow, 'magenta');

  assert.equal(progress.buyCosmetic('flame', 'violet'), true);
  assert.equal(progress.credits, 15);
  assert.equal(progress.equippedFlame, 'violet');
  assert.equal(progress.buyCosmetic('flame', 'amber'), false);
  assert.equal(progress.credits, 15);
});

test('computePowertrainModifiers calculates tuned stats accurately', () => {
  const mods = computePowertrainModifiers({ engine: 3, gearbox: 2, nos: 1 });
  assert.ok(Math.abs(mods.acceleration - 1.18) < 1e-6);
  assert.ok(Math.abs(mods.topSpeed - 1.10) < 1e-6);
  assert.ok(Math.abs(mods.nosEfficiency - 1.2) < 1e-6);
  assert.ok(Math.abs(mods.clutchScale - 0.84) < 1e-6);
});

test('reward tracks win streaks, bestStreak, bonusCredits, and bestTimes', () => {
  const storage = makeStorage();
  const progress = createProgress(storage);

  const r1 = progress.reward({ completed: true, won: true, launch: 'PERFECT', clean: true, bonusCredits: 30 });
  assert.equal(r1, 150);
  assert.equal(progress.winStreak, 1);
  assert.equal(progress.bestStreak, 1);

  progress.reward({ completed: true, won: true, launch: 'GOOD', clean: true, bonusCredits: 0 });
  assert.equal(progress.winStreak, 2);
  assert.equal(progress.bestStreak, 2);

  progress.reward({ completed: true, won: false, launch: 'GOOD', clean: true, bonusCredits: 10 });
  assert.equal(progress.winStreak, 0);
  assert.equal(progress.bestStreak, 2);

  assert.equal(progress.recordBestTime('midnight', 28.5), true);
  assert.equal(progress.recordBestTime('midnight', 30.0), false);
  assert.equal(progress.recordBestTime('midnight', 27.1), true);
  assert.equal(progress.bestTimes.midnight, 27.1);
});

test('powertrain nosEfficiency reduces NOS burn rate', () => {
  const stock = createPowertrain();
  const tuned = createPowertrain({ nosEfficiency: 1.2 });
  stock.update(0.5, true, false, true, false);
  tuned.update(0.5, true, false, true, false);
  assert.ok(tuned.nosRemaining > stock.nosRemaining);
});
