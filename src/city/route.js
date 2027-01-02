// Route geometry. s = metres along the road, lateral = metres right of the centre line.
// World axes: x east, z south. heading = rotation.y of something that drives along the route.
const sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
const len = (a) => Math.hypot(a[0], a[1]);
const unit = (a) => { const l = len(a); return [a[0] / l, a[1] / l]; };
const right = (d) => [-d[1], d[0]];
const turnAngle = (a, b, c) => { // signed, + = right turn
  const u = unit(sub(b, a)), v = unit(sub(c, b)), r = right(u);
  return Math.atan2(v[0] * r[0] + v[1] * r[1], v[0] * u[0] + v[1] * u[1]);
};

// Douglas-Peucker: drop map jitter, keep the shape.
function simplify(p, tol) {
  if (p.length < 3) return p;
  const a = p[0], b = p.at(-1), d = sub(b, a), l = len(d) || 1;
  let worst = 0, at = 0;
  for (let i = 1; i < p.length - 1; i++) {
    const q = sub(p[i], a), t = Math.max(0, Math.min(1, (q[0] * d[0] + q[1] * d[1]) / (l * l)));
    const e = len([q[0] - d[0] * t, q[1] - d[1] * t]);
    if (e > worst) { worst = e; at = i; }
  }
  return worst > tol ? [...simplify(p.slice(0, at + 1), tol).slice(0, -1), ...simplify(p.slice(at), tol)] : [a, b];
}

function intersect(a, b, c, d) { // lines a-b and c-d
  const u = sub(b, a), v = sub(d, c), den = u[0] * v[1] - u[1] * v[0];
  if (Math.abs(den) < 1e-6) return null;
  const w = sub(c, a), t = (w[0] * v[1] - w[1] * v[0]) / den;
  return [a[0] + u[0] * t, a[1] + u[1] * t];
}

// A junction drawn as several short segments leaves no room for a drivable arc.
// Join such vertices into one corner until every arc fits.
function mergeCorners(p, radius) {
  for (;;) {
    const T = p.map((q, i) => (i && i < p.length - 1 ? radius * Math.tan(Math.abs(turnAngle(p[i - 1], q, p[i + 1])) / 2) : 0));
    let worst = 0.01, at = -1;
    for (let i = 1; i < p.length - 2; i++) {
      const over = T[i] + T[i + 1] - len(sub(p[i + 1], p[i]));
      if (over > worst) { worst = over; at = i; }
    }
    if (at < 0) return p;
    const a = turnAngle(p[at - 1], p[at], p[at + 1]), b = turnAngle(p[at], p[at + 1], p[at + 2]);
    let joined = [(p[at][0] + p[at + 1][0]) / 2, (p[at][1] + p[at + 1][1]) / 2];
    if (a * b > 0 && Math.abs(a + b) < 2.6) {
      const x = intersect(p[at - 1], p[at], p[at + 1], p[at + 2]);
      if (x && len(sub(x, joined)) < 3 * len(sub(p[at + 1], p[at])) + radius) joined = x;
    }
    p = [...p.slice(0, at), joined, ...p.slice(at + 2)];
  }
}

