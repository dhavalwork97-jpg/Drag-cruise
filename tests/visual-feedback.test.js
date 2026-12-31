import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createScenery } from '../src/kit/scenery.js';
import { createFeedback } from '../src/kit/feedback.js';

test('track scenery switches without creating duplicate scene objects', () => {
  globalThis.document={createElement:()=>({getContext:()=>({
    fillRect(){},strokeRect(){},fillText(){}
  })})};
  const scene=new THREE.Scene(), sky=new THREE.Color(0xabcdef);
  scene.background=sky;scene.environmentIntensity=1;
  const scenery=createScenery(scene,d=>Math.sin(d/90)*14,1500);
  const [desert]=scene.children;
  const count=scene.children.length;
  assert.equal(desert.visible,false);
  scenery.select('neon');
  assert.equal(desert.visible,false);
  scenery.select('desert');
  assert.equal(desert.visible,true);
  scenery.update(2);
  scenery.select('sunset');
  assert.equal(scene.background,sky);assert.equal(scene.environmentIntensity,1);
  assert.equal(scene.children.length,count);
  delete globalThis.document;
});

test('feedback reuses a bounded particle buffer and toggles flames', () => {
  const scene=new THREE.Scene(), car=new THREE.Group();
  const feedback=createFeedback(scene,car);
  feedback.emit('spark',0,0,0,0,1,0,500);
  feedback.update(.016,true,0,1);
  assert.equal(scene.children.length,1);
  assert.equal(scene.children[0].geometry.attributes.position.count,320);
  const flames=car.children.filter(c=>c.userData?.kind==='flame');
  assert.equal(flames.length,2);
  assert.ok(flames.every(flame=>flame.visible));
  feedback.update(2,false,0,2);
  assert.ok(flames.every(flame=>!flame.visible));
  feedback.setVisuals({underglowColor:null,flameColor:0xb24dff,nightBoost:true});
  assert.equal(car.children.some(c=>c.visible),true);
});
