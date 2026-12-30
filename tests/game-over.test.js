import test from 'node:test';
import assert from 'node:assert/strict';
import {createResults} from '../src/drag/results.js';
import {createRaceManager} from '../src/drag/race-manager.js';

test('a crash shows Game Over and Start New Race immediately',()=>{
  const elements=new Map();
  function element(){return {textContent:'',hidden:false,dataset:{},append(){},replaceChildren(){}};}
  const panel={...element(),querySelector(s){
    if(!elements.has(s))elements.set(s,element());
    return elements.get(s);
  }};
  globalThis.document={createElement:element};
  const race=createRaceManager();race.reset();race.start('GOOD');race.failPlayer('Collision');
  const results=createResults({panel,progress:{reward:()=>0,credits:0,unlocks:['Street Driver']},
    onAgain(){},onMenu(){},onTrack(){}});
  results.show(race);
  assert.equal(panel.hidden,false);
  assert.equal(panel.querySelector('h2').textContent,'Game Over');
  assert.equal(panel.querySelector('[data-action=again]').textContent,'Start New Race');
  assert.equal(panel.querySelector('table').hidden,true);
  assert.equal(panel.querySelector('.result-summary').textContent,'DNF · Collision');
  delete globalThis.document;
});
