import test from 'node:test';
import assert from 'node:assert/strict';
import {createRaceManager,sweptOverlap,FINISH} from '../src/drag/race-manager.js';
import {createTrafficManager} from '../src/drag/traffic.js';
import {createProgress} from '../src/drag/progress.js';
import {startingLights} from '../src/drag/starting-lights.js';
import {createPowertrain} from '../src/drag/powertrain.js';
import {GRID_OFFSETS,DRIVERS,DIFFICULTIES} from '../src/drag/opponents.js';
import {TRACKS} from '../src/drag/tracks.js';
import {createLaneController} from '../src/drag/lanes.js';

test('starting lights stage, count down and turn green',()=>{
  assert.deepEqual(startingLights(2.9).lit,[true,false,false,false,false]);
  assert.equal(startingLights(2.3).phase,'STAGED');
  assert.equal(startingLights(1).phase,'AMBER');
  assert.equal(startingLights(0,true).lit[4],true);
});

test('false starts delay the player and restarts clear race state',()=>{
  const r=createRaceManager({random:()=>.5}),p=createPowertrain();
  r.reset();r.start('PERFECT',true);
  assert.equal(r.tryLaunch(true,p),false);
  r.advance(.75);
  assert.equal(r.tryLaunch(true,p),true);
  assert.equal(r.player.reaction,.75);
  r.failPlayer('Collision');assert.equal(r.player.failure,'Collision');
  r.reset('easy');
  assert.equal(r.elapsed,0);assert.equal(r.launched,false);
  assert.equal(r.player.status,'racing');assert.equal(r.opponents.length,3);
});

test('all four starting positions have distinct cars and matching controls',()=>{
  const r=createRaceManager(),lanes=createLaneController(GRID_OFFSETS,0);
  for(let lane=0;lane<4;lane++) {
    r.reset('normal',lane);lanes.reset(lane);
    assert.equal(r.player.x,lanes.xOffset);
    assert.equal(new Set([r.player.x,...r.opponents.map(a=>a.x)]).size,4);
    lanes.moveLeft();lanes.moveRight();lanes.update(.02);
    assert.ok(lanes.currentLane>=0 && lanes.currentLane<4);
  }
});

test('manual player can finish against AI and reaction delay changes placement',()=>{
  function run(delay) {
    const r=createRaceManager({random:()=>.5}),p=createPowertrain();
    r.reset('hard');r.start('PERFECT');
    let d=0;
    for(let i=0;i<10000 && !r.done;i++) {
      const old=d,launched=r.tryLaunch(r.elapsed>=delay,p);
      if(r.launched && r.player.status==='racing') {
        if(p.rpm>=7350 && p.gear<6 && p.clutchTimer<=0) p.shiftUp();
        p.update(.01,true,false,true);d+=p.speed*.01;
      }
      r.advance(.01,{previousDistance:old,distance:d,speed:p.speed,nos:p.nosRemaining});
    }
    assert.ok(r.done);assert.equal(r.player.status,'finished');
    return r.standings().find(a=>a.isPlayer).position;
  }
  assert.ok(run(0)<run(8));
});

test('all drivers finish with traffic on every difficulty and track',()=>{
  for(const track of Object.keys(TRACKS)) for(const difficulty of Object.keys(DIFFICULTIES)) {
    const r=createRaceManager({random:()=>.5}),traffic=createTrafficManager(null,null,GRID_OFFSETS);
    traffic.init();r.reset(difficulty);r.start('GOOD');r.failPlayer();
    for(let i=0;i<10000 && !r.done;i++) {
      traffic.update(.02);
      r.advance(.02,{},(d,x)=>traffic.occupied(d,x),(d,x,v)=>traffic.ahead(d,x,v),(d,x,v)=>traffic.laneClear(d,x,v));
    }
    assert.ok(r.done,track+' '+difficulty);
    for(const ai of r.opponents) {
      assert.equal(ai.status,'finished',ai.driver.name+' '+difficulty);
      assert.equal(ai.distance,FINISH);assert.ok(ai.finishTime>ai.reaction);
      assert.ok(ai.p.gear>1);
    }
    assert.equal(new Set(r.opponents.map(a=>a.finishTime)).size,3);
  }
  assert.equal(DRIVERS.length,3);
});

test('crossing times determine wins, losses and simultaneous finishes',()=>{
  const r=createRaceManager({length:1000});r.reset();r.start('GOOD');
  r.opponents.forEach((a,i)=>{a.status='finished';a.finishTime=[.5,.7,1][i];a.distance=1000;});
  r.advance(1,{previousDistance:990,distance:1010,speed:20});
  assert.equal(r.player.finishTime,.5);assert.equal(r.done,true);
  assert.equal(r.standings()[0].finishTime,.5);
  r.reset();r.start('GOOD');
  r.opponents.forEach((a,i)=>{a.status='finished';a.finishTime=[.1,.2,.3][i];});
  r.advance(1,{previousDistance:990,distance:1010,speed:20});
  assert.equal(r.standings().findIndex(a=>a.isPlayer),3);
});

test('swept collision detects crossings without adjacent-lane false positives',()=>{
  assert.equal(sweptOverlap(-3,3,0,0),true);
  assert.equal(sweptOverlap(3.5,3.5,-10,10),false);
  assert.equal(sweptOverlap(0,0,-10,10),true);
  assert.equal(sweptOverlap(-3,3,10,20),false);
});

test('credits and unlocks persist separately from best times',()=>{
  const data=new Map(),storage={getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)};
  const p=createProgress(storage);
  assert.equal(p.reward({completed:true,won:true,launch:'PERFECT',clean:true}),120);
  assert.equal(p.reward({completed:false}),0);
  const restored=createProgress(storage);
  assert.equal(restored.credits,120);assert.equal(restored.races,2);
  assert.ok(restored.unlocks.includes('Circuit Contender'));
  assert.equal(data.size,1);
});

test('a skilled player can recover from last place on the extended course',()=>{
  const r=createRaceManager({random:()=>.5}),p=createPowertrain();
  r.reset('hard');r.start('PERFECT');
  let distance=0,startedLast=false;
  for(let i=0;i<12000 && !r.done;i++) {
    const previousDistance=distance;
    r.tryLaunch(r.elapsed>=1,p);
    if(r.launched && r.player.status==='racing') {
      if(!startedLast) startedLast=r.opponents.every(a=>a.distance>distance);
      if(p.rpm>=7350 && p.gear<6 && p.clutchTimer<=0) p.shiftUp();
      p.update(.01,true,false,p.gear>=4);
      distance+=p.speed*.01;
    }
    r.advance(.01,{previousDistance,distance,speed:p.speed});
  }
  assert.ok(FINISH>=2400 && startedLast);
  assert.equal(r.standings()[0].isPlayer,true);
});
