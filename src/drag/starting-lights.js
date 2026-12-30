export function startingLights(timeLeft,green=false) {
  const phase=green?'GREEN':timeLeft>2.55?'PRE-STAGE':timeLeft>2.1?'STAGED':'AMBER';
  return {phase,lit:[true,phase!=='PRE-STAGE',phase==='AMBER',
    phase==='AMBER' && timeLeft<=1.1,green]};
}
