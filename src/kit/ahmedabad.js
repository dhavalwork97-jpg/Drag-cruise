import * as THREE from 'three';

/**
 * Ahmedabad-inspired SG Highway / Sabarmati Riverfront scenery kit.
 * Uses instanced static geometry, Gujarati highway signboards, chai tapris, and weathered asphalt patches.
 */
// Real Ahmedabad street names in game order, not a map of the city.
const STREETS = [
  { d: 95, gu: 'આશ્રમ રોડ', en: 'ASHRAM ROAD', shops: ['ખાદી ભંડાર', 'પુસ્તક ભંડાર'] },
  { d: 420, gu: 'સી.જી. રોડ', en: 'C.G. ROAD', shops: ['જ્વેલર્સ', 'ફેશન હાઉસ'] },
  { d: 760, gu: 'લૉ ગાર્ડન', en: 'LAW GARDEN', shops: ['ચણિયા ચોળી', 'હેન્ડીક્રાફ્ટ'] },
  { d: 1100, gu: 'માણેક ચોક', en: 'MANEK CHOWK', shops: ['ફરસાણ માર્ટ', 'કાપડ બજાર'] },
  { d: 1460, gu: 'એસ.જી. હાઈવે', en: 'S.G. HIGHWAY', shops: ['મોબાઇલ શોપ', 'કાર શોરૂમ'] }
];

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

  const curvedRibbon = (a, b, y, mat, from = -80, to = length + 400, step = 3) => {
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
  const leftGround = curvedRibbon(-260, -halfWidth - 6.4, -0.09, groundMat);
  leftGround.receiveShadow = true;
  group.add(leftGround);
  const shoulderRight = curvedRibbon(halfWidth + 5.8, halfWidth + 12, -0.06, groundMat);
  group.add(shoulderRight);
  const rightGround = curvedRibbon(halfWidth + 72, halfWidth + 320, -0.09, groundMat);
  group.add(rightGround);

  // Raised tiled urban sidewalks / footpaths along both sides
  const paverTex = makeTex(128, 128, (g, w, h) => {
    g.fillStyle = '#c9bfb2';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(70, 62, 54, 0.35)';
    g.lineWidth = 2;
    for (let y = 0; y < h; y += 16) {
      g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke();
      const shift = (y / 16) % 2 === 0 ? 0 : 12;
      for (let x = shift; x < w; x += 24) {
        g.fillStyle = ((x + y) / 16) % 3 === 0 ? 'rgba(186, 120, 96, 0.25)' : 'rgba(255, 248, 236, 0.16)';
        g.fillRect(x + 1, y + 1, 22, 14);
        g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 16); g.stroke();
      }
    }
  });
  if (paverTex) { paverTex.wrapS = paverTex.wrapT = THREE.RepeatWrapping; paverTex.repeat.set(1, 6); }
  const sidewalkMat = new THREE.MeshStandardMaterial({ map: paverTex, color: 0xd8cec2, roughness: 0.88 });
  const leftWalk = curvedRibbon(-halfWidth - 6.6, -halfWidth - 0.55, 0.06, sidewalkMat);
  leftWalk.receiveShadow = true;
  group.add(leftWalk);
  const rightWalk = curvedRibbon(halfWidth + 0.55, halfWidth + 6.0, 0.06, sidewalkMat);
  rightWalk.receiveShadow = true;
  group.add(rightWalk);

  // Riverfront steel railing bordering the right promenade overlooking the Sabarmati
  const railEdgeMat = new THREE.MeshStandardMaterial({ color: 0x3f4c59, metalness: 0.55, roughness: 0.45 });
  const railEdgePosts = [];
  for (let d = -36; d < length + 140; d += 5) railEdgePosts.push(d);
  const edgeRailGeo = new THREE.BoxGeometry(0.1, 0.1, 5.15);
  const edgePostGeo = new THREE.BoxGeometry(0.1, 1.05, 0.1);
  const edgeRails = new THREE.InstancedMesh(edgeRailGeo, railEdgeMat, railEdgePosts.length);
  const edgePosts = new THREE.InstancedMesh(edgePostGeo, railEdgeMat, railEdgePosts.length);
  railEdgePosts.forEach((d, i) => {
    const cx = curve(d);
    const ry = -Math.atan((curve(d + 2.5) - curve(d - 2.5)) / 5);
    dummy.position.set(cx + halfWidth + 11.4, 0.98, -d);
    dummy.rotation.set(0, ry, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    edgeRails.setMatrixAt(i, dummy.matrix);
    dummy.position.set(cx + halfWidth + 11.4, 0.52, -d);
    dummy.rotation.set(0, 0, 0);
    dummy.updateMatrix();
    edgePosts.setMatrixAt(i, dummy.matrix);
  });
  edgeRails.frustumCulled = false; edgePosts.frustumCulled = false;
  group.add(freeze(edgeRails), freeze(edgePosts));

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
  const shopEntries = [];
  const shopColors = [0xe85d04, 0x0c6b3d, 0xc1121f, 0xf2b705, 0x1d3557, 0x2a9d8f, 0x9b2226];
  for (let d = -20; d < length + 180; d += 14) {
    if (STREETS.some((s) => Math.abs(d - s.d) < 13)) continue; // leave the junction open
    const cx = curve(d);
    const ry = -Math.atan((curve(d + 2) - curve(d - 2)) / 4);
    const wL = range(9, 14), hL = range(10, 32), depL = range(9, 13);
    bldgEntries.push([cx - halfWidth - 9.2 - wL / 2, hL / 2 - 0.5, -d, wL, hL, depL, ry, bldgColors[Math.floor(random() * bldgColors.length)]]);
    // Colorful ground-floor market/shopfront awnings overhanging the left city sidewalk edge
    if (random() > 0.12) {
      shopEntries.push([cx - halfWidth - 8.1, 3.05, -d, 2.2, 0.22, depL * 0.78, ry, shopColors[Math.floor(random() * shopColors.length)]]);
    }
    if (random() > 0.22) {
      const w2 = range(11, 19), h2 = range(20, 48), dep2 = range(11, 16);
      bldgEntries.push([cx - halfWidth - 28 - w2 / 2, h2 / 2 - 0.5, -d + range(-5, 5), w2, h2, dep2, ry, bldgColors[Math.floor(random() * bldgColors.length)]]);
    }
    if (random() > 0.2) {
      const wR = range(10, 18), hR = range(12, 36), depR = range(10, 16);
      bldgEntries.push([cx + halfWidth + 74 + wR / 2, hR / 2 - 0.5, -d, wR, hR, depR, ry, bldgColors[Math.floor(random() * bldgColors.length)]]);
    }
  }
  const bldgGeo = new THREE.BoxGeometry(1, 1, 1);
  const bldgMat = new THREE.MeshStandardMaterial({ map: facadeTex, roughness: 0.82 });
  const buildings = new THREE.InstancedMesh(bldgGeo, bldgMat, bldgEntries.length);
  const bc = new THREE.Color();
  bldgEntries.forEach(([x, y, z, sx, sy, sz, ry, col], i) => {
    dummy.position.set(x, y, z);
    dummy.rotation.set(0, ry, 0);
    dummy.scale.set(sx, sy, sz);
    dummy.updateMatrix();
    buildings.setMatrixAt(i, dummy.matrix);
    buildings.setColorAt(i, bc.setHex(col));
  });
  buildings.frustumCulled = false;
  buildings.receiveShadow = true;
  group.add(freeze(buildings));

  if (shopEntries.length > 0) {
    const awningMatShop = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.72 });
    const shopAwnings = new THREE.InstancedMesh(bldgGeo, awningMatShop, shopEntries.length);
    shopEntries.forEach(([x, y, z, sx, sy, sz, ry, col], i) => {
      dummy.position.set(x, y, z);
      dummy.rotation.set(0, ry, -0.18);
      dummy.scale.set(sx, sy, sz);
      dummy.updateMatrix();
      shopAwnings.setMatrixAt(i, dummy.matrix);
      shopAwnings.setColorAt(i, bc.setHex(col));
    });
    shopAwnings.frustumCulled = false;
    group.add(freeze(shopAwnings));
  }

  // Green Indian NH-style overhead Gujarati direction signboards
  const overheadSigns = STREETS.map((s, i) => ({ z: s.d - 30, line1: `${s.gu} · ${s.en}`, line2: STREETS[i + 1] ? `${STREETS[i + 1].en} ↑` : 'ફરી પધારશો' }));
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

  // Junctions: side streets, zebra crossing, corner name plates and shop boards per street
  const FONT = '"Noto Sans Gujarati", "Nirmala UI", "Shruti", system-ui, sans-serif';
  const label = (bg, lines) => new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, map: makeTex(384, 128, (g, w, h) => {
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#fff'; g.lineWidth = 6; g.strokeRect(6, 6, w - 12, h - 12);
    g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
    lines.forEach((t, i) => { g.font = `bold ${i ? 30 : 46}px ${FONT}`; g.fillText(t, w / 2, lines.length > 1 ? 44 + i * 48 : h / 2, w - 30); });
  }) });
  const sideMat = new THREE.MeshStandardMaterial({ color: 0x45464a, roughness: 0.9 });
  const zebraMat = new THREE.MeshStandardMaterial({ color: 0xe9e6da, roughness: 0.7 });
  const sideGeo = new THREE.BoxGeometry(44, 0.02, 11), stripeGeo = new THREE.BoxGeometry(0.9, 0.012, 3);
  const plateGeo = new THREE.PlaneGeometry(3.4, 1.15), shopGeo = new THREE.PlaneGeometry(5, 1.35);
  const put = (geo, mat, x, y, d, ry = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, -d); m.rotation.y = ry; group.add(freeze(m)); };
  STREETS.forEach((s, i) => {
    if (s.d > length) return;
    for (const side of [-1, 1]) put(sideGeo, sideMat, curve(s.d) + side * (halfWidth + 22), 0.008, s.d);
    for (let x = -6; x <= 6; x += 2) put(stripeGeo, zebraMat, curve(s.d - 7) + x, 0.014, s.d - 7);
    const plate = label('#0b3d91', [s.gu, s.en]);
    for (const side of [-1, 1]) {
      const x = curve(s.d - 8) + side * (halfWidth + 2.8);
      put(poleGeo, poleMat, x, -0.6, s.d - 8);
      put(plateGeo, plate, x, 3.6, s.d - 8, -side * 0.25);
    }
    const boards = s.shops.map((t, k) => label(k ? '#9b1d20' : '#14532d', [t]));
    const end = Math.min(STREETS[i + 1]?.d ?? length, length);
    for (let d = s.d + 20, n = 0; d < end - 16; d += 16, n++) put(shopGeo, boards[n % boards.length], curve(d) - halfWidth - 6.8, 3.9, d, 0.8);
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
      if (STREETS.some((s) => Math.abs(d - s.d) < 9)) continue;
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
      const tx = cx + s * (s < 0 ? halfWidth + 6.4 : halfWidth + 6.8);
      dummy.rotation.set(0, 0, 0); dummy.scale.set(1, 1, 1);
      dummy.position.set(tx, 1.9, -z); dummy.updateMatrix();
      trunks.setMatrixAt(i * 2 + k, dummy.matrix);
      dummy.position.set(tx, 4.4, -z);
      if (s < 0) dummy.scale.set(0.85, 0.85, 0.85);
      else dummy.scale.set(1.1, 0.82, 1.1);
      dummy.updateMatrix();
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

  // Yellow/black curve chevron warning signs on the outside of sharp city bends
  const chevronTex = makeTex(128, 128, (g, w, h) => {
    g.fillStyle = '#f2b705';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#181a1e';
    g.beginPath();
    g.moveTo(w * 0.25, 0); g.lineTo(w * 0.58, 0);
    g.lineTo(w * 0.9, h * 0.5); g.lineTo(w * 0.58, h);
    g.lineTo(w * 0.25, h); g.lineTo(w * 0.58, h * 0.5);
    g.closePath();
    g.fill();
  });
  const chevronSpots = [];
  for (let d = 55; d < length + 40; d += 18) {
    const curv = (curve(d + 6) - 2 * curve(d) + curve(d - 6)) / 36;
    if (Math.abs(curv) > 0.011) {
      chevronSpots.push({ d, side: curv > 0 ? -1 : 1 });
    }
  }
  if (chevronSpots.length > 0) {
    const chevMat = new THREE.MeshBasicMaterial({ map: chevronTex, side: THREE.DoubleSide });
    const chevGeo = new THREE.PlaneGeometry(0.95, 0.95);
    const chevPostGeo = new THREE.BoxGeometry(0.08, 1.5, 0.08);
    const chevBoards = new THREE.InstancedMesh(chevGeo, chevMat, chevronSpots.length);
    const chevPosts = new THREE.InstancedMesh(chevPostGeo, poleMat, chevronSpots.length);
    chevronSpots.forEach(({ d, side }, i) => {
      const cx = curve(d);
      const tx = cx + side * (halfWidth + 2.55);
      const ry = -Math.atan((curve(d + 2) - curve(d - 2)) / 4);
      dummy.position.set(tx, 0.75, -d);
      dummy.rotation.set(0, ry, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      chevPosts.setMatrixAt(i, dummy.matrix);
      dummy.position.set(tx, 1.55, -d);
      dummy.rotation.set(0, ry + (side > 0 ? 0 : Math.PI), 0);
      dummy.updateMatrix();
      chevBoards.setMatrixAt(i, dummy.matrix);
    });
    chevBoards.frustumCulled = false; chevPosts.frustumCulled = false;
    group.add(freeze(chevPosts), freeze(chevBoards));
  }

  // Animated pedestrians walking along both sidewalks (safely behind the guardrail at ±(halfWidth + 2.3))
  const pedCount = 72;
  const peds = [];
  const shirtColors = [0xe85d04, 0x2a9d8f, 0xc1121f, 0xf2b705, 0xf4f4f2, 0x264653, 0xd63384, 0x1d4ed8, 0x4f772d];
  const pantColors = [0x1f2937, 0x374151, 0x4b5563, 0x1e3a5f, 0x3e2723];
  const skinColors = [0x8d5524, 0xa06434, 0xb87a4b, 0x7c4a21];
  for (let i = 0; i < pedCount; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    peds.push({
      d: range(20, length - 40),
      offset: side * range(halfWidth + 3.4, halfWidth + 5.0),
      dir: random() > 0.5 ? 1 : -1,
      speed: range(1.1, 2.2),
      phase: range(0, Math.PI * 2),
      scale: range(0.92, 1.12),
      shirt: shirtColors[i % shirtColors.length],
      pant: pantColors[Math.floor(random() * pantColors.length)],
      skin: skinColors[Math.floor(random() * skinColors.length)]
    });
  }
  const torsoGeo = new THREE.BoxGeometry(0.42, 0.62, 0.24);
  const headGeo = new THREE.SphereGeometry(0.16, 7, 6);
  const legGeo = new THREE.BoxGeometry(0.15, 0.72, 0.16);
  const pedTorso = new THREE.InstancedMesh(torsoGeo, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8 }), pedCount);
  const pedHead = new THREE.InstancedMesh(headGeo, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.75 }), pedCount);
  const pedLegL = new THREE.InstancedMesh(legGeo, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85 }), pedCount);
  const pedLegR = new THREE.InstancedMesh(legGeo, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85 }), pedCount);
  const pedCol = new THREE.Color();
  peds.forEach((p, i) => {
    pedTorso.setColorAt(i, pedCol.setHex(p.shirt));
    pedHead.setColorAt(i, pedCol.setHex(p.skin));
    pedLegL.setColorAt(i, pedCol.setHex(p.pant));
    pedLegR.setColorAt(i, pedCol.setHex(p.pant));
  });
  for (const m of [pedTorso, pedHead, pedLegL, pedLegR]) {
    m.frustumCulled = false;
    group.add(m);
  }

  const updatePeds = (clock, dt) => {
    const move = dt > 0 ? Math.min(dt, 0.05) : 0;
    const prevOrder = dummy.rotation.order;
    dummy.rotation.order = 'YXZ';
    for (let i = 0; i < pedCount; i++) {
      const p = peds[i];
      p.d += p.dir * p.speed * move;
      if (p.d > length + 80) p.d = 10;
      else if (p.d < 10) p.d = length + 80;
      const cx = curve(p.d);
      const x = cx + p.offset;
      const z = -p.d;
      const ry = -Math.atan((curve(p.d + 1.5) - curve(p.d - 1.5)) / 3) + (p.dir < 0 ? Math.PI : 0);
      const swing = Math.sin(clock * (3.6 + p.speed * 1.4) + p.phase) * 0.42;
      const bob = Math.abs(Math.sin(clock * (3.6 + p.speed * 1.4) + p.phase)) * 0.04;
      const s = p.scale;
      const baseY = 0.06;

      // Torso
      dummy.position.set(x, baseY + (1.06 + bob) * s, z);
      dummy.rotation.set(0, ry, 0);
      dummy.scale.set(s, s, s);
      dummy.updateMatrix();
      pedTorso.setMatrixAt(i, dummy.matrix);

      // Head
      dummy.position.set(x, baseY + (1.56 + bob) * s, z);
      dummy.updateMatrix();
      pedHead.setMatrixAt(i, dummy.matrix);

      // Left & Right swinging legs offset perpendicular to facing angle
      const sideX = Math.cos(ry) * 0.11 * s;
      const sideZ = -Math.sin(ry) * 0.11 * s;
      dummy.position.set(x - sideX, baseY + 0.36 * s, z - sideZ);
      dummy.rotation.set(swing, ry, 0);
      dummy.updateMatrix();
      pedLegL.setMatrixAt(i, dummy.matrix);

      dummy.position.set(x + sideX, baseY + 0.36 * s, z + sideZ);
      dummy.rotation.set(-swing, ry, 0);
      dummy.updateMatrix();
      pedLegR.setMatrixAt(i, dummy.matrix);
    }
    dummy.rotation.order = prevOrder;
    pedTorso.instanceMatrix.needsUpdate = true;
    pedHead.instanceMatrix.needsUpdate = true;
    pedLegL.instanceMatrix.needsUpdate = true;
    pedLegR.instanceMatrix.needsUpdate = true;
  };
  updatePeds(0, 0);

  return {
    group,
    select(trackId) { group.visible = trackId === 'ahmedabad'; },
    update(clock, dt = 0) { if (group.visible) updatePeds(clock, dt); }
  };
}