export function createRoute(points, { radius = 30, tolerance = 5, gentle = 150 } = {}) {
  let p = points.filter((q, i) => !i || len(sub(q, points[i - 1])) > 0.5);
  if (p.length < 2) throw new Error('A route needs at least two points');
  p = mergeCorners(simplify(p, tolerance), radius);
  const angle = p.map((q, i) => (i && i < p.length - 1 ? turnAngle(p[i - 1], q, p[i + 1]) : 0));
  if (angle.some((a) => Math.abs(a) > 2.6)) throw new Error('Route doubles back on itself');
  const tan = angle.map((a) => Math.tan(Math.abs(a) / 2));
  const T = tan.map((t) => radius * t);
  // Gentle bends get a wider arc when there is room, so they do not need braking.
  for (let i = 1; i < p.length - 1; i++) {
    const room = Math.min(len(sub(p[i], p[i - 1])) - T[i - 1], len(sub(p[i + 1], p[i])) - T[i + 1]);
    if (Math.abs(angle[i]) < 0.6) T[i] = Math.max(T[i], Math.min(gentle * tan[i], room));
    else T[i] = Math.min(T[i], Math.max(0, room));
  }

  const pieces = [];
  let s = 0, from = p[0], minRadius = Infinity;
  for (let i = 1; i < p.length; i++) {
    const dir = unit(sub(p[i], p[i - 1])), corner = i < p.length - 1 && Math.abs(angle[i]) > 1e-3;
    const end = corner ? [p[i][0] - dir[0] * T[i], p[i][1] - dir[1] * T[i]] : p[i];
    const run = Math.max(0, (end[0] - from[0]) * dir[0] + (end[1] - from[1]) * dir[1]);
    pieces.push({ s, len: run, x: from[0], z: from[1], dir, r: 0, side: 0 });
    s += run; from = end;
    if (!corner) continue;
    const r = T[i] / tan[i], side = Math.sign(angle[i]), arc = r * Math.abs(angle[i]);
    minRadius = Math.min(minRadius, r);
    pieces.push({ s, len: arc, x: end[0], z: end[1], dir, r, side });
    s += arc;
    const out = unit(sub(p[i + 1], p[i]));
    from = [p[i][0] + out[0] * T[i], p[i][1] + out[1] * T[i]];
  }
  const length = s;

  const find = (at) => {
    let lo = 0, hi = pieces.length - 1;
    while (lo < hi) { const m = (lo + hi + 1) >> 1; if (pieces[m].s <= at) lo = m; else hi = m - 1; }
    return pieces[lo];
  };
  // Beyond either end the road carries straight on (the camera and the run-off use this).
  function toWorld(at, lateral = 0) {
    const q = at < 0 ? pieces[0] : at > length ? pieces.at(-1) : find(at);
    let t = at - q.s, x = q.x, z = q.z, [dx, dz] = q.dir;
    if (q.r) {
      const f = t / q.r, sin = Math.sin(f), cos = Math.cos(f), [nx, nz] = right(q.dir).map((v) => v * q.side);
      x += q.r * (dx * sin + nx * (1 - cos)); z += q.r * (dz * sin + nz * (1 - cos));
      [dx, dz] = [dx * cos + nx * sin, dz * cos + nz * sin];
    } else { x += dx * t; z += dz * t; }
    return { x: x - dz * lateral, z: z + dx * lateral, heading: Math.atan2(-dx, -dz) };
  }

  // Signed curvature (1/m, + = right).
  const curvature = (at) => { if (at < 0 || at > length) return 0; const q = find(at); return q.r ? q.side / q.r : 0; };

  // Turns a driver would call a turn: 45 degrees or more, arcs close together counted once.
  const turns = [];
  for (const q of pieces) {
    if (!q.r) continue;
    const a = (q.side * q.len) / q.r, last = turns.at(-1);
    if (last && Math.sign(last.angle) === q.side && q.s - last.s1 < 25) {
      last.s1 = q.s + q.len; last.angle += a; last.radius = Math.min(last.radius, q.r);
    } else turns.push({ s0: q.s, s1: q.s + q.len, angle: a, radius: q.r });
  }

  function nearest(x, z, step = 1) {
    let best = { s: 0, distance: Infinity };
    for (let at = 0; at <= length; at += step) {
      const q = toWorld(at), d = Math.hypot(q.x - x, q.z - z);
      if (d < best.distance) best = { s: at, distance: d };
    }
    return best;
  }

  return {
    length, minRadius, toWorld, curvature, nearest,
    turns: turns.filter((t) => Math.abs(t.angle) >= Math.PI / 4).map((t) => ({ ...t, angle: t.angle * 180 / Math.PI }))
  };
}
