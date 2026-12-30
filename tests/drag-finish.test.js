import test from 'node:test';
import assert from 'node:assert/strict';
import {createPowertrain} from '../src/drag/powertrain.js';
import {createCountdownManager} from '../src/drag/staging.js';

test('boost works in first gear while holding throttle', () => {
  const p=createPowertrain(),normal=createPowertrain();
  p.update(.02,true,false,true);
  normal.update(.02,true,false,false);
  assert.equal(p.gear,1);
  assert.ok(p.speed>normal.speed);
  assert.ok(p.nosRemaining<100);
});

test('releasing throttle coasts and preserves NOS', () => {
  const p=createPowertrain();
  for(let i=0;i<20;i++) p.update(.02,true,false,false);
  p.shiftUp();
  for(let i=0;i<10;i++) p.update(.02,true,false,true);
  const speed=p.speed,nos=p.nosRemaining;
  for(let i=0;i<20;i++) p.update(.02,false,false,true);
  assert.ok(p.speed<speed);
  assert.equal(p.nosRemaining,nos);
});

test('braking overrides throttle and NOS', () => {
  const p=createPowertrain();
  for(let i=0;i<30;i++) p.update(.02,true,false,false);
  p.shiftUp();
  for(let i=0;i<10;i++) p.update(.02,true,false,false);
  const speed=p.speed,nos=p.nosRemaining;
  p.update(.02,true,false,true,true);
  assert.ok(p.speed<speed);
  assert.equal(p.nosRemaining,nos);
});

test('staged manual drag can use NOS and finish without an engine failure', () => {
  const p=createPowertrain(), countdown=createCountdownManager();
  for(let i=0;i<150;i++) {
    countdown.update(.02);
    p.update(.02,true,true,false);
  }
  assert.equal(countdown.isGo,true);
  assert.equal(p.speed,0);
  let distance=0, usedNos=false;
  for(let i=0;i<6000 && distance<1000 && !p.isBlown;i++) {
    const before=p.nosRemaining;
    p.update(.02,true,false,p.gear>=2);
    if(p.rpm>=7200 && p.gear<6 && p.clutchTimer<=0) p.shiftUp();
    usedNos ||= p.nosRemaining<before;
    distance+=p.speed*.02;
  }
  assert.ok(usedNos);
  assert.equal(p.isBlown,false);
  assert.ok(distance>=1000);
});
