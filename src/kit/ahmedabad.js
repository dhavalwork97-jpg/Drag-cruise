import * as THREE from 'three';

/**
 * Ahmedabad-inspired SG Highway / Sabarmati Riverfront scenery kit.
 * Uses instanced static geometry and procedural Gujarati highway signboards.
 */
export function createAhmedabadScenery(scene, curve, length, halfWidth = 7) {
  let seed = 38001; // Ahmedabad PIN prefix nod
  const random = () => ((seed = Math.imul(1664525, seed) + 1013904223 >>> 0) / 4294967296);
  const range = (a, b) => a + (b - a) * random();

  const group = new THREE.Group();
  group.visible = false;
  scene.add(group);

  const dummy = new THREE.Object3D();
  const freeze = (obj) => { obj.matrixAutoUpdate = false; obj.updateMatrix(); return obj; };

  const makeTex = (w, h, draw) => {
    if (typeof document === 'undefined') return null;
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const g = c.getContext('2d');
    if (g) draw(g, w, h);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };

  // Warm urban ground plane + Sabarmati Riverfront water strip on the right side
  const ground = freeze(new THREE.Mesh(
    new THREE.PlaneGeometry(760, length + 600),
    new THREE.MeshStandardMaterial({ color: 0xbda689, roughness: 0.92 })
  ));
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(0, -0.09, -length / 2);
  ground.receiveShadow = true;
  group.add(ground);

  const river = freeze(new THREE.Mesh(
    new THREE.PlaneGeometry(58, length + 500),
    new THREE.MeshStandardMaterial({ color: 0x2a6f7f, roughness: 0.18, metalness: 0.15 })
  ));
  river.rotation.x = -Math.PI / 2;
  river.position.set(halfWidth + 40, -0.05, -length / 2);
  group.add(river);

  // Indian highway black-and-yellow curb blocks flanking the road
  const curbEntries = [];
  for (let d = -36; d < length + 140; d += 4) {
    for (const side of [-1, 1]) curbEntries.push([d, side, (Math.floor((d + 40) / 4)) % 2 === 0]);
  }
  const curbGeo = new THREE.BoxGeometry(0.45, 0.22, 3.9);
  const curbMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85 });
  const curbs = new THREE.InstancedMesh(curbGeo, curbMat, curbEntries.length);
  const curbCol = new THREE.Color();
  curbEntries.forEach(([d, side, isYellow], i) => {
    const cx = curve(d);
    const ry = -Math.atan((curve(d + 2) - cx) / 2);
    dummy.position.set(cx + side * (halfWidth + 0.32), 0.08, -d);
    dummy.rotation.set(0, ry, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    curbs.setMatrixAt(i, dummy.matrix);
    curbs.setColorAt(i, curbCol.setHex(isYellow ? 0xf2b705 : 0x1e2228));
  });
  curbs.frustumCulled = false;
  group.add(freeze(curbs));

  // City buildings with procedural Indian apartment/office window & balcony facade
  const facadeTex = makeTex(128, 256, (g, w, h) => {
    g.fillStyle = '#ede3d1';
    g.fillRect(0, 0, w, h);
    // Floor slabs
    for (let y = 0; y < h; y += 26) {
      g.fillStyle = 'rgba(90, 74, 58, 0.22)';
      g.fillRect(0, y, w, 3);
      for (let x = 8; x < w - 12; x += 28) {
        // Window
        g.fillStyle = random() > 0.35 ? '#3b5369' : '#e8c47a';
        g.fillRect(x, y + 7, 16, 12);
        // Balcony railing accent
        g.fillStyle = 'rgba(60, 50, 42, 0.35)';
        g.fillRect(x - 2, y + 19, 20, 3);
      }
    }
    // Ground-floor shutter/shopfront strip
    g.fillStyle = '#2d4a4e';
    g.fillRect(0, h - 28, w, 28);
    g.fillStyle = '#f2b705';
    g.fillRect(0, h - 30, w, 4);
  });
  if (facadeTex) facadeTex.wrapS = facadeTex.wrapT = THREE.RepeatWrapping;

  const bldgColors = [0xf2e4ce, 0xe8c7a3, 0xd9a78b, 0xcad6d1, 0xe6d3b3, 0xd4b59e, 0xc8d8e4];
  const bldgEntries = [];
  for (let d = -20; d < length + 180; d += 18) {
    // Left side: dense Ahmedabad city blocks
    const wL = range(9, 16), hL = range(9, 32), depL = range(10, 16);
    bldgEntries.push([curve(d) - halfWidth - 13 - wL / 2, hL / 2 - 0.5, -d, wL, hL, depL, bldgColors[Math.floor(random() * bldgColors.length)]]);
    // Second row taller towers behind
    if (random() > 0.28) {
      const w2 = range(11, 20), h2 = range(18, 46), dep2 = range(11, 18);
      bldgEntries.push([curve(d) - halfWidth - 34 - w2 / 2, h2 / 2 - 0.5, -d + range(-6, 6), w2, h2, dep2, bldgColors[Math.floor(random() * bldgColors.length)]]);
    }
    // Right side: buildings set further back beyond Sabarmati riverfront strip
    if (random() > 0.15) {
      const wR = range(10, 18), hR = range(12, 36), depR = range(10, 16);
      bldgEntries.push([curve(d) + halfWidth + 74 + wR / 2, hR / 2 - 0.5, -d, wR, hR, depR, bldgColors[Math.floor(random() * bldgColors.length)]]);
    }
  }
  const bldgGeo = new THREE.BoxGeometry(1, 1, 1);
  const bldgMat = new THREE.MeshStandardMaterial({ map: facadeTex, roughness: 0.82 });
  const buildings = new THREE.InstancedMesh(bldgGeo, bldgMat, bldgEntries.length);
  const bc = new THREE.Color();
  bldgEntries.forEach(([x, y, z, sx, sy, sz, col], i) => {
    dummy.position.set(x, y, z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(sx, sy, sz);
    dummy.updateMatrix();
    buildings.setMatrixAt(i, dummy.matrix);
    buildings.setColorAt(i, bc.setHex(col));
  });
  buildings.frustumCulled = false;
  buildings.receiveShadow = true;
  group.add(freeze(buildings));

  // Green Indian NH-style overhead Gujarati direction signboards
  const overheadSigns = [
    { z: 120, line1: 'અમદાવાદ · AHMEDABAD', line2: 'એસ.જી. હાઈવે  ↑   ગાંધીનગર →' },
    { z: 420, line1: 'સાબરમતી રિવરફ્રન્ટ', line2: 'અટલ બ્રિજ ↑   ૨ કિ.મી.' },
    { z: 760, line1: 'સિંધુ ભવન રોડ →', line2: 'કાંકરિયા તળાવ  ૧.૫ કિ.મી.' },
    { z: 1120, line1: 'માણેક ચોક · MANEK CHOWK', line2: 'ધીમે ચલાવો · DRIVE SAFE' },
    { z: 1480, line1: 'અમદાવાદ સ્માર્ટ સિટી', line2: 'નરોડા ↑   એરપોર્ટ →' },
    { z: 1860, line1: 'આભાર · ધન્યવાદ', line2: 'ફરી પધારશો · AHMEDABAD' }
  ];
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x3b444d, metalness: 0.6, roughness: 0.5 });
  const poleGeo = new THREE.BoxGeometry(0.28, 7.6, 0.28);
  const boardGeo = new THREE.PlaneGeometry(11.6, 2.35);

  overheadSigns.forEach(({ z, line1, line2 }) => {
    if (z > length + 60) return;
    const cx = curve(z);
    for (const side of [-1, 1]) {
      const p = freeze(new THREE.Mesh(poleGeo, poleMat));
      p.position.set(cx + side * (halfWidth + 1.0), 3.8, -z);
      group.add(p);
    }
    const tex = makeTex(512, 112, (g, w, h) => {
      g.fillStyle = '#0c6b3d';
      g.fillRect(0, 0, w, h);
      g.strokeStyle = '#ffffff';
      g.lineWidth = 6;
      g.strokeRect(6, 6, w - 12, h - 12);
      g.fillStyle = '#ffffff';
      g.textAlign = 'center';
      g.font = 'bold 30px "Noto Sans Gujarati", "Nirmala UI", system-ui, sans-serif';
      g.fillText(line1, w / 2, 48);
      g.font = '600 22px "Noto Sans Gujarati", "Nirmala UI", system-ui, sans-serif';
      g.fillStyle = '#ffe680';
      g.fillText(line2, w / 2, 86);
    });
    const signMat = new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide });
    const board = freeze(new THREE.Mesh(boardGeo, signMat));
    board.position.set(cx, 6.95, -z);
    group.add(board);
  });

  // Roadside Gujarati hoardings / chai & food boards
  const hoardings = [
    { bg: '#e85d04', fg: '#fff8d6', title: 'ગરમા ગરમ ચા', sub: 'TEA & SNACKS' },
    { bg: '#c1121f', fg: '#ffe66d', title: 'ફાફડા · જલેબી', sub: 'સવારનો નાસ્તો' },
    { bg: '#1d3557', fg: '#ffffff', title: 'ખાખરા & ફરસાણ', sub: 'અમદાવાદ સ્પેશિયલ' },
    { bg: '#f4a261', fg: '#1b1b1b', title: 'વેલકમ અમદાવાદ', sub: 'સ્વચ્છ ગુજરાત' }
  ];
  const hoardingTex = hoardings.map(h => makeTex(256, 128, (g, w, hh) => {
    g.fillStyle = h.bg;
    g.fillRect(0, 0, w, hh);
    g.strokeStyle = '#ffffff';
    g.lineWidth = 5;
    g.strokeRect(5, 5, w - 10, hh - 10);
    g.fillStyle = h.fg;
    g.textAlign = 'center';
    g.font = 'bold 30px "Noto Sans Gujarati", "Nirmala UI", system-ui, sans-serif';
    g.fillText(h.title, w / 2, 58);
    g.font = '700 18px "Noto Sans Gujarati", "Nirmala UI", system-ui, sans-serif';
    g.fillText(h.sub, w / 2, 95);
  }));
  const hGeo = new THREE.PlaneGeometry(5.6, 2.7);
  const hPostGeo = new THREE.BoxGeometry(0.18, 3.2, 0.18);
  hoardingTex.forEach((tex, idx) => {
    const mat = new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide });
    for (let d = 70 + idx * 140; d < length + 40; d += 560) {
      const side = idx % 2 === 0 ? -1 : 1;
      const hx = curve(d) + side * (halfWidth + 5.8);
      const ry = side < 0 ? 0.25 : -0.25;
      const post = freeze(new THREE.Mesh(hPostGeo, poleMat));
      post.position.set(hx, 1.6, -d);
      group.add(post);
      const sign = freeze(new THREE.Mesh(hGeo, mat));
      sign.position.set(hx, 3.9, -d);
      sign.rotation.y = ry;
      group.add(sign);
    }
  });

  // Roadside neem-style trees & streetlamps
  const treeZ = [];
  for (let d = 20; d < length + 140; d += 22) treeZ.push(d);
  const trunks = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.18, 0.28, 3.8, 7),
    new THREE.MeshStandardMaterial({ color: 0x5c4330, roughness: 0.95 }), treeZ.length * 2);
  const crowns = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(2.3, 1),
    new THREE.MeshStandardMaterial({ color: 0x3f6e33, roughness: 0.88, flatShading: true }), treeZ.length * 2);
  treeZ.forEach((z, i) => {
    const cx = curve(z);
    for (const [k, s] of [[0, -1], [1, 1]]) {
      const tx = cx + s * (halfWidth + 3.8);
      dummy.rotation.set(0, 0, 0); dummy.scale.set(1, 1, 1);
      dummy.position.set(tx, 1.9, -z); dummy.updateMatrix();
      trunks.setMatrixAt(i * 2 + k, dummy.matrix);
      dummy.position.set(tx, 4.4, -z); dummy.scale.set(1.1, 0.82, 1.1); dummy.updateMatrix();
      crowns.setMatrixAt(i * 2 + k, dummy.matrix);
    }
  });
  trunks.frustumCulled = false; crowns.frustumCulled = false;
  group.add(freeze(trunks), freeze(crowns));

  // Warm streetlamps along the Sabarmati side & left curb
  const lampZ = [];
  for (let d = 30; d < length + 120; d += 38) lampZ.push(d);
  const lPoles = new THREE.InstancedMesh(new THREE.BoxGeometry(0.15, 5.8, 0.15), poleMat, lampZ.length * 2);
  const lHeads = new THREE.InstancedMesh(new THREE.BoxGeometry(0.9, 0.16, 0.34),
    new THREE.MeshBasicMaterial({ color: 0xffe29a }), lampZ.length * 2);
  lampZ.forEach((z, i) => {
    const cx = curve(z);
    for (const [k, s] of [[0, -1], [1, 1]]) {
      dummy.rotation.set(0, 0, 0); dummy.scale.set(1, 1, 1);
      dummy.position.set(cx + s * (halfWidth + 1.9), 2.9, -z); dummy.updateMatrix();
      lPoles.setMatrixAt(i * 2 + k, dummy.matrix);
      dummy.position.set(cx + s * (halfWidth + 1.45), 5.8, -z); dummy.updateMatrix();
      lHeads.setMatrixAt(i * 2 + k, dummy.matrix);
    }
  });
  lPoles.frustumCulled = false; lHeads.frustumCulled = false;
  group.add(freeze(lPoles), freeze(lHeads));

  return {
    group,
    select(trackId) { group.visible = trackId === 'ahmedabad'; }
  };
}
