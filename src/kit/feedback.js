import * as THREE from 'three';

// Reused particles keep launch, nitrous and impact effects bounded.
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
  const flameMat=new THREE.MeshBasicMaterial({color:0x7ecbff,transparent:true,opacity:.85,blending:THREE.AdditiveBlending,depthWrite:false});
  for(const side of [-1,1]) {
    const mesh=new THREE.Mesh(new THREE.ConeGeometry(.075,.85,12),flameMat);
    mesh.rotation.x=Math.PI/2;mesh.position.set(side*.46,.28,2.55);car.add(mesh);flames.push(mesh);
  }
  function update(dt,nitro,shift,time) {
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
      f.scale.setScalar(f.visible? .8+.15*Math.sin(time*75):1);
      f.scale.y=nitro?1.7:1;
    }
  }
  for(let i=0;i<capacity;i++) positions[i*3+1]=-1000;
  return {emit,update};
}
