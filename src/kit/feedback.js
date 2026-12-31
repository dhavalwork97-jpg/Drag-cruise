import * as THREE from 'three';

function makeGlowTexture(size, draw) {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d');
  if (g) draw(g, size);
  return new THREE.CanvasTexture(c);
}

// Reused particles, exhaust flames, underglow, and headlight ground cones.
export function createFeedback(scene, car) {
  const capacity=320, positions=new Float32Array(capacity*3), colors=new Float32Array(capacity*3);
  const velocity=new Float32Array(capacity*3), baseColors=new Float32Array(capacity*3);
  const life=new Float32Array(capacity), duration=new Float32Array(capacity);
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.BufferAttribute(positions,3).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute('color',new THREE.BufferAttribute(colors,3).setUsage(THREE.DynamicDrawUsage));
  const points=new THREE.Points(geo,new THREE.PointsMaterial({size:.14,vertexColors:true,transparent:true,opacity:.75,depthWrite:false}));
  points.frustumCulled=false; scene.add(points);
  let cursor=0;
  let pulseBoost=0;
  let underglowEnabled=true;
  let nightBoost=false;

  const palette={smoke:new THREE.Color(0xa6a7ad),spark:new THREE.Color(0xffad37),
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

  const flames=[];
  const flameMat=new THREE.MeshBasicMaterial({color:0x7ecbff,transparent:true,opacity:.88,blending:THREE.AdditiveBlending,depthWrite:false});
  for(const side of [-1,1]) {
    const mesh=new THREE.Mesh(new THREE.ConeGeometry(.085,.95,12),flameMat);
    mesh.userData.kind='flame';
    mesh.rotation.x=Math.PI/2;mesh.position.set(side*.46,.28,2.55);car.add(mesh);flames.push(mesh);
  }

  const underTex=makeGlowTexture(128,(g,s)=>{
    const r=g.createRadialGradient(s/2,s/2,s*.08,s/2,s/2,s*.48);
    r.addColorStop(0,'rgba(255,255,255,0.95)');
    r.addColorStop(0.55,'rgba(255,255,255,0.35)');
    r.addColorStop(1,'rgba(255,255,255,0)');
    g.fillStyle=r;g.fillRect(0,0,s,s);
  });
  const underMat=new THREE.MeshBasicMaterial({
    color:0x00f0ff,map:underTex,transparent:true,opacity:.32,
    blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide
  });
  const underglow=new THREE.Mesh(new THREE.PlaneGeometry(3.2,5.8),underMat);
  underglow.rotation.x=-Math.PI/2;
  underglow.position.set(0,.035,0);
  car.add(underglow);

  const beamTex=makeGlowTexture(128,(g,s)=>{
    const gr=g.createLinearGradient(0,s,0,0);
    gr.addColorStop(0,'rgba(255,248,225,0.65)');
    gr.addColorStop(0.5,'rgba(220,240,255,0.2)');
    gr.addColorStop(1,'rgba(220,240,255,0)');
    g.fillStyle=gr;
    g.beginPath();g.moveTo(s*.36,s);g.lineTo(s*.64,s);g.lineTo(s*.98,0);g.lineTo(s*.02,0);g.closePath();g.fill();
  });
  const beamMat=new THREE.MeshBasicMaterial({
    color:0xeef7ff,map:beamTex,transparent:true,opacity:.12,
    blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide
  });
  const beams=[];
  for(const side of [-1,1]) {
    const beam=new THREE.Mesh(new THREE.PlaneGeometry(3.4,13.5),beamMat);
    beam.rotation.x=-Math.PI/2;
    beam.position.set(side*.65,.04,-8.6);
    car.add(beam);beams.push(beam);
  }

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
    beamMat.opacity=nightBoost?.46:.12;
  }

  function pulse(amount=1) {
    pulseBoost=Math.min(1.5,Math.max(pulseBoost,amount));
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
        // Fade towards the dark background as particles expire.
        const f=Math.min(1,life[i]/duration[i]*2);
        for(let a=0;a<3;a++) colors[k+a]=baseColors[k+a]*f;
      }
    }
    geo.attributes.position.needsUpdate=true;geo.attributes.color.needsUpdate=true;
    for(const f of flames) {
      f.visible=nitro||shift>0;
      f.scale.setScalar(f.visible? .85+.2*Math.sin(time*80):1);
      f.scale.y=nitro?1.95:1.15;
    }
    if(underglowEnabled) {
      const base=nightBoost?.56:.24;
      const wave=0.06*Math.sin(time*6);
      underMat.opacity=Math.min(0.95,base+wave+(nitro?.28:0)+pulseBoost*.25);
    }
  }
  for(let i=0;i<capacity;i++) positions[i*3+1]=-1000;
  return {emit,update,setVisuals,pulse};
}
