import {createPowertrain,GEAR_LIMITS_MS} from './powertrain.js';
import {difficultyConfig} from './opponents.js';

export function applyLaunch(powertrain,rating) {
  if(rating==='PERFECT') powertrain.speed+=4.5;
  else if(rating==='GOOD') powertrain.speed+=1.5;
  else if(rating==='BURNOUT') powertrain.speed+=.4;
  powertrain.shiftRating=rating+' LAUNCH';
  powertrain.ratingTimer=2;
}

export function createAiRacer(driver,difficulty,random=Math.random) {
  const skill=difficultyConfig(difficulty), p=createPowertrain({acceleration:driver.acceleration,topSpeed:driver.topSpeed});
  const reaction=Math.max(.06,driver.reaction+skill.reactionDelay+(random()-.5)*.08);
  const launchRpm=driver.id==='rookie'?3700+random()*3800:driver.id==='pro'?5600+random()*900:6100+random()*450;
  const launch=launchRpm>=5500 && launchRpm<=6600?'PERFECT':launchRpm>7400?'BURNOUT':launchRpm<4000?'BOG':'GOOD';
  let shiftTarget=driver.shift, launched=false, nosTime=0;
  return {
    driver,p,reaction,launch, distance:0,finishTime:null,status:'racing',maxSpeed:0,bestShift:null,nosUsed:0,
    step(dt,elapsed,length,trafficAhead=false,speedLimit=null) {
      if(this.status!=='racing' || elapsed<reaction) return;
      if(!launched) {applyLaunch(p,launch);launched=true;}
      // Held at a speed limit, a rival must not sit on the rev limiter waiting for a late shift point.
      if(p.gear<6 && p.clutchTimer<=0 && (p.rpm>=shiftTarget || speedLimit && p.rpm>=7800)) {
        const rating=p.shiftUp();
        if(rating==='PERFECT' || !this.bestShift || (rating==='GOOD' && this.bestShift!=='PERFECT')) this.bestShift=rating;
        shiftTarget=driver.shift+(random()-.5)*2*(driver.variance+skill.shiftError);
      }
      const max=speedLimit?speedLimit(this.distance):Infinity;
      // Change down after a corner so the engine pulls again.
      if(speedLimit && p.gear>1 && p.clutchTimer<=0 && p.speed<GEAR_LIMITS_MS[p.gear-1]*.7) p.shiftDown();
      const nos=p.gear>=driver.nosAt && p.speed>25 && p.speed<max-5 && nosTime<driver.nosSeconds*skill.nosScale;
      const before=p.nosRemaining;
      p.update(dt,!trafficAhead && p.speed<max,false,nos,trafficAhead);
      if(p.speed>max) p.speed=Math.max(max,p.speed-30*dt);
      if(p.nosRemaining<before) nosTime+=dt;
      this.nosUsed=100-p.nosRemaining;
      const old=this.distance;
      this.distance+=p.speed*dt;
      this.maxSpeed=Math.max(this.maxSpeed,p.speed);
      if(this.distance>=length) {
        this.finishTime=elapsed-dt+dt*(length-old)/(this.distance-old);
        this.distance=length;this.status='finished';
      } else if(p.isBlown) this.status='failed';
    }
  };
}
