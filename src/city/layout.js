// Where the City scenery goes. No three.js here, so the "nothing on the road" rule can be tested.

// Invented business names, grouped by the street they stand on.
export const SHOPS = {
  'Ashram Road': [['રંગોળી ખાદી ઘર', 'RANGOLI KHADI GHAR'], ['શબ્દસંગ પુસ્તક ભંડાર', 'SHABDASANG BOOKS'], ['મોરપિચ્છ સ્ટુડિયો', 'MORPICHH STUDIO']],
  'C.G. Road': [['ઝળહળ જ્વેલર્સ', 'ZALHAL JEWELLERS'], ['તાણાવાણા ફેશન', 'TANAVANA FASHION'], ['ટહુકો ગિફ્ટ હાઉસ', 'TAHUKO GIFTS']],
  'Samartheshwar Mahadev Road': [['કુમકુમ પૂજા ભંડાર', 'KUMKUM PUJA STORE'], ['ઓટલો નાસ્તા હાઉસ', 'OTLO SNACKS'], ['લીમડી ડેરી', 'LIMDI DAIRY']],
  'Netaji Road': [['ખમ્મા ખમણ હાઉસ', 'KHAMMA KHAMAN'], ['પતંગિયું આઈસ્ક્રીમ', 'PATANGIYU ICE CREAM'], ['ગલગોટા ફૂલ ઘર', 'GALGOTA FLOWERS']],
  'Law Garden': [['મોરલો ચણિયા ચોળી', 'MORLO CHANIYA CHOLI'], ['આભલા હેન્ડીક્રાફ્ટ', 'AABHLA HANDICRAFT'], ['સાંજ પાણીપુરી', 'SAANJ PANIPURI']],
};

const axes = (heading) => ({
  right: [Math.cos(heading), -Math.sin(heading)],
  forward: [-Math.sin(heading), -Math.cos(heading)],
});

// Footprint corners of a box `across` metres wide and `along` metres long.
export function corners({ x, z, heading, across, along }) {
  const { right: r, forward: f } = axes(heading);
  return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => [
    x + (r[0] * i * across + f[0] * j * along) / 2,
    z + (r[1] * i * across + f[1] * j * along) / 2,
  ]);
}

// Separating-axis test for two rotated rectangles.
export function overlaps(a, b) {
  const ca = corners(a), cb = corners(b);
  for (const box of [a, b]) {
    const { right, forward } = axes(box.heading);
    for (const [ax, az] of [right, forward]) {
      const pa = ca.map(([x, z]) => x * ax + z * az), pb = cb.map(([x, z]) => x * ax + z * az);
      if (Math.max(...pa) <= Math.min(...pb) || Math.max(...pb) <= Math.min(...pa)) return false;
    }
  }
  return true;
}

// Distance from the road centre line to the nearest point of a footprint (sampled along its edges).
export function roadGap(samples, box) {
  const c = corners(box);
  let best = Infinity;
  for (let i = 0; i < 4; i++) {
    const [x0, z0] = c[i], [x1, z1] = c[(i + 1) % 4];
    const n = Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 2);
    for (let k = 0; k < n; k++) {
      const x = x0 + ((x1 - x0) * k) / n, z = z0 + ((z1 - z0) * k) / n;
      for (const p of samples) best = Math.min(best, (p.x - x) ** 2 + (p.z - z) ** 2);
    }
  }
  return Math.sqrt(best);
}

export const roadSamples = (route) => {
  const out = [];
  for (let s = -40; s <= route.length + 120; s += 2) out.push(route.toWorld(s));
  return out;
};

export function createLayout(route, streets, half = 7) {
  let seed = 38009;
  const random = () => ((seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296);
  const range = (a, b) => a + (b - a) * random();
  const samples = roadSamples(route);
  const clear = half + 6.8; // buildings start beyond the footpath
  const streetAt = (s) => streets.findLast((st) => st.s <= s) || streets[0];
  const place = (s, lateral) => ({ ...route.toWorld(s, lateral), s, lateral });

  const buildings = [];
  const fits = (box) => roadGap(samples, box) >= clear &&
    !buildings.some((b) => Math.hypot(b.x - box.x, b.z - box.z) < 30 && overlaps(b, box));
  for (const row of [0, 1]) {
    for (const side of [-1, 1]) {
      for (let s = -34; s < route.length + 100;) {
        const along = range(9, 14), across = range(8, 12);
        const height = row ? range(16, 32) : range(8, 17);
        const setback = row ? range(24, 30) : range(7.4, 9);
        const box = { ...place(s, side * (half + setback + across / 2)), across, along, height, side, row, tint: Math.floor(random() * 7) };
        if (fits(box)) { buildings.push(box); s += along + range(0.6, 2.5); }
        else s += 3;
      }
    }
  }

  // A shop board on the road-facing wall of each front building.
  const used = {};
  const shops = buildings.filter((b) => b.row === 0).map((b) => {
    const street = streetAt(b.s).name, n = (used[street] = (used[street] || 0) + 1);
    const { right } = axes(b.heading), out = -b.side * (b.across / 2 + 0.12);
    return {
      x: b.x + right[0] * out, z: b.z + right[1] * out, heading: b.heading - b.side * Math.PI / 2,
      width: Math.min(7.5, b.along * 0.85), street, shop: n % SHOPS[street].length,
    };
  });

  // Boards on posts, angled toward the driver coming up the street.
  const hoardings = [];
  for (let s = 60, n = 0; s < route.length - 40; s += 85, n++) {
    const side = n % 2 ? 1 : -1;
    const p = place(s, side * (half + 4.8));
    const street = streetAt(s).name;
    if (roadGap(samples, { ...p, across: 5, along: 1 }) < half + 1.5) continue;
    hoardings.push({ ...p, heading: p.heading - side * 0.45, street, shop: n % SHOPS[street].length });
  }

  // Overhead street-name signs just after each change of street, and arrow signs before each turn.
  const nameSigns = streets.map((st) => {
    let s = st.s + 45;
    const turn = route.turns.find((t) => s > t.s0 - 10 && s < t.s1 + 10);
    if (turn) s = turn.s1 + 20;
    return { ...place(s, 0), street: st };
  }).filter((sign) => sign.s < route.length - 40);
  const turnSigns = route.turns.map((t, i) => ({
    ...place(t.s0 - 65, 0),
    dir: Math.sign(t.angle),
    to: streetAt((t.s0 + t.s1) / 2 + 30),
    index: i,
  }));

  const chevrons = [];
  for (const t of route.turns) {
    const outside = -Math.sign(t.angle);
    for (let s = t.s0; s <= t.s1 + 1; s += 6) {
      chevrons.push({ ...place(s, outside * (half + 1.3)), dir: Math.sign(t.angle) });
    }
  }

  const nearSign = (s) => hoardings.some((h) => Math.abs(h.s - s) < 7) || turnSigns.some((g) => Math.abs(g.s - s) < 9);
  const trees = [], lamps = [];
  for (const side of [-1, 1]) {
    for (let s = -20; s < route.length + 100; s += 24) {
      const p = place(s + (side > 0 ? 11 : 0), side * (half + 5));
      if (!nearSign(p.s) && roadGap(samples, { ...p, across: 3, along: 3 }) >= half + 2) trees.push(p);
    }
    for (let s = 10; s < route.length + 60; s += 40) lamps.push({ ...place(s, side * (half + 1.6)), side });
  }

  return { buildings, shops, hoardings, nameSigns, turnSigns, chevrons, trees, lamps };
}
