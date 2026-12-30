import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {createFrameClock,readSetting,writeSetting} from '../src/kit/lifecycle.js';
import {createPaintManager} from '../src/kit/garage.js';
import {createDragAudio} from '../src/drag/audio.js';

test('paused and long frames do not advance the simulation by wall time',()=>{
  const clock=createFrameClock(1000);
  assert.equal(clock.tick(1016).dt,.016);
  assert.equal(clock.tick(9000,true).dt,0);
  clock.reset(10000);
  assert.equal(clock.tick(10020).dt,.02);
  assert.equal(clock.tick(15020).dt,.1);
  assert.equal(clock.tick(15000).dt,0);
});

test('settings reject invalid values and tolerate unavailable storage',()=>{
  const data=new Map([['mode','invalid']]),storage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};
  assert.equal(readSetting(storage,'mode','drag',['drag','classic']),'drag');
  assert.equal(writeSetting(storage,'mode','classic'),true);
  assert.equal(readSetting(storage,'mode','drag',['drag','classic']),'classic');
  const blocked={getItem(){throw Error();},setItem(){throw Error();}};
  assert.equal(readSetting(blocked,'mode','drag'),'drag');
  assert.equal(writeSetting(blocked,'mode','classic'),false);
});

test('garage restores factory colors and persists paint selection',()=>{
  const data=new Map(),storage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};
  const a=new THREE.MeshStandardMaterial({color:0x992211}),b=new THREE.MeshStandardMaterial({color:0x334455});
  const original=[a.color.getHex(),b.color.getHex()],paint=createPaintManager([a,b,a],storage);
  assert.equal(paint.select('ice'),true);
  assert.equal(a.color.getHex(),b.color.getHex());
  assert.equal(createPaintManager([a,b],storage).current,'ice');
  assert.equal(paint.select('__proto__'),false);
  paint.select('factory');
  assert.deepEqual([a.color.getHex(),b.color.getHex()],original);
});

test('audio cues throttle repeated bursts and disconnect finished nodes',()=>{
  const nodes=[];
  const param=()=>({value:0,setValueAtTime(){},exponentialRampToValueAtTime(){}});
  function node(){
    const n={frequency:param(),gain:{...param()},Q:param(),connect(){return this;},disconnect(){this.disconnected=true;},start(){},stop(){}};
    nodes.push(n);return n;
  }
  const ctx={state:'running',currentTime:0,sampleRate:100,
    createBuffer:(_,n)=>({getChannelData:()=>new Float32Array(n)}),
    createOscillator:node,createBufferSource:node,createBiquadFilter:node,createGain:node};
  const audio=createDragAudio(ctx,node());
  audio.playBOV();const count=nodes.length;
  audio.playBOV();assert.equal(nodes.length,count);
  const source=nodes.find(n=>n.onended);source.onended();
  assert.equal(source.disconnected,true);
  ctx.currentTime=1;audio.playFinish(true);
  assert.ok(nodes.length>count);
});
