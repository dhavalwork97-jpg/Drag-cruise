import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {DRIVERS} from '../drag/opponents.js';

export function createGridVisuals(scene) {
  const group=new THREE.Group();scene.add(group);group.visible=false;
  const box=(x,y,z)=>new RoundedBoxGeometry(x,y,z,2,.07);
  const mesh=(geo,mat,parent,x,y,z)=>{
    const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);parent.add(m);return m;
  };
  const dark=new THREE.MeshStandardMaterial({color:0x151923,roughness:.7});
  const glass=new THREE.MeshPhysicalMaterial({color:0x253c50,metalness:.5,roughness:.12,clearcoat:1});
  const chrome=new THREE.MeshStandardMaterial({color:0xabb5bf,metalness:.85,roughness:.23});
  const tail=new THREE.MeshStandardMaterial({color:0xf43b31,emissive:0x9b1005,emissiveIntensity:1.3});
  const cars=DRIVERS.map((d,i)=>{
    const car=new THREE.Group(), wheels=[];group.add(car);
    const paint=new THREE.MeshPhysicalMaterial({color:d.color,metalness:.65,roughness:.24,clearcoat:1});
    mesh(box(1.83,.49,4.25),paint,car,0,.58,0);
    mesh(box(1.57,.55,1.85+i*.15),glass,car,0,.99,.03+i*.08);
    mesh(box(1.42,.09,1.43+i*.12),paint,car,0,1.28,.10+i*.08);
    mesh(box(1.72,.10,.18),dark,car,0,.38,2.09);
    for(const s of [-1,1]) {
      mesh(box(.43,.12,.07),tail,car,s*.59,.70,2.14);
      mesh(box(.17,.13,.24),paint,car,s*.94,.91,-.55);
      for(const z of [-1.31,1.31]) {
        const w=new THREE.Group();w.position.set(s*.83,.34,z);car.add(w);wheels.push(w);
        const tire=mesh(new THREE.CylinderGeometry(.34,.34,.24,20),dark,w,0,0,0);tire.rotation.z=Math.PI/2;
        const rim=mesh(new THREE.CylinderGeometry(.21,.21,.25,16),chrome,w,0,0,0);rim.rotation.z=Math.PI/2;
      }
    }
    if(i>0) {
      for(const s of [-.57,.57]) mesh(box(.05,.24,.09),dark,car,s,.94,1.82);
      mesh(box(1.75,.07,.32),paint,car,0,1.06,1.82);
    }
    car.userData.wheels=wheels;return car;
  });
  const steel=new THREE.MeshStandardMaterial({color:0x283142,metalness:.65,roughness:.35});
  const gantry=new THREE.Group();group.add(gantry);
  for(const s of [-1,1]) mesh(box(.25,6,.25),steel,gantry,s*6.9,3,0);
  mesh(box(14,.28,.3),steel,gantry,0,5.9,0);
  mesh(box(1.25,3.1,.32),dark,gantry,0,4.45,0);
  const lights=[0xb9ebff,0xb9ebff,0xffa421,0xffa421,0x2aff81].map((c,i)=>{
    const mat=new THREE.MeshStandardMaterial({color:c,emissive:c,emissiveIntensity:0});
    const m=mesh(new THREE.SphereGeometry(.22,16,10),mat,gantry,0,5.65-i*.58,.22);
    return m.material;
  });
  return {
    visible(value){group.visible=value;},
    // pose(d, lateral) gives {x, z, heading} on whichever road is showing.
    update(race,pose,stage,dt) {
      const start=pose(12,0);
      gantry.position.set(start.x,0,start.z);gantry.rotation.y=start.heading;
      cars.forEach((c,i)=>{
        const a=race.opponents[i],d=a.distance;
        const p=pose(d,a.x);
        c.position.set(p.x,0,p.z);
        c.rotation.y=p.heading;
        if(a.status==='racing') for(const w of c.userData.wheels) w.rotation.x+=a.p.speed*dt/.34;
      });
      lights.forEach((m,i)=>m.emissiveIntensity=stage.lit[i]?3:.03);
    }
  };
}
