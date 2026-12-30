import * as THREE from 'three';

// Fixed scenery is built once and toggled on track changes.
export function createScenery(scene, curve, length) {
  let seed = 8317;
  const random = () => ((seed = Math.imul(1664525, seed) + 1013904223 >>> 0) / 4294967296);
  const range = (a,b) => a + (b-a)*random();
  const desert = new THREE.Group();
  scene.add(desert);
  const standard = (color, extra={}) => new THREE.MeshStandardMaterial({color, roughness:.75, ...extra});
  const ground=new THREE.Mesh(new THREE.PlaneGeometry(700,length+600),standard(0xa66c43));
  ground.rotation.x=-Math.PI/2;ground.position.set(0,-.09,-length/2);
  ground.receiveShadow=true;desert.add(ground);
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
  const desertBackground=new THREE.Color(0xd9a273);
  function select(id) {
    desert.visible=id==='desert';
    scene.background=desert.visible?desertBackground:originalBackground;
    scene.environmentIntensity=originalEnvironment*(desert.visible?.85:1);
  }
  select('sunset');
  return {select, update(time) { if(desert.visible) dust.position.x=Math.sin(time*.35)*.8; }};
}
