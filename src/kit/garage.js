import {readSetting,writeSetting} from './lifecycle.js';

export const PAINTS={factory:null,ice:0x32aeea,ember:0xd44721};
export function createPaintManager(materials,storage) {
  const originals=new Map([...new Set(materials)].map(m=>[m,m.color.clone()]));
  let current=readSetting(storage,'dragCruisePaint','factory',Object.keys(PAINTS));
  function select(id) {
    if(!Object.hasOwn(PAINTS,id))return false;
    current=id;
    for(const [material,original] of originals) {
      if(PAINTS[id]===null)material.color.copy(original);
      else material.color.setHex(PAINTS[id]);
    }
    writeSetting(storage,'dragCruisePaint',id);
    return true;
  }
  select(current);
  return {select,get current(){return current;}};
}
