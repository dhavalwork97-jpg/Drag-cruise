import * as THREE from 'three';
import { createLayout, SHOPS } from './layout.js';
import { ribbonAlong } from './road.js';

const FONT = '"Noto Sans Gujarati", "Nirmala UI", "Shruti", system-ui, sans-serif';
const BOARD_COLOURS = ['#9b1d20', '#14532d', '#1d3557', '#a44a00', '#5b2a86', '#0f5e6e'];

function texture(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

// A framed board: Gujarati on top, English under it.
function board(bg, lines, w = 512, h = 144, fg = '#ffffff') {
  return texture(w, h, (g) => {
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#ffffff'; g.lineWidth = 6; g.strokeRect(6, 6, w - 12, h - 12);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = fg;
    g.font = `bold ${Math.round(h * 0.36)}px ${FONT}`;
    g.fillText(lines[0], w / 2, h * 0.36, w - 34);
    g.fillStyle = '#ffe680';
    g.font = `700 ${Math.round(h * 0.2)}px ${FONT}`;
    g.fillText(lines[1], w / 2, h * 0.72, w - 34);
  });
}

function facade(floors, random) {
  return texture(128, floors * 32 + 32, (g, w, h) => {
    g.fillStyle = '#ede3d1'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h - 32; y += 32) {
      g.fillStyle = 'rgba(90,74,58,.22)'; g.fillRect(0, y, w, 3);
      for (let x = 10; x < w - 16; x += 30) {
        g.fillStyle = random() > 0.3 ? '#3b5369' : '#e8c47a';
        g.fillRect(x, y + 8, 18, 16);
        g.fillStyle = 'rgba(60,50,42,.35)'; g.fillRect(x - 2, y + 24, 22, 3);
      }
    }
    g.fillStyle = '#2d4a4e'; g.fillRect(0, h - 32, w, 32);
    g.fillStyle = '#f2b705'; g.fillRect(0, h - 34, w, 4);
  });
}

