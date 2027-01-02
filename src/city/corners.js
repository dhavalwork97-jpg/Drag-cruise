// Corner speeds for a route's turns. Pure maths on distance along the route.
export function createCorners(turns, { lateral = 16, decel = 22 } = {}) {
  const speedFor = (turn) => Math.sqrt(lateral * turn.radius);
  const at = (d) => turns.find((t) => d >= t.s0 && d <= t.s1) || null;

  return {
    speedFor,
    at,
    // Fastest speed at d that still lets a car slow in time. dir -1 is traffic coming the other way.
    limitAt(d, { dir = 1, speed = null, brake = decel } = {}) {
      let limit = Infinity;
      for (const t of turns) {
        const vc = speed ?? speedFor(t);
        const gap = dir > 0 ? t.s0 - d : d - t.s1;
        if (d >= t.s0 && d <= t.s1) limit = Math.min(limit, vc);
        else if (gap > 0) limit = Math.min(limit, Math.sqrt(vc * vc + 2 * brake * gap));
      }
      return limit;
    },
    // Too fast inside a turn: metres pushed toward the outside (+ is right) and speed scrubbed off.
    push(dt, d, v) {
      const turn = at(d);
      if (!turn) return null;
      const vc = speedFor(turn), excess = v - vc;
      if (excess <= 0) return null;
      return { vc, drift: -Math.sign(turn.angle) * excess * 0.45 * dt, scrub: excess * 0.5 * dt };
    },
    // The turn coming up within `range` metres, or the one being driven.
    warning(d, v, range = 220) {
      const turn = turns.find((t) => d <= t.s1 && t.s0 - d <= range);
      if (!turn) return null;
      return {
        distance: Math.max(0, turn.s0 - d),
        dir: Math.sign(turn.angle),
        kmh: Math.round(speedFor(turn) * 3.6 / 5) * 5,
        brake: v > this.limitAt(d) + 1,
      };
    },
  };
}
