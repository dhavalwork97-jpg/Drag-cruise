/**
 * Garage tuning upgrades and emissive cosmetic kits.
 */

export const UPGRADES = {
  engine: { id: 'engine', name: 'Engine', maxLevel: 3, costs: [80, 160, 280] },
  gearbox: { id: 'gearbox', name: 'Gearbox', maxLevel: 3, costs: [75, 150, 260] },
  nos: { id: 'nos', name: 'NOS', maxLevel: 3, costs: [60, 130, 220] }
};

export const UNDERGLOW_KITS = {
  off: { id: 'off', name: 'Off', color: null, cost: 0 },
  cyan: { id: 'cyan', name: 'Cyan', color: 0x00f0ff, cost: 0 },
  magenta: { id: 'magenta', name: 'Magenta', color: 0xff2bd6, cost: 60 },
  lime: { id: 'lime', name: 'Lime', color: 0x39ff14, cost: 60 },
  amber: { id: 'amber', name: 'Amber', color: 0xffa600, cost: 80 }
};

export const FLAME_KITS = {
  cyan: { id: 'cyan', name: 'Cyan', color: 0x7ecbff, cost: 0 },
  amber: { id: 'amber', name: 'Amber', color: 0xff9b22, cost: 50 },
  violet: { id: 'violet', name: 'Violet', color: 0xb24dff, cost: 75 },
  emerald: { id: 'emerald', name: 'Emerald', color: 0x00ff99, cost: 75 }
};

export function getUpgradeCost(id, level) {
  const upgrade = UPGRADES[id];
  if (!upgrade) return null;
  const lvl = Math.max(0, Math.floor(Number(level) || 0));
  if (lvl >= upgrade.maxLevel) return null;
  return upgrade.costs[lvl] ?? null;
}

export function computePowertrainModifiers(upgrades = {}) {
  const engine = Math.max(0, Math.min(3, Math.floor(Number(upgrades.engine) || 0)));
  const gearbox = Math.max(0, Math.min(3, Math.floor(Number(upgrades.gearbox) || 0)));
  const nos = Math.max(0, Math.min(3, Math.floor(Number(upgrades.nos) || 0)));
  return {
    acceleration: 1 + engine * 0.06,
    topSpeed: 1 + gearbox * 0.05,
    nosEfficiency: 1 + nos * 0.2,
    clutchScale: Math.max(0.7, 1 - gearbox * 0.08)
  };
}
