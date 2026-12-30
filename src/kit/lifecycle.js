export function createFrameClock(initial=0,maxStep=.1) {
  let last=initial;
  return {
    reset(now){last=now;},
    tick(now,paused=false) {
      const raw=Math.max(0,(now-last)/1000);last=now;
      return {raw,dt:paused?0:Math.min(raw,maxStep)};
    }
  };
}

export function readSetting(storage,key,fallback,allowed) {
  try {
    const value=storage.getItem(key);
    return value!==null && (!allowed || allowed.includes(value)) ? value : fallback;
  } catch {return fallback;}
}
export function writeSetting(storage,key,value) {
  try {storage.setItem(key,value);return true;} catch {return false;}
}
