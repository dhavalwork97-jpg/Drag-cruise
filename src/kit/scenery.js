import * as THREE from 'three';

// Fixed scenery is built once and toggled on track changes.
export function createScenery(scene, curve, length) {
  let seed = 8317;
  const random = () => ((seed = Math.imul(1664525, seed) + 1013904223 >>> 0) / 4294967296);
  const range = (a,b) => a + (b-a)*random();
  const neon = new THREE.Group(), desert = new THREE.Group();
  scene.add(neon, desert);
  const standard = (color, extra={}) => new THREE.MeshStandardMaterial({color, roughness:.75, ...extra});
  const box = new THREE.BoxGeometry(1,1,1);
  instancesGround(neon,0x242833);
  instancesGround(desert,0xa66c43);
  // The sky writes no depth, so the existing atmospheric pass treats it as sky.
  const nightSky=new THREE.Mesh(new THREE.SphereGeometry(1350,32,16),new THREE.ShaderMaterial({
    side:THREE.BackSide,depthWrite:false,
    vertexShader:`varying vec3 dir;
      void main(){dir=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec3 dir;
      void main(){float h=normalize(dir).y;
        vec3 horizon=vec3(.035,.045,.105);
        vec3 zenith=vec3(.003,.006,.025);
        vec3 color=mix(horizon,zenith,smoothstep(.0,.62,h));
        color+=vec3(.035,.006,.028)*exp(-abs(h-.035)*15.);
        gl_FragColor=vec4(color,1.);
      }`
  }));
  nightSky.position.z=-length/2;nightSky.renderOrder=-10;neon.add(nightSky);
  function instancesGround(parent,color) {
    const ground=new THREE.Mesh(new THREE.PlaneGeometry(700,length+600),standard(color));
    ground.rotation.x=-Math.PI/2; ground.position.set(0,-.09,-length/2);
    ground.receiveShadow=true; parent.add(ground);
  }
  function instances(parent, geometry, material, entries) {
    const mesh = new THREE.InstancedMesh(geometry, material, entries.length);
    const transform = new THREE.Object3D();
    entries.forEach(([x,y,z,sx,sy,sz,rotation=0],i) => {
      transform.position.set(x,y,z); transform.scale.set(sx,sy,sz);
      transform.rotation.set(0,rotation,0); transform.updateMatrix();
      mesh.setMatrixAt(i,transform.matrix);
    });
    mesh.receiveShadow = true; parent.add(mesh); return mesh;
  }
  // Repeating lit office floors, generated locally.
  const size=128, pixels=new Uint8Array(size*size*4);
  for(let y=0;y<size;y++) for(let x=0;x<size;x++) {
    const i=(y*size+x)*4, window=x%16>=3 && x%16<13 && y%16>=4 && y%16<12;
    const lit=window && ((Math.imul((x>>4)+11,73)^Math.imul((y>>4)+3,137))>>>0)%7!==0;
    const warm=((x>>4)+(y>>4)*3)%5===0;
    pixels.set(lit ? (warm?[255,176,86,255]:[65,180,238,255]) : [5,9,19,255],i);
  }
  const windows=new THREE.DataTexture(pixels,size,size);
  windows.colorSpace=THREE.SRGBColorSpace; windows.wrapS=windows.wrapT=THREE.RepeatWrapping;
  windows.magFilter=THREE.LinearFilter; windows.minFilter=THREE.LinearMipMapLinearFilter;
  windows.generateMipmaps=true; windows.needsUpdate=true;
  windows.repeat.set(1.5,3);
  const buildings=[], crowns=[], cyan=[], pink=[], poles=[], lamps=[], beams=[];
  for(let d=-45;d<length+200;d+=16) {
    for(const side of [-1,1]) for(let row=0;row<3;row++) {
      const x=curve(d)+side*(25+row*32+range(0,10)), z=-d+range(-5,5);
      const h=range(13,45)+row*range(9,23), w=range(8,15), depth=range(9,15);
      buildings.push([x,h/2-1,z,w,h,depth]);
      crowns.push([x,h-.3,z,w*.75,1.5,depth*.75]);
      (random()<.5?cyan:pink).push([x,h+.55,z,w*.7,.18,depth*.7]);
      if(row===0) {
        const strips=random()<.5?cyan:pink;
        // Narrow facade lighting breaks up the repeating office windows.
        strips.push([x-w*.44,h*.48,z+depth/2+.07,.12,h*.88,.12]);
        if(random()<.6) strips.push([x,h*.72,z+depth/2+.08,w*.86,.10,.12]);
      }
    }
    for(const side of [-1,1]) {
      const x=curve(d)+side*8.4;
      poles.push([x,3.2,-d,.13,6.4,.13],[x-side*.7,6.35,-d,1.5,.12,.13]);
      lamps.push([x-side*1.25,6.25,-d,.8,.13,.42]);
      (side<0?cyan:pink).push([curve(d)+side*7.15,.10,-d,.10,.15,.65]);
    }
  }
  instances(neon,box,standard(0x28334a,{map:windows,emissive:0xffffff,emissiveMap:windows,emissiveIntensity:1.6}),buildings);
  instances(neon,box,standard(0x22283a),crowns);
  // Tunnel sections leave the road and sight lines open.
  for(let d=240;d<390;d+=8) {
    const x=curve(d);
    beams.push([x-8.6,3.8,-d,1,7.6,8.3],[x+8.6,3.8,-d,1,7.6,8.3],[x,7.8,-d,18, .65,8.3]);
    cyan.push([x-7.95,6.7,-d,.13,.12,6],[x+7.95,6.7,-d,.13,.12,6]);
    pink.push([x,7.40,-d,11,.08,.22]);
    cyan.push([x,7.38,-d-3,5,.07,.16]);
  }
  instances(neon,box,standard(0x242b3a),beams);
  instances(neon,box,standard(0x333944),poles);
  const glow=(color,intensity)=>standard(color,{emissive:color,emissiveIntensity:intensity});
  instances(neon,box,glow(0x08dfff,3),cyan);
  instances(neon,box,glow(0xff1689,3),pink);
  instances(neon,box,glow(0xa9dcff,3),lamps);
  // Gantry signs use a single shared texture and material.
  const signCanvas=document.createElement('canvas'); signCanvas.width=256; signCanvas.height=96;
  const ctx=signCanvas.getContext('2d');
  ctx.fillStyle='#073a48';ctx.fillRect(0,0,256,96);
  ctx.strokeStyle='#6ff7ff';ctx.lineWidth=3;ctx.strokeRect(4,4,248,88);
  ctx.fillStyle='#b5ffff';ctx.font='bold 23px sans-serif';ctx.textAlign='center';ctx.fillText('NEON EXPRESS',128,37);
  ctx.font='bold 22px sans-serif';ctx.fillText('↓     CITY  /  04     ↓',128,72);
  const signTex=new THREE.CanvasTexture(signCanvas); signTex.colorSpace=THREE.SRGBColorSpace;
  const signMat=standard(0xffffff,{map:signTex,emissive:0xffffff,emissiveMap:signTex,emissiveIntensity:1.4,side:THREE.DoubleSide});
  const gantry=[];
  for(let d=90;d<length;d+=180) {
    const x=curve(d);
    gantry.push([x-8,3.6,-d,.22,7.2,.22],[x+8,3.6,-d,.22,7.2,.22],[x,7.1,-d,16,.22,.22]);
    const sign=new THREE.Mesh(new THREE.PlaneGeometry(4.6,1.7),signMat);
    sign.position.set(x,6.25,-d+.15); neon.add(sign);
  }
  instances(neon,box,standard(0x343848),gantry);
  // Roadside advertising uses a small set of shared, instanced sign faces.
  const adverts=[
    ['NEON DISTRICT','CITY  /  04','#53efff'],
    ['MIDNIGHT','EXPRESS  /  09','#ff4da9'],
    ['AQUA LOOP','EAST BAY  /  12','#65aaff']
  ];
  const adPositions=adverts.map(()=>[]),adPosts=[];
  for(let d=55,n=0;d<length;d+=62,n++) {
    const side=n%2?1:-1,x=curve(d)+side*12.6,z=-d;
    adPositions[n%adverts.length].push([x,3.9,z,1,1,1,-side*.27]);
    adPosts.push([x,1.7,z,.16,3.4,.16]);
  }
  instances(neon,box,standard(0x252c3b),adPosts);
  const face=new THREE.PlaneGeometry(4.3,1.65);
  adverts.forEach(([title,sub,color],i)=>{
    const canvas=document.createElement('canvas');canvas.width=512;canvas.height=192;
    const g=canvas.getContext('2d');
    g.fillStyle='#0a1326';g.fillRect(0,0,512,192);
    g.strokeStyle=color;g.lineWidth=5;g.strokeRect(5,5,502,182);
    g.fillStyle=color;g.fillRect(20,24,7,144);
    g.font='bold 43px sans-serif';g.fillText(title,42,84);
    g.font='bold 24px sans-serif';g.fillText(sub,44,137);
    const tex=new THREE.CanvasTexture(canvas);tex.colorSpace=THREE.SRGBColorSpace;
    instances(neon,face,standard(0xffffff,{map:tex,emissive:0xffffff,emissiveMap:tex,
      emissiveIntensity:1.5,side:THREE.DoubleSide}),adPositions[i]);
  });
  // Layered, tapered sandstone mesas and roadside outcrops.
  const mesaGeo=new THREE.CylinderGeometry(.66,1,1,9,4);
  const pos=mesaGeo.attributes.position;
  for(let i=0;i<pos.count;i++) {
    const x=pos.getX(i), y=pos.getY(i), z=pos.getZ(i);
    const k=1+.10*Math.sin(x*11+z*8)+.055*Math.sin(y*29+x*4);
    pos.setXYZ(i,x*k,y,z*k);
  }
  mesaGeo.computeVertexNormals();
  const rockMat=standard(0xb65432,{roughness:.95,flatShading:true});
  const mesas=[], caps=[], shards=[];
  for(let d=-40;d<length+200;d+=22) for(const side of [-1,1]) {
    const x=curve(d)+side*range(35,95), h=range(12,42), w=range(12,25);
    mesas.push([x,h/2-2,-d,w,h,w*range(.7,1.3),range(0,6)]);
    caps.push([x,h*.81-2,-d,w*.76,h*.13,w*.76]);
    for(let k=0;k<3;k++) {
      const s=range(.3,2.7);
      shards.push([curve(d)+side*range(10,25),s*.35,-d+range(-8,8),s,s*range(.5,1.5),s,range(0,6)]);
    }
  }
  instances(desert,mesaGeo,rockMat,mesas);
  instances(desert,mesaGeo,standard(0xd18753,{flatShading:true}),caps);
  instances(desert,new THREE.IcosahedronGeometry(1,1),rockMat,shards);
  const dustPos=new Float32Array(240*3);
  for(let i=0;i<240;i++) {
    const d=range(0,length);
    dustPos.set([curve(d)+(random()<.5?-1:1)*range(8,24),range(.1,2),-d],i*3);
  }
  const dustGeo=new THREE.BufferGeometry();
  dustGeo.setAttribute('position',new THREE.BufferAttribute(dustPos,3));
  const dust=new THREE.Points(dustGeo,new THREE.PointsMaterial({color:0xd59d67,size:.12,transparent:true,opacity:.32,depthWrite:false}));
  desert.add(dust);
  const originalBackground=scene.background, originalEnvironment=scene.environmentIntensity;
  function select(id) {
    neon.visible=id==='neon'; desert.visible=id==='desert';
    scene.background=id==='neon'?new THREE.Color(0x10192f):id==='desert'?new THREE.Color(0xd9a273):originalBackground;
    scene.environmentIntensity=originalEnvironment*(id==='neon'?.28:id==='desert'?.85:1);
  }
  select('sunset');
  return {select, update(time) { if(desert.visible) dust.position.x=Math.sin(time*.35)*.8; }};
}
