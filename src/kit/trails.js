import * as THREE from 'three';
// Fading light ribbons behind both tail lamps while NOS is on.
export function createTrails(scene, n = 14) {
  const sides = [-0.7, 0.7].map((dx) => {
    const pos = new Float32Array(n * 6), col = new Float32Array(n * 6), idx = [];
    for (let i = 0; i < n - 1; i++) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    geo.setIndex(idx);
    const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
    mesh.frustumCulled = false; mesh.visible = false; scene.add(mesh);
    return { dx, pos, col, geo, mesh, pts: [] };
  });
  let power = 0;
  return { update(p, on, dt, heading = 0) {
    const rx = Math.cos(heading), rz = -Math.sin(heading); // the car's right; behind is (-rz, rx)
    power += ((on ? 1 : 0) - power) * Math.min(1, dt * 6);
    for (const s of sides) {
      s.mesh.visible = power > 0.02;
      const tail = [p.x - rz * 2.2 + rx * s.dx, p.z + rx * 2.2 + rz * s.dx];
      if (s.pts[0] && Math.hypot(s.pts[0][0] - tail[0], s.pts[0][1] - tail[1]) > 8) s.pts.length = 0; // restart or teleport
      s.pts.unshift(tail);
      if (s.pts.length > n) s.pts.pop();
      for (let i = 0; i < n; i++) {
        const [x, z] = s.pts[Math.min(i, s.pts.length - 1)], f = (1 - i / (n - 1)) ** 2 * power;
        s.pos.set([x - 0.09 * rx, 0.66, z - 0.09 * rz, x + 0.09 * rx, 0.66, z + 0.09 * rz], i * 6);
        s.col.set([2.4 * f, 0.8 * f, 0.15 * f, 2.4 * f, 0.8 * f, 0.15 * f], i * 6);
      }
      s.geo.attributes.position.needsUpdate = s.geo.attributes.color.needsUpdate = true;
    }
  } };
}
