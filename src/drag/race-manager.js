import {DRIVERS,GRID_OFFSETS} from './opponents.js';
import {createAiRacer,applyLaunch} from './ai-racer.js';

export const FINISH=2400;
export function sweptOverlap(x0,x1,z0,z1,halfX=1.75,halfZ=3.7) {
  let lo=0,hi=1;
  for(const [a,b,r] of [[x0,x1,halfX],[z0,z1,halfZ]]) {
    const delta=b-a;
    if(Math.abs(delta)<1e-9) {if(Math.abs(a)>=r)return false;continue;}
    const p=(-r-a)/delta,q=(r-a)/delta;
    lo=Math.max(lo,Math.min(p,q));hi=Math.min(hi,Math.max(p,q));
    if(lo>=hi)return false;
  }
  return true;
}

export function createRaceManager({length=FINISH,random=Math.random}={}) {
  let opponents=[],player,elapsed=0,simTime=0,accumulator=0,penalty=0,launched=false,comboTimer=0;
  const defaultLength=length;
  let speedLimit=null,keepLeft=false;
  return {
    // options: this race's length, a speed limit for rivals by distance, and whether they hold the left lanes.
    reset(difficulty='normal',startLane=0,options={}) {
      length=options.length??defaultLength;
      speedLimit=options.speedLimit??null;keepLeft=!!options.keepLeft;
      startLane=Number.isInteger(startLane) && startLane>=0 && startLane<4?startLane:0;
      const lanes=[0,1,2,3].filter(i=>i!==startLane);
      opponents=DRIVERS.map((d,i)=>Object.assign(createAiRacer(d,difficulty,random),{x:GRID_OFFSETS[lanes[i]],lane:lanes[i]}));
      player={name:'You',distance:0,x:GRID_OFFSETS[startLane],status:'racing',finishTime:null,reaction:null,launch:null,maxSpeed:0,nosUsed:0,bestShift:null,falseStart:false,nearMissCount:0,combo:0,nearMissBonusCredits:0};
      elapsed=simTime=accumulator=penalty=comboTimer=0;launched=false;
    },
    start(launch,falseStart=false) {
      player.launch=launch;player.falseStart=falseStart;
      penalty=falseStart?.75:0;
    },
    tryLaunch(throttle,powertrain) {
      if(launched || !throttle || elapsed<penalty || player.status!=='racing') return false;
      launched=true;player.reaction=elapsed;
      applyLaunch(powertrain,player.launch);
      return true;
    },
    advance(dt,{previousDistance=0,distance=0,x=player.x,speed=0,nos=100,shift=null}={},trafficHit=null,trafficAhead=null,trafficLaneClear=null) {
      player.x=x;
      if(comboTimer>0) {
        comboTimer=Math.max(0,comboTimer-dt);
        if(comboTimer===0) player.combo=0;
      }
      const before=elapsed;elapsed+=dt;
      accumulator+=dt;
      const step=1/120;
      while(accumulator+1e-9>=step) {
        simTime+=step;
        for(let i=0;i<opponents.length;i++) {
          const ai=opponents[i];
          if(ai.status!=='racing') continue;
          let blocked=!!trafficAhead?.(ai.distance,ai.x,ai.p.speed);
          // On a two-way road rivals keep to their own side, and get back to it as soon as they can.
          const away=keepLeft && ai.lane>1;
          const near=(x,behind,ahead)=>[player,...opponents].some(o=>o!==ai && o.status==='racing' &&
            Math.abs(o.x-x)<2 && o.distance-ai.distance>-behind && o.distance-ai.distance<ahead);
          if((blocked || away) && Math.abs(ai.x-GRID_OFFSETS[ai.lane])<.05) {
            for(const lane of away?[ai.lane-1]:[ai.lane-1,ai.lane+1]) {
              if(lane<0 || lane>=GRID_OFFSETS.length || keepLeft && lane>1 && !away) continue;
              const x=GRID_OFFSETS[lane];
              if(near(x,away?8:20,away?8:20) || trafficAhead?.(ai.distance,x,ai.p.speed) || trafficHit?.(ai.distance,x) ||
                !away && trafficLaneClear && !trafficLaneClear(ai.distance,x,ai.p.speed)) continue;
              ai.lane=lane;break;
            }
          }
          const target=GRID_OFFSETS[ai.lane];
          ai.x+=Math.max(-step*5,Math.min(step*5,target-ai.x));
          blocked=!!trafficAhead?.(ai.distance,ai.x,ai.p.speed);
          // Still over there with someone alongside: drop in behind them.
          const crowded=keepLeft && ai.lane>1 && near(GRID_OFFSETS[ai.lane-1],4,8);
          ai.step(step,simTime,length,blocked||crowded,speedLimit);
          if(ai.status==='racing' && trafficHit?.(ai.distance,ai.x,step)) ai.status='failed';
        }
        accumulator-=step;
      }
      if(player.status==='racing') {
        player.distance=distance;player.maxSpeed=Math.max(player.maxSpeed,speed);player.nosUsed=100-nos;
        if(shift==='PERFECT' || !player.bestShift && shift) player.bestShift=shift;
        if(distance>=length && previousDistance<length) {
          player.finishTime=before+dt*(length-previousDistance)/(distance-previousDistance);
          player.distance=length;player.status='finished';
        }
      }
      if(elapsed>Math.max(180,length/8)) {
        if(player.status==='racing') player.status='failed';
        for(const ai of opponents) if(ai.status==='racing') ai.status='failed';
      }
    },
    hitOpponent(d0,d1,x0,x1,dt) {
      return opponents.some((ai,i)=>ai.status==='racing' && sweptOverlap(
        x0-ai.x,x1-ai.x,d0-ai.distance,d1-ai.distance-ai.p.speed*dt
      ));
    },
    recordNearMiss(powertrain) {
      if(!player || player.status!=='racing') return null;
      player.nearMissCount=(player.nearMissCount||0)+1;
      player.combo=Math.min(4,(comboTimer>0?player.combo:0)+1);
      comboTimer=4.0;
      const creditsAdded=10*player.combo;
      player.nearMissBonusCredits=(player.nearMissBonusCredits||0)+creditsAdded;
      let nosAdded=0;
      if(powertrain && typeof powertrain.nosRemaining==='number') {
        const before=powertrain.nosRemaining;
        powertrain.nosRemaining=Math.min(100,before+12);
        nosAdded=powertrain.nosRemaining-before;
      }
      return {combo:player.combo,count:player.nearMissCount,nosAdded,creditsAdded};
    },
    failPlayer(reason='Race ended') {
      if(player.status==='racing') {player.status='failed';player.failure=reason;player.combo=0;comboTimer=0;}
    },
    get done() {return !!player && player.status!=='racing' && opponents.every(a=>a.status!=='racing');},
    get launched() {return launched;},
    get elapsed() {return elapsed;},
    get player() {return player;},
    get opponents() {return opponents;},
    standings() {
      const rows=[{...player,name:'You',isPlayer:true},...opponents.map(a=>({...a,name:a.driver.name}))];
      rows.sort((a,b)=>{
        const rank=s=>s==='finished'?0:s==='racing'?1:2;
        return rank(a.status)-rank(b.status) || (a.status==='finished'?a.finishTime-b.finishTime:b.distance-a.distance);
      });
      let position=0;
      return rows.map((row,i)=>{
        if(!i || row.status!=='finished' || rows[i-1].status!=='finished' ||
          Math.abs(row.finishTime-rows[i-1].finishTime)>1e-6) position=i+1;
        return {...row,position};
      });
    }
  };
}
