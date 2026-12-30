export function createBoostCamera() {
  let blend=0;
  return {
    reset(){blend=0;},
    update(dt,active) {
      const target=active?1:0;
      const rate=active?5:3;
      blend+=(target-blend)*(1-Math.exp(-Math.max(0,dt)*rate));
      if(blend<.001)blend=0;
      return blend;
    }
  };
}
