import test from 'node:test';
import assert from 'node:assert/strict';
import {createBoostCamera} from '../src/kit/boost-camera.js';

test('boost camera eases in and out independently of frame rate',()=>{
  const a=createBoostCamera(),b=createBoostCamera();
  let x=0,y=0;
  for(let i=0;i<60;i++)x=a.update(1/60,true);
  for(let i=0;i<30;i++)y=b.update(1/30,true);
  assert.ok(Math.abs(x-y)<1e-8);
  assert.ok(x>.99);
  const release=a.update(.1,false);
  assert.ok(release>0 && release<x);
  a.reset();assert.equal(a.update(0,false),0);
});
