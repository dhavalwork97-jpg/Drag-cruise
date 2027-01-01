import * as THREE from 'three';

/**
 * Ahmedabad-inspired SG Highway / Sabarmati Riverfront scenery kit.
 * Uses instanced static geometry, Gujarati highway signboards, chai tapris, and weathered asphalt patches.
 */
export function createAhmedabadScenery(scene, curve, length, halfWidth = 7) {
  let seed = 38001; // Ahmedabad PIN prefix nod
  const random = () => ((seed = Math.imul(1664525, seed) + 1013904223 >>> 0) / 4294967296);
  const range = (a, b) => a + (b - a) * random();

  const group = new THREE.Group();
  group.visible = false;
  scene.add(group);

  const dummy = new THREE.Object3D();
  // Always call freeze() AFTER setting position/rotation/scale!
  const freeze = (obj) => { obj.matrixAutoUpdate = false; obj.updateMatrix(); return obj; };

  const makeTex = (w, h, draw) => {
    if (typeof document === 'undefined') return null;
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const g = c.getContext('2d');
    if (g) draw(g, w, h);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.needsUpdate = true;
    return t;
  };

  const curvedRibbon = (a, b, y, mat, from = -80, to = length + 400, step = 6) => {
    const v = [], idx = [], uv = [];
    let n = 0;
    for (let d = from; d <= to; d += step, n++) {
      const cx = curve(d);
      v.push(cx + a, y, -d, cx + b, y, -d);
      uv.push(0, d / 40, 1, d / 40);
    }
    for (let i = 0; i < n - 1; i++) {
      const k = i * 2;
      idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    return freeze(new THREE.Mesh(g, mat));
  };

  // Curved urban ground planes flanking left and right of the highway/river
  const groundMat = new THREE.MeshStandardMaterial({ color: 0xbda689, roughness: 0.92 });
  const leftGround = curvedRibbon(-260, -halfWidth - 0.5, -0.09, groundMat);
  leftGround.receiveShadow = true;
  group.add(leftGround);
  const shoulderRight = curvedRibbon(halfWidth + 0.5, halfWidth + 12, -0.06, groundMat);
  group.add(shoulderRight);
  const rightGround = curvedRibbon(halfWidth + 72, halfWidth + 320, -0.09, groundMat);
  group.add(rightGround);

  // Clearly visible Sabarmati riverfront water channel on the right side
  const riverTex = makeTex(256, 256, (g, w, h) => {
    g.fillStyle = '#1e7898';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 160; i++) {
      g.fillStyle = i % 2 === 0 ? 'rgba(170,235,255,0.22)' : 'rgba(255,245,215,0.12)';
      g.fillRect(range(0, w), range(0, h), range(16, 52), range(2, 5));
    }
  });
  if (riverTex) { riverTex.wrapS = riverTex.wrapT = THREE.RepeatWrapping; riverTex.repeat.set(3, 18); }
  const river = curvedRibbon(halfWidth + 12, halfWidth + 72, -0.22,
    new THREE.MeshStandardMaterial({
      color: 0x2b9bc0,
      map: riverTex,
      emissive: 0x093142,
      emissiveIntensity: 0.35,
      roughness: 0.16,
      metalness: 0.2
    }));
  group.add(river);

  // Damaged road patches, tar repairs, and subtle potholes along the highway
  const patchCount = 56;
  const patchGeo = new THREE.PlaneGeometry(1, 1);
  patchGeo.rotateX(-Math.PI / 2);
  const patchMat = new THREE.MeshStandardMaterial({ color: 0x2a2724, roughness: 0.98, polygonOffset: true, polygonOffsetFactor: -1 });
  const patches = new THREE.InstancedMesh(patchGeo, patchMat, patchCount);
  const pCol = new THREE.Color();
  const patchShades = [0x1c1a18, 0x2c2925, 0x3b3630, 0x23211f];
  for (let i = 0; i < patchCount; i++) {
    const z = range(25, length - 40);
    const px = curve(z) + range(-halfWidth + 1.2, halfWidth - 1.2);
    const sx = range(0.9, 2.8);
    const sz = range(0.8, 3.6);
    dummy.position.set(px, 0.014, -z);
    dummy.rotation.set(0, range(-0.4, 0.4), 0);
    dummy.scale.set(sx, 1, sz);
    dummy.updateMatrix();
    patches.setMatrixAt(i, dummy.matrix);
    patches.setColorAt(i, pCol.setHex(patchShades[i % patchShades.length]));
  }
  patches.frustumCulled = false;
  group.add(freeze(patches));

  // Crisp pothole centers with dark inner crater look
  const holeCount = 24;
  const holeGeo = new THREE.CircleGeometry(1, 9);
  holeGeo.rotateX(-Math.PI / 2);
  const holeMat = new THREE.MeshStandardMaterial({ color: 0x161412, roughness: 1.0, polygonOffset: true, polygonOffsetFactor: -2 });
  const holes = new THREE.InstancedMesh(holeGeo, holeMat, holeCount);
  for (let i = 0; i < holeCount; i++) {
    const z = range(40, length - 60);
    const hx = curve(z) + range(-halfWidth + 1.4, halfWidth - 1.4);
    dummy.position.set(hx, 0.018, -z);
    dummy.rotation.set(0, range(0, 6.28), 0);
    dummy.scale.set(range(0.35, 0.85), 1, range(0.32, 0.72));
    dummy.updateMatrix();
    holes.setMatrixAt(i, dummy.matrix);
  }
  holes.frustumCulled = false;
  group.add(freeze(holes));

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
    for (let y = 0; y < h; y += 26) {
      g.fillStyle = 'rgba(90, 74, 58, 0.22)';
      g.fillRect(0, y, w, 3);
      for (let x = 8; x < w - 12; x += 28) {
        g.fillStyle = random() > 0.35 ? '#3b5369' : '#e8c47a';
        g.fillRect(x, y + 7, 16, 12);
        g.fillStyle = 'rgba(60, 50, 42, 0.35)';
        g.fillRect(x - 2, y + 19, 20, 3);
      }
    }
    g.fillStyle = '#2d4a4e';
    g.fillRect(0, h - 28, w, 28);
    g.fillStyle = '#f2b705';
    g.fillRect(0, h - 30, w, 4);
  });
  if (facadeTex) facadeTex.wrapS = facadeTex.wrapT = THREE.RepeatWrapping;

  const bldgColors = [0xf2e4ce, 0xe8c7a3, 0xd9a78b, 0xcad6d1, 0xe6d3b3, 0xd4b59e, 0xc8d8e4];
  const bldgEntries = [];
  for (let d = -20; d < length + 180; d += 18) {
    const wL = range(9, 16), hL = range(9, 32), depL = range(10, 16);
    bldgEntries.push([curve(d) - halfWidth - 13 - wL / 2, hL / 2 - 0.5, -d, wL, hL, depL, bldgColors[Math.floor(random() * bldgColors.length)]]);
    if (random() > 0.28) {
      const w2 = range(11, 20), h2 = range(18, 46), dep2 = range(11, 18);
      bldgEntries.push([curve(d) - halfWidth - 34 - w2 / 2, h2 / 2 - 0.5, -d + range(-6, 6), w2, h2, dep2, bldgColors[Math.floor(random() * bldgColors.length)]]);
    }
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
    { z: 95, line1: 'અમદાવાદ · AHMEDABAD', line2: 'એસ.જી. હાઈવે ↑  ગાંધીનગર →' },
    { z: 360, line1: 'સાબરમતી રિવરફ્રન્ટ', line2: 'અટલ બ્રિજ ↑  ૨ કિ.મી.' },
    { z: 680, line1: 'સિંધુ ભવન રોડ →', line2: 'કાંકરિયા તળાવ  ૧.૫ કિ.મી.' },
    { z: 1040, line1: 'માણેક ચોક · MANEK CHOWK', line2: 'ધીમે ચલાવો · DRIVE SAFE' },
    { z: 1420, line1: 'અમદાવાદ સ્માર્ટ સિટી', line2: 'નરોડા ↑  એરપોર્ટ →' },
    { z: 1840, line1: 'આભાર · ધન્યવાદ', line2: 'ફરી પધારશો · AHMEDABAD' }
  ];
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x3b444d, metalness: 0.6, roughness: 0.5 });
  const poleGeo = new THREE.BoxGeometry(0.32, 7.8, 0.32);
  const boardGeo = new THREE.BoxGeometry(12.2, 2.5, 0.16);

  overheadSigns.forEach(({ z, line1, line2 }) => {
    if (z > length + 60) return;
    const cx = curve(z);
    for (const side of [-1, 1]) {
      const p = new THREE.Mesh(poleGeo, poleMat);
      p.position.set(cx + side * (halfWidth + 1.0), 3.9, -z);
      group.add(freeze(p));
    }
    const tex = makeTex(640, 140, (g, w, h) => {
      g.fillStyle = '#0c6b3d';
      g.fillRect(0, 0, w, h);
      g.strokeStyle = '#ffffff';
      g.lineWidth = 8;
      g.strokeRect(8, 8, w - 16, h - 16);
      g.fillStyle = '#ffffff';
      g.textAlign = 'center';
      g.font = 'bold 36px "Noto Sans Gujarati", "Nirmala UI", "Shruti", system-ui, sans-serif';
      g.fillText(line1, w / 2, 58);
      g.font = '700 26px "Noto Sans Gujarati", "Nirmala UI", "Shruti", system-ui, sans-serif';
      g.fillStyle = '#ffe680';
      g.fillText(line2, w / 2, 108);
    });
    const signMat = new THREE.MeshBasicMaterial({ map: tex });
    const frameMat = new THREE.MeshStandardMaterial({ color: 0x263238, roughness: 0.7 });
    const board = new THREE.Mesh(boardGeo, [frameMat, frameMat, frameMat, frameMat, signMat, signMat]);
    board.position.set(cx, 7.0, -z);
    group.add(freeze(board));
  });

  // Roadside Gujarati hoardings / chai & food boards
  const hoardings = [
    { bg: '#e85d04', fg: '#fff8d6', title: 'ગરમા ગરમ ચા', sub: 'CHAI & SNACKS' },
    { bg: '#c1121f', fg: '#ffe66d', title: 'ફાફડા · જલેબી', sub: 'સવારનો નાસ્તો' },
    { bg: '#1d3557', fg: '#ffffff', title: 'ખાખરા & ફરસાણ', sub: 'અમદાવાદ સ્પેશિયલ' },
    { bg: '#f4a261', fg: '#1b1b1b', title: 'વેલકમ અમદાવાદ', sub: 'સ્વચ્છ ગુજરાત' }
  ];
  const hoardingTex = hoardings.map(h => makeTex(320, 160, (g, w, hh) => {
    g.fillStyle = h.bg;
    g.fillRect(0, 0, w, hh);
    g.strokeStyle = '#ffffff';
    g.lineWidth = 7;
    g.strokeRect(7, 7, w - 14, hh - 14);
    g.fillStyle = h.fg;
    g.textAlign = 'center';
    g.font = 'bold 36px "Noto Sans Gujarati", "Nirmala UI", "Shruti", system-ui, sans-serif';
    g.fillText(h.title, w / 2, 72);
    g.font = '700 22px "Noto Sans Gujarati", "Nirmala UI", "Shruti", system-ui, sans-serif';
    g.fillText(h.sub, w / 2, 118);
  }));
  const hGeo = new THREE.PlaneGeometry(5.8, 2.8);
  const hPostGeo = new THREE.BoxGeometry(0.2, 3.2, 0.2);
  hoardingTex.forEach((tex, idx) => {
    const mat = new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide });
    for (let d = 65 + idx * 120; d < length + 40; d += 480) {
      const side = idx % 2 === 0 ? -1 : 1;
      const hx = curve(d) + side * (halfWidth + 5.6);
      const ry = side < 0 ? 0.28 : -0.28;
      const post = new THREE.Mesh(hPostGeo, poleMat);
      post.position.set(hx, 1.6, -d);
      group.add(freeze(post));
      const sign = new THREE.Mesh(hGeo, mat);
      sign.position.set(hx, 4.0, -d);
      sign.rotation.y = ry;
      group.add(freeze(sign));
    }
  });

  // Authentic roadside Chai Tapris (wooden counter, striped awning, warm bulb, plastic stools, chai signboard)
  const awningTex = makeTex(128, 64, (g, w, h) => {
    for (let x = 0; x < w; x += 16) {
      g.fillStyle = (x / 16) % 2 === 0 ? '#e85d04' : '#fff8e7';
      g.fillRect(x, 0, 16, h);
    }
  });
  const chaiBoardTex = makeTex(256, 96, (g, w, h) => {
    g.fillStyle = '#5a2208';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = '#ffcb47';
    g.lineWidth = 6;
    g.strokeRect(5, 5, w - 10, h - 10);
    g.fillStyle = '#ffdd66';
    g.textAlign = 'center';
    g.font = 'bold 34px "Noto Sans Gujarati", "Nirmala UI", "Shruti", system-ui, sans-serif';
    g.fillText('ચા · CHAI TAPRI', w / 2, 50);
    g.font = '700 18px "Noto Sans Gujarati", "Nirmala UI", "Shruti", system-ui, sans-serif';
    g.fillStyle = '#ffffff';
    g.fillText('ગરમા ગરમ કટિંગ ચા', w / 2, 78);
  });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x7a4a24, roughness: 0.9 });
  const awningMat = new THREE.MeshStandardMaterial({ map: awningTex, roughness: 0.78 });
  const bulbMat = new THREE.MeshBasicMaterial({ color: 0xffe48f });
  const stoolBlueMat = new THREE.MeshStandardMaterial({ color: 0x1e6aa8, roughness: 0.6 });
  const chaiSignMat = new THREE.MeshBasicMaterial({ map: chaiBoardTex, side: THREE.DoubleSide });

  const tapriSpots = [];
  for (let d = 140; d < length - 60; d += 260) {
    tapriSpots.push({ d, side: (Math.floor(d / 260) % 2 === 0) ? -1 : 1 });
  }
  tapriSpots.forEach(({ d, side }) => {
    const tapri = new THREE.Group();
    const tx = curve(d) + side * (halfWidth + 5.2);
    tapri.position.set(tx, 0, -d);
    tapri.rotation.y = side < 0 ? Math.PI / 2 : -Math.PI / 2;

    const counter = new THREE.Mesh(new THREE.BoxGeometry(3.8, 1.05, 1.5), woodMat);
    counter.position.set(0, 0.525, 0);
    tapri.add(counter);

    const roof = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.14, 2.6), awningMat);
    roof.position.set(0, 2.65, 0.25);
    roof.rotation.x = 0.12;
    tapri.add(roof);

    for (const sx of [-1.8, 1.8]) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.6, 0.12), poleMat);
      p.position.set(sx, 1.3, 0.65);
      tapri.add(p);
    }

    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), bulbMat);
    bulb.position.set(0, 2.38, 0.55);
    tapri.add(bulb);

    const sign = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 1.15), chaiSignMat);
    sign.position.set(0, 3.22, 0.72);
    tapri.add(sign);

    for (const sx of [-1.2, 0, 1.2]) {
      const stool = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 0.48, 8), stoolBlueMat);
      stool.position.set(sx, 0.24, 1.35);
      tapri.add(stool);
    }

    group.add(freeze(tapri));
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
      const tx = cx + s * (halfWidth + 6.8);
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
