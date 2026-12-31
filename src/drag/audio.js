/** Short synthesized race cues share one noise buffer per audio context. */
export function createDragAudio(ctx,master) {
  if(!ctx) return null;
  const noise=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*.8),ctx.sampleRate);
  const data=noise.getChannelData(0);
  for(let i=0;i<data.length;i++) data[i]=Math.random()*2-1;
  const last=new Map();
  function allowed(key,gap) {
    if(ctx.state!=='running' || ctx.currentTime-(last.get(key)??-Infinity)<gap) return false;
    last.set(key,ctx.currentTime);return true;
  }
  function tone(freq,duration,delay=0,volume=.16) {
    const start=ctx.currentTime+delay,osc=ctx.createOscillator(),gain=ctx.createGain();
    osc.type='sine';osc.frequency.value=freq;
    gain.gain.setValueAtTime(volume,start);
    gain.gain.exponentialRampToValueAtTime(.001,start+duration);
    osc.connect(gain).connect(master);
    osc.onended=()=>{osc.disconnect();gain.disconnect();};
    osc.start(start);osc.stop(start+duration);
  }
  function burst(key,gap,duration,type,from,to,volume,q) {
    if(!allowed(key,gap)) return;
    const source=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain(),now=ctx.currentTime;
    source.buffer=noise;filter.type=type;filter.Q.value=q;
    filter.frequency.setValueAtTime(from,now);
    filter.frequency.exponentialRampToValueAtTime(to,now+duration);
    gain.gain.setValueAtTime(volume,now);
    gain.gain.exponentialRampToValueAtTime(.001,now+duration);
    source.connect(filter).connect(gain).connect(master);
    source.onended=()=>{source.disconnect();filter.disconnect();gain.disconnect();};
    source.start(now);source.stop(now+duration);
  }
  return {
    playBeep(freq=440,duration=.15){if(allowed('beep',.08))tone(freq,duration);},
    playBOV(){burst('bov',.22,.35,'bandpass',2400,600,.26,1.8);},
    playCrash(){burst('crash',.8,.8,'lowpass',1100,180,.48,.7);},
    playTireSkid(){burst('skid',.25,.18,'bandpass',1200,800,.16,3.5);},
    playShift(rating='GOOD'){
      if(!allowed('shift',.08))return;
      if(rating==='PERFECT'){burst('bov',.12,.22,'bandpass',2600,720,.24,2.1);tone(780,.08,0,.15);}
      else if(rating==='EARLY'){tone(210,.09,0,.12);}
      else {burst('shiftthump',.08,.09,'lowpass',480,140,.22,1.1);}
    },
    playBoostStart(){if(allowed('boost',.35))burst('boost',.35,.28,'bandpass',600,2600,.18,1.5);},
    playNearMiss(combo=1){if(allowed('nearMiss',.14)){const base=520+Math.min(4,Math.max(1,combo))*110;tone(base,.09,0,.18);tone(base*1.25,.14,.06,.16);}},
    playFinish(won){if(allowed('finish',1)){tone(660,.16);tone(won?880:550,.28,.17);}}
  };
}
