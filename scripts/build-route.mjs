// Turns an Overpass export into src/city/route-data.json.
// Usage: node scripts/build-route.mjs export.json
// The export query is in docs/superpowers/plans. No network access is needed here or in the game.
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { createRoute } from '../src/city/route.js';

const CG = 'Chimanlal Girdharlal Road', SM = 'Samartheshwar Mahadev Road', NETAJI = 'Netaji Subhash Chandra Road';
// '' = a way with no name in OpenStreetMap. Each leg must connect through shared map nodes.
// label/gu are what the game shows for that leg.
export const AHMEDABAD = {
  name: 'Income Tax Circle to Law Garden',
  start: { on: '', near: [23.0418, 72.5695] },
  legs: [
    { street: '', to: { at: ['', CG], near: [23.04025, 72.5692] }, label: 'Ashram Road', gu: 'આશ્રમ રોડ' },
    { street: [CG, 'Income Tax Underpass'], to: { at: [CG, 'Sardar Patel Stadium Road'], near: [23.0395, 72.5640] }, label: 'C.G. Road', gu: 'સી.જી. રોડ' },
    { street: CG, to: { at: [CG, SM], near: [23.0293, 72.5583] }, label: 'C.G. Road', gu: 'સી.જી. રોડ' },
    { street: SM, to: { at: [NETAJI, 'Law Garden Tap Circle'], near: [23.0279, 72.5606] }, label: SM, gu: 'સમર્થેશ્વર મહાદેવ રોડ' },
    { street: NETAJI, to: { at: [NETAJI, ''], near: [23.024, 72.559683] }, label: 'Netaji Road', gu: 'નેતાજી રોડ' },
    { street: '', to: { on: '', near: [23.02378, 72.5611] }, label: 'Law Garden', gu: 'લૉ ગાર્ડન' }
  ]
};

const metres = (a, b) => Math.hypot((a.lon - b.lon) * 111320 * Math.cos(a.lat * Math.PI / 180), (a.lat - b.lat) * 110574);

function graph(osm) {
  const nodes = new Map(), ways = (osm.elements || []).filter((e) => e.type === 'way' && e.tags?.highway && e.nodes && e.geometry);
  if (!ways.length) throw new Error('No roads with node ids and geometry in this export (run the query with [out:json] and "out geom;")');
  const node = (id, p) => {
    let n = nodes.get(id);
    if (!n) nodes.set(id, n = { id, lat: p.lat, lon: p.lon, names: new Set(), edges: [] });
    return n;
  };
  for (const w of ways) {
    // Underpasses are the only direct road in places, so they stay (the game draws them flat).
    const name = w.tags.name || '', flyover = Boolean(w.tags.bridge);
    for (let i = 0; i < w.nodes.length; i++) {
      const b = node(w.nodes[i], w.geometry[i]);
      b.names.add(name);
      if (!i) continue;
      const a = nodes.get(w.nodes[i - 1]), d = metres(a, b);
      // One-way tags are ignored on purpose: this is a closed race road.
      a.edges.push({ to: b, d, name, flyover }); b.edges.push({ to: a, d, name, flyover });
    }
  }
  return nodes;
}

function pick(nodes, { on, at, near }) {
  const want = at || [on], p = { lat: near[0], lon: near[1] };
  let best = null, dist = 120;
  for (const n of nodes.values()) {
    if (!want.every((w) => n.names.has(w))) continue;
    const d = metres(n, p);
    if (d < dist) { best = n; dist = d; }
  }
  if (!best) throw new Error(`No node on ${want.map((w) => w || '(unnamed)').join(' + ')} within 120 m of ${near}`);
  return best;
}

// Dijkstra that strongly prefers the named street of the leg.
function path(from, to, street) {
  const cost = new Map([[from, 0]]), prev = new Map(), queue = [[0, from]], done = new Set();
  while (queue.length) {
    let m = 0;
    for (let i = 1; i < queue.length; i++) if (queue[i][0] < queue[m][0]) m = i;
    const [c, n] = queue.splice(m, 1)[0];
    if (done.has(n)) continue;
    done.add(n);
    if (n === to) break;
    for (const e of n.edges) {
      if (e.flyover) continue;
      const next = c + e.d * ([street].flat().includes(e.name) ? 1 : 4);
      if (next < (cost.get(e.to) ?? Infinity)) { cost.set(e.to, next); prev.set(e.to, n); queue.push([next, e.to]); }
    }
  }
  if (!done.has(to)) throw new Error(`Streets do not connect: ${[street].flat()[0] || '(unnamed)'} from node ${from.id} to ${to.id}`);
  const out = [to];
  while (out[0] !== from) out.unshift(prev.get(out[0]));
  return out;
}

export function buildRoute(osm, spec) {
  const nodes = graph(osm), chain = [pick(nodes, spec.start)], streets = [];
  for (const leg of spec.legs) {
    const part = path(chain.at(-1), pick(nodes, leg.to), leg.street);
    if (streets.at(-1)?.name !== leg.label) streets.push({ name: leg.label, gu: leg.gu, point: chain.length - 1 });
    chain.push(...part.slice(1));
  }
  const o = chain[0], kx = 111320 * Math.cos(o.lat * Math.PI / 180), dp = (v) => Math.round(v * 10) / 10 || 0;
  return {
    attribution: '© OpenStreetMap contributors', licence: 'ODbL', name: spec.name,
    mapDate: osm.osm3s?.timestamp_osm_base?.slice(0, 10) || null,
    points: chain.map((n) => [dp((n.lon - o.lon) * kx), dp((o.lat - n.lat) * 110574)]), // x east, z south
    streets
  };
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const data = buildRoute(JSON.parse(readFileSync(process.argv[2], 'utf8')), AHMEDABAD);
  const route = createRoute(data.points);
  writeFileSync(new URL('../src/city/route-data.json', import.meta.url), JSON.stringify(data) + '\n');
  console.log(`${data.name}: ${data.points.length} points, ${(route.length / 1000).toFixed(2)} km, min radius ${route.minRadius.toFixed(1)} m`);
  for (const t of route.turns) console.log(`  ${t.angle > 0 ? 'right' : 'left '} ${Math.abs(t.angle).toFixed(0)}° at ${t.s0.toFixed(0)} m, radius ${t.radius.toFixed(0)} m`);
}
