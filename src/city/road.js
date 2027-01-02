import * as THREE from 'three';

// A flat strip following the route between two lateral offsets, over one or more [from, to] stretches.
export function ribbonAlong(route, a, b, y, material, runs = [[-40, route.length + 120]]) {
  const v = [], idx = [];
  for (const [from, to] of runs) {
    const n = Math.max(1, Math.ceil((to - from) / 2)), base = v.length / 3;
    for (let i = 0; i <= n; i++) {
      const s = from + ((to - from) * i) / n, p = route.toWorld(s, a), q = route.toWorld(s, b);
      v.push(p.x, y, p.z, q.x, y, q.z);
    }
    for (let i = 0; i < n; i++) { const k = base + i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, material);
  mesh.receiveShadow = true;
  return mesh;
}

// The City road, generated from the route. Every vertex goes through route.toWorld.
export function createCityRoad(route, half) {
  const group = new THREE.Group();
  const FROM = -40, TO = route.length + 120;
  const mat = (color, o) => new THREE.MeshStandardMaterial({ color, roughness: 0.9, ...o });
  const add = (mesh) => { mesh.receiveShadow = true; group.add(mesh); return mesh; };

  const strip = (a, b, y, material, runs) => add(ribbonAlong(route, a, b, y, material, runs));

  // Boxes placed along the route and turned to follow it.
  function boxes(entries, [w, h, l], material, shadow = false) {
    const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(w, h, l), material, entries.length);
    const o = new THREE.Object3D(), colour = new THREE.Color();
    entries.forEach(({ s, lateral, y, to, tint }, i) => {
      const p = route.toWorld(s, lateral);
      let stretch = 1;
      if (to === undefined) {
        o.position.set(p.x, y, p.z);
        o.rotation.y = p.heading;
      } else {
        // Span from s to `to` along this offset: longer on the outside of a bend, shorter inside.
        const q = route.toWorld(to, lateral), dx = q.x - p.x, dz = q.z - p.z;
        o.position.set((p.x + q.x) / 2, y, (p.z + q.z) / 2);
        o.rotation.y = Math.atan2(-dx, -dz);
        stretch = (Math.hypot(dx, dz) + 0.1) / l;
      }
      o.scale.set(1, 1, stretch);
      o.updateMatrix();
      mesh.setMatrixAt(i, o.matrix);
      if (tint !== undefined) mesh.setColorAt(i, colour.setHex(tint));
    });
    mesh.castShadow = shadow;
    return add(mesh);
  }

  // Ground under everything.
  const pts = [];
  for (let s = 0; s <= route.length; s += 20) pts.push(route.toWorld(s));
  const xs = pts.map((p) => p.x), zs = pts.map((p) => p.z);
  const minX = Math.min(...xs) - 700, maxX = Math.max(...xs) + 700, minZ = Math.min(...zs) - 700, maxZ = Math.max(...zs) + 700;
  const ground = add(new THREE.Mesh(new THREE.PlaneGeometry(maxX - minX, maxZ - minZ), mat(0x8b7d66, { roughness: 1 })));
  ground.rotation.x = -Math.PI / 2;
  ground.position.set((minX + maxX) / 2, -0.08, (minZ + maxZ) / 2);

  strip(-half, half, 0, mat(0x5c5c5e));

  const white = mat(0xd9d6cc), yellow = mat(0xd8a62c);
  for (const side of [-1, 1]) {
    strip(side * 6.6 - 0.08, side * 6.6 + 0.08, 0.012, white);
    strip(side * 0.16 - 0.06, side * 0.16 + 0.06, 0.012, yellow); // two-way: double centre line
    strip(side > 0 ? half : -half - 0.3, side > 0 ? half + 0.3 : -half, 0.07, mat(0xa9a6a0)); // kerb
  }
  const dashes = [];
  for (let s = FROM; s < TO - 5; s += 10) dashes.push([s, s + 4.5]);
  for (const lateral of [-3.5, 3.5]) strip(lateral - 0.06, lateral + 0.06, 0.012, white, dashes);

  const rails = [];
  for (let s = FROM; s <= TO; s += 4) for (const side of [-1, 1]) rails.push({ s, lateral: side * (half + 0.4) });
  boxes(rails.map((e) => ({ ...e, y: 0.72, to: e.s + 4 })), [0.13, 0.23, 4], mat(0x8a9099, { metalness: 0.6, roughness: 0.4 }));
  boxes(rails.map((e) => ({ ...e, y: 0.42 })), [0.13, 0.85, 0.13], mat(0x505761));

  // Start line and finish gate.
  const checks = [], gate = [];
  for (const s of [3, route.length]) {
    for (let i = 0; i < 14; i++) {
      const lateral = -6.5 + i;
      for (let j = 0; j < 2; j++) checks.push({ s: s + j, lateral, y: 0.014, tint: (i + j) % 2 ? 0x111111 : 0xd8d4ca });
      if (s === route.length) {
        for (let j = 0; j < 2; j++) gate.push({ s, lateral, y: 6.3 + j * 0.55, tint: (i + j) % 2 ? 0x111111 : 0xd8d4ca });
      }
    }
  }
  boxes(checks, [1, 0.012, 1], mat(0xffffff));
  boxes(gate, [1, 0.55, 0.12], mat(0xffffff), true);
  const red = mat(0x8a2015, { metalness: 0.3, roughness: 0.5 });
  boxes([-1, 1].map((side) => ({ s: route.length, lateral: side * half, y: 3.6 })), [0.36, 7.2, 0.36], red, true);

  return group;
}