export function createCityScenery(route, streets, half = 7) {
  const group = new THREE.Group();
  const layout = createLayout(route, streets, half);
  let seed = 7;
  const random = () => ((seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296);
  const dummy = new THREE.Object3D(), colour = new THREE.Color();
  const lambert = (o) => new THREE.MeshStandardMaterial({ roughness: 0.85, ...o });
  const unit = new THREE.BoxGeometry(1, 1, 1), plane = new THREE.PlaneGeometry(1, 1);
  const pole = lambert({ color: 0x3b444d, metalness: 0.5 });

  // One InstancedMesh per geometry and material: items give position, turn and size.
  function instances(geometry, material, items, set) {
    if (!items.length) return null;
    const mesh = new THREE.InstancedMesh(geometry, material, items.length);
    items.forEach((item, i) => {
      dummy.rotation.set(0, 0, 0); dummy.scale.set(1, 1, 1);
      set(item, dummy);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    });
    mesh.computeBoundingSphere();
    group.add(mesh);
    return mesh;
  }
  const box = (items, material, set) => instances(unit, material, items, set);
  const flat = (items, material, set) => instances(plane, material, items, set);

  // Footpaths.
  const paving = lambert({ color: 0xcdbfae, roughness: 0.95 });
  for (const side of [-1, 1]) {
    const a = side * (half + 0.6), b = side * (half + 6.6);
    group.add(ribbonAlong(route, Math.min(a, b), Math.max(a, b), 0.03, paving));
  }

  // Buildings, low and tall, each tinted.
  const tints = [0xf2e4ce, 0xe8c7a3, 0xd9a78b, 0xcad6d1, 0xe6d3b3, 0xd4b59e, 0xc8d8e4];
  for (const [items, floors] of [[layout.buildings.filter((b) => !b.row), 4], [layout.buildings.filter((b) => b.row), 8]]) {
    const mesh = box(items, lambert({ map: facade(floors, random) }), (b, o) => {
      o.position.set(b.x, b.height / 2 - 0.1, b.z);
      o.rotation.y = b.heading;
      o.scale.set(b.across, b.height, b.along);
    });
    items.forEach((b, i) => mesh.setColorAt(i, colour.setHex(tints[b.tint])));
    mesh.receiveShadow = true;
  }

  // Shop boards: one texture per invented business.
  const names = Object.entries(SHOPS);
  names.forEach(([street, list], si) => list.forEach((lines, k) => {
    const map = board(BOARD_COLOURS[(si * 2 + k) % BOARD_COLOURS.length], lines);
    const material = new THREE.MeshBasicMaterial({ map, color: 0xdddddd });
    flat(layout.shops.filter((s) => s.street === street && s.shop === k), material, (s, o) => {
      o.position.set(s.x, 3.5, s.z);
      o.rotation.y = s.heading;
      o.scale.set(s.width, s.width * 0.28, 1);
    });
    const post = layout.hoardings.filter((h) => h.street === street && h.shop === k);
    const face = new THREE.MeshBasicMaterial({ map, color: 0xeeeeee, side: THREE.DoubleSide });
    flat(post, face, (h, o) => {
      o.position.set(h.x, 4.4, h.z);
      o.rotation.y = h.heading;
      o.scale.set(5.4, 1.6, 1);
    });
  }));
  box(layout.hoardings, pole, (h, o) => { o.position.set(h.x, 1.8, h.z); o.scale.set(0.2, 3.6, 0.2); });

  // Overhead street names, and arrow signs before each turn.
  function gantry(sign, map) {
    const holder = new THREE.Group();
    holder.position.set(sign.x, 0, sign.z);
    holder.rotation.y = sign.heading;
    for (const side of [-1, 1]) {
      const p = new THREE.Mesh(unit, pole);
      p.position.set(side * (half + 1.1), 3.9, 0);
      p.scale.set(0.3, 7.8, 0.3);
      holder.add(p);
    }
    const face = new THREE.Mesh(plane, new THREE.MeshBasicMaterial({ map }));
    face.position.set(0, 7, 0.17);
    face.scale.set(12, 2.6, 1);
    const back = new THREE.Mesh(unit, pole);
    back.position.set(0, 7, 0);
    back.scale.set(2 * half + 2.4, 2.7, 0.2);
    holder.add(back, face);
    group.add(holder);
  }
  for (const s of layout.nameSigns) gantry(s, board('#0c6b3d', [s.street.gu, s.street.name.toUpperCase()], 640, 140));
  for (const s of layout.turnSigns) {
    const arrow = s.dir > 0 ? '↱' : '↰', side = s.dir > 0 ? 'જમણે વળો · TURN RIGHT' : 'ડાબે વળો · TURN LEFT';
    gantry(s, board('#0b3d91', [`${arrow}  ${s.to.gu}  ${arrow}`, `${side} · ${s.to.name.toUpperCase()}`], 640, 140));
  }

  // Black-on-yellow chevrons around the outside of each turn.
  for (const dir of [-1, 1]) {
    const map = texture(128, 128, (g, w, h) => {
      g.fillStyle = '#f2b705'; g.fillRect(0, 0, w, h);
      g.translate(w / 2, h / 2); g.scale(dir, 1);
      g.fillStyle = '#181a1e';
      g.beginPath();
      for (const [x, y] of [[-34, -64], [6, -64], [46, 0], [6, 64], [-34, 64], [6, 0]]) g.lineTo(x, y);
      g.fill();
    });
    const items = layout.chevrons.filter((c) => c.dir === dir);
    flat(items, new THREE.MeshBasicMaterial({ map, side: THREE.DoubleSide }), (c, o) => {
      o.position.set(c.x, 1.55, c.z);
      o.rotation.y = c.heading;
      o.scale.set(1.5, 1.2, 1);
    });
    box(items, pole, (c, o) => { o.position.set(c.x, 0.5, c.z); o.scale.set(0.1, 1, 0.1); });
  }

  // Trees and street lamps.
  box(layout.trees, lambert({ color: 0x5c4330 }), (t, o) => { o.position.set(t.x, 1.9, t.z); o.scale.set(0.35, 3.8, 0.35); });
  instances(new THREE.IcosahedronGeometry(2.2, 1), lambert({ color: 0x3f6e33, flatShading: true }), layout.trees,
    (t, o) => { o.position.set(t.x, 4.4, t.z); o.scale.set(1, 0.85, 1); });
  box(layout.lamps, pole, (l, o) => { o.position.set(l.x, 2.9, l.z); o.scale.set(0.15, 5.8, 0.15); });
  box(layout.lamps, new THREE.MeshBasicMaterial({ color: 0xffe29a }), (l, o) => {
    o.position.set(l.x - Math.cos(l.heading) * l.side * 0.45, 5.8, l.z + Math.sin(l.heading) * l.side * 0.45);
    o.rotation.y = l.heading;
    o.scale.set(0.9, 0.16, 0.34);
  });

  return group;
}
