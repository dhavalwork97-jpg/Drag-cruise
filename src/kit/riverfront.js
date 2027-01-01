import * as THREE from 'three';

/**
 * Sabarmati Riverfront (Ahmedabad) scenery kit.
 * Features the two-level concrete promenade, stepped ghats, Atal Bridge kite-shaped
 * truss with colorful Uttarayan panels & LEDs, SRFDCL decorative lamp poles, Flower Park
 * greenery, and East/West bank evening skyline.
 */
export function createRiverfrontScenery(scene, curve, length, halfWidth = 7) {
  let seed = 38009;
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

  // Evening golden-blue hour sky dome for Riverfront
  const skyTex = makeTex(1024, 512, (g, w, h) => {
    const grad = g.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0.0, '#0a1428');
    grad.addColorStop(0.32, '#1b2c4d');
    grad.addColorStop(0.47, '#5a3d5c');
    grad.addColorStop(0.52, '#d47c4c');
    grad.addColorStop(0.56, '#26384d');
    grad.addColorStop(1.0, '#09111c');
    g.fillStyle = grad;
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 120; i++) {
      g.fillStyle = `rgba(255,250,240,${range(0.25, 0.75)})`;
      g.fillRect(range(0, w), range(6, 175), range(0.8, 1.8), range(0.8, 1.8));
    }
  });
  const skyDome = new THREE.Mesh(
    new THREE.SphereGeometry(2200, 32, 16),
    new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, depthWrite: false, fog: false })
  );
  skyDome.visible = false;
  skyDome.frustumCulled = false;
  scene.add(skyDome);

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

  // West bank Flower Park lawn (curved ribbon strictly left of road)
  const westGround = curvedRibbon(-260, -halfWidth - 0.5, -0.08,
    new THREE.MeshStandardMaterial({ color: 0x3b5c3a, roughness: 0.92 }));
  westGround.receiveShadow = true;
  group.add(westGround);

  // East bank ground across the Sabarmati River (curved ribbon strictly right of water)
  const eastGround = curvedRibbon(halfWidth + 162, halfWidth + 420, -0.08,
    new THREE.MeshStandardMaterial({ color: 0x6f685f, roughness: 0.9 }));
  group.add(eastGround);

  // Upper paved walkway & cycle track right beside the road (follows city turns)
  const upperWalk = curvedRibbon(halfWidth + 0.4, halfWidth + 6.4, -0.02,
    new THREE.MeshStandardMaterial({ color: 0x9c9286, roughness: 0.78 }));
  upperWalk.receiveShadow = true;
  group.add(upperWalk);

  // Lower-level riverfront promenade just above water level
  const lowerWalk = curvedRibbon(halfWidth + 6.8, halfWidth + 13.5, -0.52,
    new THREE.MeshStandardMaterial({ color: 0xb0a596, roughness: 0.75 }));
  group.add(lowerWalk);

  // Low concrete retaining wall face between upper & lower promenade
  {
    const v = [], idx = []; let n = 0;
    for (let d = -80; d <= length + 400; d += 6, n++) {
      const cx = curve(d) + halfWidth + 6.6;
      v.push(cx, -0.02, -d, cx, -0.62, -d);
    }
    for (let i = 0; i < n - 1; i++) {
      const k = i * 2;
      idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
    }
    const wg = new THREE.BufferGeometry();
    wg.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
    wg.setIndex(idx); wg.computeVertexNormals();
    group.add(freeze(new THREE.Mesh(wg, new THREE.MeshStandardMaterial({ color: 0x857f78, roughness: 0.85, side: THREE.DoubleSide }))));
  }

  // Wide uniform Sabarmati River channel with subtle ripples & clear dusk-blue visibility
  const waterTex = makeTex(256, 256, (g, w, h) => {
    g.fillStyle = '#186788';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 180; i++) {
      g.fillStyle = i % 3 === 0 ? 'rgba(130,220,255,0.22)' : 'rgba(255,215,170,0.12)';
      g.fillRect(range(0, w), range(0, h), range(18, 56), range(2, 5));
    }
  });
  if (waterTex) { waterTex.wrapS = waterTex.wrapT = THREE.RepeatWrapping; waterTex.repeat.set(4, 18); }
  const river = curvedRibbon(halfWidth + 13.5, halfWidth + 162, -0.75,
    new THREE.MeshStandardMaterial({
      color: 0x2a94bd,
      map: waterTex,
      emissive: 0x0b3950,
      emissiveIntensity: 0.55,
      roughness: 0.16,
      metalness: 0.25
    }));
  group.add(river);

  // Steel promenade railing along the upper edge (follows city turns)
  const railMat = new THREE.MeshStandardMaterial({ color: 0xc8d2da, metalness: 0.78, roughness: 0.32, side: THREE.DoubleSide });
  const topRail = curvedRibbon(halfWidth + 7.5, halfWidth + 7.8, 1.02, railMat, -40, length + 200, 6);
  group.add(topRail);

  const postZ = [];
  for (let d = -20; d < length + 160; d += 6) postZ.push(d);
  const railPosts = new THREE.InstancedMesh(new THREE.BoxGeometry(0.1, 1.06, 0.1), railMat, postZ.length);
  postZ.forEach((z, i) => {
    dummy.position.set(curve(z) + halfWidth + 7.7, 0.5, -z);
    dummy.rotation.set(0, 0, 0); dummy.scale.set(1, 1, 1); dummy.updateMatrix();
    railPosts.setMatrixAt(i, dummy.matrix);
  });
  railPosts.frustumCulled = false;
  group.add(freeze(railPosts));

  // SRFDCL decorative riverfront streetlamp poles with warm glowing globes
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x26323c, metalness: 0.7, roughness: 0.45 });
  const globeMat = new THREE.MeshBasicMaterial({ color: 0xffe5a3 });
  const lampZ = [];
  for (let d = 16; d < length + 140; d += 26) lampZ.push(d);
  const lampPoles = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.09, 0.13, 5.4, 8), poleMat, lampZ.length * 2);
  const lampGlobes = new THREE.InstancedMesh(new THREE.SphereGeometry(0.28, 10, 8), globeMat, lampZ.length * 2);
  lampZ.forEach((z, i) => {
    const cx = curve(z);
    for (const [k, sx] of [[0, -(halfWidth + 1.8)], [1, halfWidth + 7.5]]) {
      dummy.rotation.set(0, 0, 0); dummy.scale.set(1, 1, 1);
      dummy.position.set(cx + sx, 2.7, -z); dummy.updateMatrix();
      lampPoles.setMatrixAt(i * 2 + k, dummy.matrix);
      dummy.position.set(cx + sx, 5.55, -z); dummy.updateMatrix();
      lampGlobes.setMatrixAt(i * 2 + k, dummy.matrix);
    }
  });
  lampPoles.frustumCulled = false; lampGlobes.frustumCulled = false;
  group.add(freeze(lampPoles), freeze(lampGlobes));

  // Iconic Atal Pedestrian Bridge inspired kite-shaped truss spanning over the river
  const steelMat = new THREE.MeshStandardMaterial({ color: 0xdfe7ee, metalness: 0.75, roughness: 0.28 });
  const kiteColors = [0xff6b1a, 0xff2f92, 0x00d9c8, 0xffd12a];
  const ledMat = new THREE.MeshBasicMaterial({ color: 0x00f0ff });
  const ledWarmMat = new THREE.MeshBasicMaterial({ color: 0xff5fa2 });

  const buildAtalBridge = (zPos) => {
    const bridge = new THREE.Group();
    const cx = curve(zPos);
    bridge.position.set(cx + halfWidth + 76, 4.2, -zPos);

    // Deck spanning across the Sabarmati
    const deck = new THREE.Mesh(new THREE.BoxGeometry(156, 0.85, 11.5), steelMat);
    bridge.add(deck);

    // Rhombus/kite-shaped steel truss rings along the span
    for (let i = 0; i < 11; i++) {
      const bx = -70 + i * 14;
      const archLift = Math.sin((i / 10) * Math.PI) * 5.8;
      const diamond = new THREE.Mesh(
        new THREE.TorusGeometry(6.8 + archLift * 0.28, 0.34, 4, 4),
        steelMat
      );
      diamond.rotation.y = Math.PI / 2;
      diamond.position.set(bx, 4.2 + archLift * 0.35, 0);
      bridge.add(diamond);

      // Colorful Uttarayan kite-inspired tensile fabric canopy panels
      const panelMat = new THREE.MeshBasicMaterial({
        color: kiteColors[i % kiteColors.length],
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.88
      });
      const panel = new THREE.Mesh(new THREE.PlaneGeometry(11.5, 6.2), panelMat);
      panel.rotation.x = -Math.PI / 2 + (i % 2 === 0 ? 0.25 : -0.25);
      panel.position.set(bx, 9.6 + archLift * 0.35, 0);
      bridge.add(panel);
    }

    // Dynamic LED strip edges along the bridge deck
    const edgeA = new THREE.Mesh(new THREE.BoxGeometry(156, 0.35, 0.28), ledMat);
    edgeA.position.set(0, -0.2, 5.85);
    const edgeB = new THREE.Mesh(new THREE.BoxGeometry(156, 0.35, 0.28), ledWarmMat);
    edgeB.position.set(0, -0.2, -5.85);
    bridge.add(edgeA, edgeB);

    group.add(freeze(bridge));
  };
  buildAtalBridge(480);
  buildAtalBridge(1280);

  // Flower Park lush greenery & trees along the West Bank (left side)
  const treeZ = [];
  for (let d = 14; d < length + 140; d += 18) treeZ.push(d);
  const trunks = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.18, 0.28, 3.6, 7),
    new THREE.MeshStandardMaterial({ color: 0x5c4330, roughness: 0.95 }), treeZ.length);
  const crowns = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(2.5, 1),
    new THREE.MeshStandardMaterial({ color: 0x2f6b3c, roughness: 0.88, flatShading: true }), treeZ.length);
  const flowerBeds = new THREE.InstancedMesh(new THREE.BoxGeometry(4.2, 0.32, 8.5),
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8 }), treeZ.length);
  const fCol = new THREE.Color();
  const flowerPalette = [0xff6b81, 0xffd166, 0xff9f1c, 0xc77dff, 0x2ec4b6];
  treeZ.forEach((z, i) => {
    const cx = curve(z);
    const tx = cx - halfWidth - range(8.2, 13.8);
    dummy.rotation.set(0, 0, 0); dummy.scale.set(1, 1, 1);
    dummy.position.set(tx, 1.8, -z); dummy.updateMatrix();
    trunks.setMatrixAt(i, dummy.matrix);
    dummy.position.set(tx, 4.3, -z); dummy.scale.set(1.1, 0.82, 1.1); dummy.updateMatrix();
    crowns.setMatrixAt(i, dummy.matrix);
    dummy.position.set(cx - halfWidth - 7.6, 0.16, -z + 4); dummy.scale.set(1, 1, 1); dummy.updateMatrix();
    flowerBeds.setMatrixAt(i, dummy.matrix);
    flowerBeds.setColorAt(i, fCol.setHex(flowerPalette[i % flowerPalette.length]));
  });
  trunks.frustumCulled = crowns.frustumCulled = flowerBeds.frustumCulled = false;
  group.add(freeze(trunks), freeze(crowns), freeze(flowerBeds));

  // East Bank & West Bank evening skyline with warm lit windows
  const winTex = makeTex(128, 256, (g, w, h) => {
    g.fillStyle = '#141d2e';
    g.fillRect(0, 0, w, h);
    for (let y = 10; y < h - 10; y += 14) {
      for (let x = 8; x < w - 10; x += 14) {
        if (random() > 0.52) continue;
        g.fillStyle = random() > 0.25 ? 'rgba(255,214,140,0.75)' : 'rgba(130,235,255,0.68)';
        g.fillRect(x, y, 7, 7);
      }
    }
  });
  if (winTex) winTex.wrapS = winTex.wrapT = THREE.RepeatWrapping;
  const towerEntries = [];
  for (let d = -20; d < length + 200; d += 24) {
    // Ashram Road (West Bank skyline behind Flower Park)
    const hW = range(18, 56), wW = range(12, 20), dW = range(12, 18);
    towerEntries.push([curve(d) - halfWidth - 34 - range(0, 26), hW / 2 - 1, -d, wW, hW, dW]);
    // East Bank skyline across the Sabarmati
    const hE = range(16, 48), wE = range(14, 24), dE = range(14, 20);
    towerEntries.push([curve(d) + halfWidth + 168 + range(0, 34), hE / 2 - 2, -d, wE, hE, dE]);
  }
  const towers = new THREE.InstancedMesh(
    new THREE.BoxGeometry(1, 1, 1),
    new THREE.MeshBasicMaterial({ map: winTex, color: 0xe6edf5 }),
    towerEntries.length
  );
  towerEntries.forEach(([x, y, z, sx, sy, sz], i) => {
    dummy.position.set(x, y, z); dummy.rotation.set(0, 0, 0); dummy.scale.set(sx, sy, sz); dummy.updateMatrix();
    towers.setMatrixAt(i, dummy.matrix);
  });
  towers.frustumCulled = false;
  group.add(freeze(towers));

  // Overhead Gujarati/English Riverfront Welcome Gantries
  const signs = [
    { z: 110, line1: 'સાબરમતી રિવરફ્રન્ટ', line2: 'SABARMATI RIVERFRONT · AHMEDABAD' },
    { z: 430, line1: 'અટલ બ્રિજ · ATAL BRIDGE', line2: 'ફ્લાવર પાર્ક →  ઉત્તરાયણ ઝોન' },
    { z: 920, line1: 'સ્વચ્છ અમદાવાદ', line2: 'DRIVE SAFE · રિવરફ્રન્ટ ડ્રાઈવ' },
    { z: 1460, line1: 'એલિસબ્રિજ · ELLISBRIDGE', line2: 'વેસ્ટ રિવર ડ્રાઈવ ↑' }
  ];
  const boardGeo = new THREE.BoxGeometry(12.2, 2.4, 0.16);
  const gPoleGeo = new THREE.BoxGeometry(0.3, 7.6, 0.3);
  signs.forEach(({ z, line1, line2 }) => {
    if (z > length + 40) return;
    const cx = curve(z);
    for (const side of [-1, 1]) {
      const p = new THREE.Mesh(gPoleGeo, poleMat);
      p.position.set(cx + side * (halfWidth + 1.0), 3.8, -z);
      group.add(freeze(p));
    }
    const tex = makeTex(640, 136, (g, w, h) => {
      g.fillStyle = '#0f3f5c';
      g.fillRect(0, 0, w, h);
      g.strokeStyle = '#6be6ff';
      g.lineWidth = 7;
      g.strokeRect(7, 7, w - 14, h - 14);
      g.fillStyle = '#ffffff';
      g.textAlign = 'center';
      g.font = 'bold 34px "Noto Sans Gujarati", "Nirmala UI", "Shruti", system-ui, sans-serif';
      g.fillText(line1, w / 2, 56);
      g.font = '700 24px "Noto Sans Gujarati", "Nirmala UI", "Shruti", system-ui, sans-serif';
      g.fillStyle = '#ffd97a';
      g.fillText(line2, w / 2, 102);
    });
    const signMat = new THREE.MeshBasicMaterial({ map: tex });
    const frameMat = new THREE.MeshStandardMaterial({ color: 0x1d2b36, roughness: 0.6 });
    const board = new THREE.Mesh(boardGeo, [frameMat, frameMat, frameMat, frameMat, signMat, signMat]);
    board.position.set(cx, 6.95, -z);
    group.add(freeze(board));
  });

  return {
    group,
    skyDome,
    select(trackId) {
      const active = trackId === 'riverfront';
      group.visible = active;
      skyDome.visible = active;
    }
  };
}
