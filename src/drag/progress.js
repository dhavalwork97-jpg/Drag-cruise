import {
  UPGRADES,
  UNDERGLOW_KITS,
  FLAME_KITS,
  getUpgradeCost,
  computePowertrainModifiers
} from './garage-shop.js';

const KEY = 'dragCruiseProgressV1';
const TITLES = [
  { credits: 0, name: 'Street Driver' },
  { credits: 100, name: 'Circuit Contender' },
  { credits: 250, name: 'Drag Champion' }
];

const DEFAULT_UNDERGLOW = ['off', 'cyan'];
const DEFAULT_FLAMES = ['cyan'];

function normalizeOwned(list, catalog, fallback) {
  const out = new Set(fallback);
  if (Array.isArray(list)) {
    for (const id of list) {
      if (Object.hasOwn(catalog, id)) out.add(id);
    }
  }
  return [...out];
}

function normalizeLevel(val, max = 3) {
  const n = Math.floor(Number(val) || 0);
  return Math.max(0, Math.min(max, n));
}

export function createProgress(storage) {
  let saved = {
    credits: 0,
    races: 0,
    upgrades: { engine: 0, gearbox: 0, nos: 0 },
    ownedUnderglow: [...DEFAULT_UNDERGLOW],
    ownedFlames: [...DEFAULT_FLAMES],
    equippedUnderglow: 'cyan',
    equippedFlame: 'cyan',
    winStreak: 0,
    bestStreak: 0,
    bestTimes: {}
  };

  try {
    const data = JSON.parse(storage.getItem(KEY) || '{}') || {};
    const up = data.upgrades && typeof data.upgrades === 'object' ? data.upgrades : {};
    const ownedUnderglow = normalizeOwned(data.ownedUnderglow, UNDERGLOW_KITS, DEFAULT_UNDERGLOW);
    const ownedFlames = normalizeOwned(data.ownedFlames, FLAME_KITS, DEFAULT_FLAMES);
    const equippedUnderglow = ownedUnderglow.includes(data.equippedUnderglow) ? data.equippedUnderglow : 'cyan';
    const equippedFlame = ownedFlames.includes(data.equippedFlame) ? data.equippedFlame : 'cyan';
    const bestTimes = {};
    if (data.bestTimes && typeof data.bestTimes === 'object') {
      for (const [k, v] of Object.entries(data.bestTimes)) {
        const num = Number(v);
        if (Number.isFinite(num) && num > 0) bestTimes[k] = num;
      }
    }
    saved = {
      credits: Math.max(0, Number(data.credits) || 0),
      races: Math.max(0, Number(data.races) || 0),
      upgrades: {
        engine: normalizeLevel(up.engine, UPGRADES.engine.maxLevel),
        gearbox: normalizeLevel(up.gearbox, UPGRADES.gearbox.maxLevel),
        nos: normalizeLevel(up.nos, UPGRADES.nos.maxLevel)
      },
      ownedUnderglow,
      ownedFlames,
      equippedUnderglow,
      equippedFlame,
      winStreak: Math.max(0, Math.floor(Number(data.winStreak) || 0)),
      bestStreak: Math.max(0, Math.floor(Number(data.bestStreak) || 0)),
      bestTimes
    };
  } catch {}

  function persist() {
    try {
      storage.setItem(KEY, JSON.stringify(saved));
    } catch {}
  }

  function cosmeticMeta(kind) {
    if (kind === 'underglow') {
      return { catalog: UNDERGLOW_KITS, ownedKey: 'ownedUnderglow', equipKey: 'equippedUnderglow' };
    }
    if (kind === 'flame') {
      return { catalog: FLAME_KITS, ownedKey: 'ownedFlames', equipKey: 'equippedFlame' };
    }
    return null;
  }

  return {
    get credits() { return saved.credits; },
    get races() { return saved.races; },
    get upgrades() { return { ...saved.upgrades }; },
    get ownedUnderglow() { return [...saved.ownedUnderglow]; },
    get ownedFlames() { return [...saved.ownedFlames]; },
    get equippedUnderglow() { return saved.equippedUnderglow; },
    get equippedFlame() { return saved.equippedFlame; },
    get winStreak() { return saved.winStreak; },
    get bestStreak() { return saved.bestStreak; },
    get bestTimes() { return { ...saved.bestTimes }; },
    get unlocks() { return TITLES.filter(t => saved.credits >= t.credits).map(t => t.name); },
    get next() { return TITLES.find(t => saved.credits < t.credits) || null; },

    buyUpgrade(id) {
      if (!Object.hasOwn(UPGRADES, id)) return false;
      const cost = getUpgradeCost(id, saved.upgrades[id]);
      if (cost === null || saved.credits < cost) return false;
      saved.credits -= cost;
      saved.upgrades[id] += 1;
      persist();
      return true;
    },

    buyCosmetic(kind, id) {
      const meta = cosmeticMeta(kind);
      if (!meta || !Object.hasOwn(meta.catalog, id)) return false;
      if (saved[meta.ownedKey].includes(id)) return false;
      const cost = meta.catalog[id].cost;
      if (saved.credits < cost) return false;
      saved.credits -= cost;
      saved[meta.ownedKey].push(id);
      saved[meta.equipKey] = id;
      persist();
      return true;
    },

    equipCosmetic(kind, id) {
      const meta = cosmeticMeta(kind);
      if (!meta || !saved[meta.ownedKey].includes(id)) return false;
      saved[meta.equipKey] = id;
      persist();
      return true;
    },

    recordBestTime(trackId, time) {
      const t = Number(time);
      if (!trackId || !Number.isFinite(t) || t <= 0) return false;
      const prev = saved.bestTimes[trackId];
      if (prev === undefined || t < prev) {
        saved.bestTimes[trackId] = t;
        persist();
        return true;
      }
      return false;
    },

    getPowertrainModifiers() {
      return computePowertrainModifiers(saved.upgrades);
    },

    reward({ completed, won, launch, clean, bonusCredits = 0 }) {
      const bonus = Math.max(0, Math.floor(Number(bonusCredits) || 0));
      const amount = completed
        ? 50 + (won ? 35 : 0) + (launch === 'PERFECT' ? 20 : 0) + (clean ? 15 : 0) + bonus
        : 0;
      saved.credits += amount;
      saved.races++;
      if (completed && won) {
        saved.winStreak++;
        saved.bestStreak = Math.max(saved.bestStreak, saved.winStreak);
      } else {
        saved.winStreak = 0;
      }
      persist();
      return amount;
    }
  };
}
