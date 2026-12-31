import * as THREE from 'three';

function makeGlowTexture(size, draw) {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d');
  if (g) draw(g, size);
  return new THREE.CanvasTexture(c);
}

// Reused particles, dual-layer HDR exhaust flames, shockwave ring, tight underglow, and tapered headlight cones.
export function createFeedback(scene, car) {
  const capacity=320, positions=new Float32Array(capacity*3), colors=new Float32Array(capacity*3);
  const velocity=new Float32Array(capacity*3), baseColors=new Float32Array(capacity*3);
  const life=new Float32Array(capacity), duration=new Float32Array(capacity);
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.BufferAttribute(positions,3).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute('color',new THREE.BufferAttribute(colors,3).setUsage(THREE.DynamicDrawUsage));
  const points=new THREE.Points(geo,new THREE.PointsMaterial({size:.15,vertexColors:true,transparent:true,opacity:.82,depthWrite:false,blending:THREE.AdditiveBlending}));
  points.frustumCulled=false; scene.add(points);
  let cursor=0;
  let pulseBoost=0;
  let shockTime=0,shockDur=0.38;
  let underglowEnabled=true;
  let nightBoost=false;

  const palette={smoke:new THREE.Color(0xa6a7ad),spark:new THREE.Color(0xffbe4a),
    debris:new THREE.Color(0x777e86),nitro:new THREE.Color(0x62bfff)};
  function emit(kind,x,y,z,dx,dy,dz,count=4) {
    const color=palette[kind];
    for(let n=0;n<count;n++) {
      const i=cursor++%capacity,k=i*3, spread=kind==='spark'||kind==='debris'?5:1.3;
      positions.set([x+(Math.random()-.5)*.2,y,z],k);
      velocity.set([dx+(Math.random()-.5)*spread,dy+Math.random()*spread,dz+(Math.random()-.5)*spread],k);
      life[i]=duration[i]=kind==='smoke'?.65+Math.random()*.5:.22+Math.random()*.32;
      colors.set([color.r,color.g,color.b],k);
      baseColors.set([color.r,color.g,color.b],k);
    }
  }

  // Dual-layer exhaust afterburners (colored plasma outer shell + white-hot inner core)
  const flames=[],cores=[];
  const flameMat=new THREE.MeshBasicMaterial({color:0x7ecbff,transparent:true,opacity:.82,blending:THREE.AdditiveBlending,depthWrite:false});
  const coreMat=new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.95,blending:THREE.AdditiveBlending,depthWrite:false});
  const outerGeo=new THREE.ConeGeometry(.095,1.05,12);
  const innerGeo=new THREE.ConeGeometry(.045,.58,10);
  for(const side of [-1,1]) {
    const mesh=new THREE.Mesh(outerGeo,flameMat);
    mesh.userData.kind='flame';
    mesh.rotation.x=Math.PI/2;mesh.position.set(side*.46,.28,2.58);
    car.add(mesh);flames.push(mesh);

    const core=new THREE.Mesh(innerGeo,coreMat);
    core.userData.kind='flame-core';
    core.rotation.x=Math.PI/2;core.position.set(side*.46,.28,2.42);
    car.add(core);cores.push(core);
  }

  // Tight car-shaped elliptical underglow (no oversized circular halo)
  const underTex=makeGlowTexture(128,(g,s)=>{
    const r=g.createRadialGradient(s/2,s/2,s*.04,s/2,s/2,s*.46);
    r.addColorStop(0,'rgba(255,255,255,0.92)');
    r.addColorStop(0.45,'rgba(255,255,255,0.42)');
    r.addColorStop(0.78,'rgba(255,255,255,0.10)');
    r.addColorStop(1,'rgba(255,255,255,0)');
    g.fillStyle=r;g.fillRect(0,0,s,s);
  });
  const underMat=new THREE.MeshBasicMaterial({
    color:0x00f0ff,map:underTex,transparent:true,opacity:.28,
    blending:THREE.AdditiveBlending,depthWrite:false
  });
  const underglow=new THREE.Mesh(new THREE.PlaneGeometry(2.55,4.9),underMat);
  underglow.rotation.x=-Math.PI/2;
  underglow.position.set(0,.035,0);
  car.add(underglow);

  // Soft tapered headlight ground cones
  const beamTex=makeGlowTexture(128,(g,s)=>{
    const gr=g.createLinearGradient(0,s,0,0);
    gr.addColorStop(0,'rgba(255,248,225,0.52)');
    gr.addColorStop(0.42,'rgba(205,235,255,0.18)');
    gr.addColorStop(1,'rgba(200,230,255,0)');
    g.fillStyle=gr;
    g.beginPath();
    g.moveTo(s*.40,s);g.lineTo(s*.60,s);g.lineTo(s*.92,0);g.lineTo(s*.08,0);
    g.closePath();g.fill();
  });
  const beamMat=new THREE.MeshBasicMaterial({
    color:0xeef7ff,map:beamTex,transparent:true,opacity:.10,
    blending:THREE.AdditiveBlending,depthWrite:false
  });
  for(const side of [-1,1]) {
    const beam=new THREE.Mesh(new THREE.PlaneGeometry(2.8,14.5),beamMat);
    beam.rotation.x=-Math.PI/2;
    beam.position.set(side*.62,.04,-9.1);
    car.add(beam);
  }

  // Reused optical shockwave ring for Launch / Perfect Shift / Near-Miss
  const shockMat=new THREE.MeshBasicMaterial({
    color:0x00ffaa,transparent:true,opacity:0,
    blending:THREE.AdditiveBlending,depthWrite:false
  });
  const shockRing=new THREE.Mesh(new THREE.RingGeometry(.75,1.0,28),shockMat);
  shockRing.rotation.x=-Math.PI/2;
  shockRing.position.set(0,.06,0);
  shockRing.visible=false;
  car.add(shockRing);

  function setVisuals({underglowColor,flameColor,nightBoost:nb}={}) {
    if(nb!==undefined) nightBoost=Boolean(nb);
    if(underglowColor!==undefined) {
      underglowEnabled=underglowColor!==null;
      underglow.visible=underglowEnabled;
      if(underglowEnabled) underMat.color.setHex(underglowColor);
    }
    if(flameColor!==undefined && flameColor!==null) {
      flameMat.color.setHex(flameColor);
      palette.nitro.setHex(flameColor);
    }
    beamMat.opacity=nightBoost?.40:.10;
  }

  function pulse(amount=1) {
    pulseBoost=Math.min(1.5,Math.max(pulseBoost,amount));
  }

  function triggerShockwave(color=0x00ffaa) {
    shockMat.color.setHex(color);
    shockTime=shockDur;
    shockRing.visible=true;
    shockRing.scale.setScalar(1);
    shockMat.opacity=.72;
  }

  function update(dt,nitro,shift,time) {
    pulseBoost=Math.max(0,pulseBoost-dt*2.4);
    for(let i=0;i<capacity;i++) {
      const k=i*3;
      if(life[i]>0) {
        life[i]=Math.max(0,life[i]-dt);
        for(let a=0;a<3;a++) positions[k+a]+=velocity[k+a]*dt;
        velocity[k+1]-=dt*1.8;
      }
      if(!life[i]) positions[k+1]=-1000;
      else {
        const f=Math.min(1,life[i]/duration[i]*2);
        for(let a=0;a<3;a++) colors[k+a]=baseColors[k+a]*f;
      }
    }
    geo.attributes.position.needsUpdate=true;geo.attributes.color.needsUpdate=true;

    const showFlame=Boolean(nitro||shift>0);
    const flicker=.85+.2*Math.sin(time*85);
    for(let i=0;i<flames.length;i++) {
      const f=flames[i],c=cores[i];
      f.visible=showFlame;c.visible=showFlame;
      if(showFlame) {
        f.scale.set(flicker,nitro?2.1:1.2,flicker);
        c.scale.set(flicker*.9,nitro?1.75:1.05,flicker*.9);
      }
    }

    if(underglowEnabled) {
      const base=nightBoost?.46:.20;
      const wave=.04*Math.sin(time*6);
      underMat.opacity=Math.min(.88,base+wave+(nitro?.24:0)+pulseBoost*.22);
    }

    if(shockTime>0) {
      shockTime=Math.max(0,shockTime-dt);
      const p=1-shockTime/shockDur;
      const ease=1-(1-p)*(1-p);
      shockRing.scale.setScalar(1+ease*5.5);
      shockMat.opacity=(1-p)*.68;
      if(shockTime===0) shockRing.visible=false;
    }
  }
  for(let i=0;i<capacity;i++) positions[i*3+1]=-1000;
  return {emit,update,setVisuals,pulse,triggerShockwave};
}
