import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {sky,surface,ready,Look,Spray,rock} from './kit/look.js';
import {car as buildCar} from './kit/car.js';
import {Mirror} from './kit/steel.js';
import {createScenery} from './kit/scenery.js';
import {createAhmedabadScenery} from './kit/ahmedabad.js';
import {createRiverfrontScenery} from './kit/riverfront.js';
import {createTrails} from './kit/trails.js';
import {createFeedback} from './kit/feedback.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';

// Drag racing modules
import { createPowertrain } from './drag/powertrain.js';
import { createLaneController } from './drag/lanes.js';
import { createTrafficManager } from './drag/traffic.js';
import { createCountdownManager } from './drag/staging.js';
import { createDragAudio } from './drag/audio.js';
import { createDragHud } from './drag/hud.js';
import { TRACKS, getTrackConfig, applyTrack } from './drag/tracks.js';
import {GRID_OFFSETS} from './drag/opponents.js';
import {createRaceManager} from './drag/race-manager.js';
import {FINISH as DRAG_LEN} from './drag/race-manager.js';
import {startingLights} from './drag/starting-lights.js';
import {createProgress} from './drag/progress.js';
import {createResults} from './drag/results.js';
import {UPGRADES,UNDERGLOW_KITS,FLAME_KITS,getUpgradeCost} from './drag/garage-shop.js';
import {createGridVisuals} from './kit/race-grid.js';
import {createFrameClock,readSetting,writeSetting} from './kit/lifecycle.js';
import {createPaintManager} from './kit/garage.js';
import {createRoute} from './city/route.js';
import {createCityRoad} from './city/road.js';
import {createCityScenery} from './city/scenery.js';
import {createCorners} from './city/corners.js';
import routeData from './city/route-data.json';

const $=id=>document.getElementById(id),LEN=1500,WORLD_LEN=Math.max(LEN,DRAG_LEN),HALF=7,rnd=(a,b)=>a+Math.random()*(b-a);
const storage={getItem:k=>localStorage.getItem(k),setItem:(k,v)=>localStorage.setItem(k,v)};
// The straight tracks' bends: [period, metres]. The road shader below is built from the same numbers.
const BENDS=[[60,22],[27,-11],[140,18]];
const curve=d=>BENDS.reduce((x,[period,size])=>x+Math.sin(d/period)*size,0);
$('go').disabled=true;$('go').textContent='Building…';
const loadStage=async label=>{
  $('load-status').textContent=label;
  await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
};
await loadStage('Generating road textures…');

// Local procedural assets keep startup independent of network availability.
const A=globalThis.ASSETS={};
function canvas(w,h,f){const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'));return c}
function drawn(base,cols,rough){
  const d=canvas(512,512,g=>{g.fillStyle=base;g.fillRect(0,0,512,512);cols.forEach((col,i)=>{g.fillStyle=col;for(let n=[500,4000,9000][i];n--;){g.beginPath();g.arc(rnd(0,512),rnd(0,512),rnd(.5,[7,2.6,1.4][i]),0,7);g.fill()}})});
  const src=d.getContext('2d').getImageData(0,0,512,512).data,h=(x,y)=>src[(((y+512)%512)*512+(x+512)%512)*4]/255;
  const nor=canvas(512,512,g=>{const im=g.createImageData(512,512);for(let y=0;y<512;y++)for(let x=0;x<512;x++)im.data.set([128+(h(x-1,y)-h(x+1,y))*300,128+(h(x,y+1)-h(x,y-1))*300,255,255],(y*512+x)*4);g.putImageData(im,0,0)});
  const arm=canvas(8,8,g=>{g.fillStyle=`rgb(255,${rough},0)`;g.fillRect(0,0,8,8)});
  return{diff:d.toDataURL(),nor:nor.toDataURL(),arm:arm.toDataURL()};
}
const SKY='belfast_sunset_puresky';
async function assets(){
  const list={asphalt_02:['#55524f',['#47443f','#77726a','#34322f'],190],coast_sand_01:['#a98c60',['#97794f','#c6ab7d','#7d6845'],235],withered_grass:['#5d5a30',['#44481f','#81763f','#343a1a'],235],seaside_rock:['#6b6055',['#4d453d','#8b7f70','#383029'],215]};
  for(const[slug,spec]of Object.entries(list)){
    const t=drawn(...spec);for(const m in t)A[`${slug}_${m}`]=t[m];
  }
  if(!A[SKY]){
    const W=1024,H=512,f=new Float32Array(W*H*4),S=new THREE.Vector3(Math.cos(.24),Math.sin(.24),0),
    hs=(x,y)=>{const v=Math.sin(x*127.1+y*311.7)*43758.5;return v-Math.floor(v)},
    vn=(x,y)=>{const i=Math.floor(x),j=Math.floor(y),u=(x-i)**2*(3-2*(x-i)),v=(y-j)**2*(3-2*(y-j));return(hs(i,j)*(1-u)+hs(i+1,j)*u)*(1-v)+(hs(i,j+1)*(1-u)+hs(i+1,j+1)*u)*v};
    for(let y=0;y<H;y++)for(let x=0;x<W;x++){
      const p=(x/W-.5)*6.2832,el=(.5-y/H)*3.1416,s=Math.max(0,Math.cos(el)*Math.cos(p)*S.x+Math.sin(el)*S.y),t=Math.min(1,Math.max(0,el*1.6));
      let c=[.75-.66*t,.45-.3*t,.3+.15*t];
      const q=el+.12,cx=Math.cos(p)*2.5/q,cz=Math.sin(p)*2.5/q,n=vn(cx,cz)*.55+vn(cx*2.7,cz*2.7)*.3+vn(cx*7,cz*7)*.15,k=Math.max(0,Math.min(1,(n-.5)*3.5))*Math.min(1,Math.max(0,el*8));
      const cl=[.3+.8*s**3,.22+.4*s**3,.28+.1*s**3];c=c.map((v,i)=>v*(1-k)+cl[i]*k);
      c=c.map((v,i)=>v+[1,.6,.25][i]*s**14*.8+[60,40,20][i]*(s>.9996?1:0));
      if(el<0)c=[.12,.09,.07];
      f.set([...c,1],(y*W+x)*4);
    }
    const t=new THREE.DataTexture(f,W,H,THREE.RGBAFormat,THREE.FloatType);t.flipY=true;t.magFilter=t.minFilter=THREE.LinearFilter;t.needsUpdate=true;A[SKY]=t;
  }
}
await assets();
await loadStage('Building the highway…');

const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(65,1,.1,3000);
const mobile=matchMedia('(pointer: coarse)').matches;
const ren=new THREE.WebGLRenderer({antialias:false,powerPreference:mobile?'default':'high-performance'});
let ratio=Math.min(devicePixelRatio,mobile?.9:1.5);ren.setPixelRatio(ratio);document.body.prepend(ren.domElement);
const fit=()=>{ren.setSize(innerWidth,innerHeight);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix()};addEventListener('resize',fit);fit();
const sun=await sky(scene,SKY,{to:-Math.PI/2+.75,sunPower:2.8,shadow:45,map:mobile?1024:2048});
const add=(g,m,x=0,y=0,z=0,p=scene)=>{const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;p.add(o);return o};
const std=(color,o={})=>new THREE.MeshStandardMaterial({color,roughness:.8,...o});

function ribbon(a,b,y,m,from=-60,to=WORLD_LEN+400){
  const v=[],idx=[];let n=0;
  for(let d=from;d<=to;d+=3,n++)v.push(curve(d)+a,y,-d,curve(d)+b,y,-d);
  for(let i=0;i<n-1;i++){const k=i*2;idx.push(k,k+1,k+2,k+1,k+3,k+2)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));g.setIndex(idx);g.computeVertexNormals();
  const o=add(g,m);o.castShadow=false;return o;
}
const CX=`(vWp.x${BENDS.map(([period,size])=>`-sin(-vWp.z/${period}.)*(${size}.)`).join('')})`;
const rain={uRain:{value:0},uTime:{value:0}};
const roadMat=surface('asphalt_02',{metres:3,wet:.24,top:true,key:'road',uniforms:rain,hook:{
  pars:`uniform float uRain,uTime;
  vec2 rip(vec2 p){vec2 i=floor(p),f=fract(p)-.5-(vec2(hh(i),hh(i+7.))-.5)*.4;float a=fract(uTime*1.4+hh(i+3.)),r=length(f),e=r-a*.3;return f/max(r,.001)*sin(e*60.)*smoothstep(.07,0.,abs(e))*(1.-a);}`,
  norm:`ny.xy+=(rip(vWp.xz*3.)+rip(vWp.xz*4.3+11.))*uRain*(gWet*7.+.3);`,
  low:`.16*smoothstep(5.,6.9,abs(${CX}))+.08*smoothstep(.6,0.,abs(abs(abs(${CX})-3.2)-.9))+uRain*(vn(vWp.xz*.35+4.)-.45)*.3`,
  color:`{float a=abs(${CX});float line=step(6.45,a)*step(a,6.7)+(step(a,.09)+step(abs(a-3.5),.06))*step(fract(-vWp.z/10.),.45);
  diffuseColor.rgb*=1.-.2*smoothstep(.7,0.,abs(abs(a-3.2)-.9));
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.46,.43,.36),line*smoothstep(.15,.6,vn(vWp.xz*7.)+.3));}`}});
const straightStart=scene.children.length;
ribbon(-HALF,HALF,0,roadMat);
// Shared roadside barriers follow the highway on every track.
{
  const segments=[];
  for(let d=-48;d<WORLD_LEN+160;d+=6) for(const side of [-1,1]) segments.push([d,side]);
  const rail=new THREE.InstancedMesh(new THREE.BoxGeometry(.13,.23,6.15),std(0x777e87,{metalness:.7,roughness:.38}),segments.length);
  const post=new THREE.InstancedMesh(new THREE.BoxGeometry(.13,1,.13),std(0x505761),segments.length);
  const marker=new THREE.InstancedMesh(new THREE.BoxGeometry(.16,.12,.23),std(0xffc875,{emissive:0x6a3109,emissiveIntensity:.35}),segments.length);
  const transform=new THREE.Object3D();
  segments.forEach(([d,side],i)=>{
    const x=curve(d)+side*(HALF+2.3);
    transform.position.set(x,.72,-d);
    transform.rotation.y=-Math.atan((curve(d+3)-curve(d-3))/6);
    transform.updateMatrix();rail.setMatrixAt(i,transform.matrix);
    transform.rotation.y=0;transform.position.y=.45;
    transform.updateMatrix();post.setMatrixAt(i,transform.matrix);
    transform.position.y=.88;transform.updateMatrix();marker.setMatrixAt(i,transform.matrix);
  });
  for(const m of [rail,post,marker]) {m.receiveShadow=true;scene.add(m);}
}
const coastStart=scene.children.length;
const straightRoad=scene.children.slice(straightStart,coastStart);
ribbon(-22,-HALF,-.04,surface('withered_grass',{metres:2,top:true}));
ribbon(HALF,HALF+9,-.04,surface('coast_sand_01',{metres:3,top:true,wet:.1}));

// cliff on the land side
const cg=new THREE.PlaneGeometry(26,WORLD_LEN+460,26,Math.ceil(WORLD_LEN/2));cg.rotateX(-Math.PI/2);
const cp=cg.attributes.position;
for(let i=0;i<cp.count;i++){const x=cp.getX(i),d=-cp.getZ(i)+(WORLD_LEN+340)/2,k=Math.min(1,(13-x)/11);
  cp.setXYZ(i,curve(d)-33+x,k**.6*(9+5*Math.sin(d/37)+3*Math.sin(d/13))-.1,-d)}
cg.computeVertexNormals();rock(cg,{size:5,depth:1.8,keep:x=>1});
const cliffMesh=add(cg,surface('seaside_rock',{metres:4,tint:'#c9b7a4'}));

// far ridges (deeper sunset slate-violet for stronger golden-hour contrast)
for(const[x,h,col]of[[-130,52,0x2d3247],[-320,128,0x463d52]]){
  const g=new THREE.PlaneGeometry(3400,1,200,1),p=g.attributes.position;
  for(let i=0;i<p.count;i++){const u=p.getX(i);p.setY(i,p.getY(i)>0?h*(.55+.25*Math.sin(u/97+x)+.15*Math.sin(u/31)+.05*Math.sin(u/9)):-2)}
  const m=add(g,new THREE.MeshBasicMaterial({color:col,side:THREE.DoubleSide}),x,0,-800);m.rotation.y=Math.PI/2;m.castShadow=false;
}

// sea (rich sapphire-turquoise coastal surface)
const nt=new THREE.TextureLoader().load(drawn('#808080',['#b0b0b0','#505050','#999999'],128).nor);
nt.wrapS=nt.wrapT=THREE.RepeatWrapping;nt.repeat.set(220,400);
const sea=add(new THREE.PlaneGeometry(2200,4000),std(0x0c4a6e,{roughness:.12,metalness:.18,normalMap:nt,normalScale:new THREE.Vector2(.85,.85)}),1115,-.3,-800);
sea.rotation.x=-Math.PI/2;sea.castShadow=false;
const ft=new THREE.CanvasTexture(canvas(256,256,g=>{for(let n=1600;n--;){g.fillStyle=`rgba(235,245,250,${rnd(.25,.85)})`;g.beginPath();g.arc(rnd(60,200),rnd(0,256),rnd(1,6),0,7);g.fill()}}));
const foamGeo=()=>{const o=ribbon(HALF+7.5,HALF+10,-.02,std(0xffffff,{map:ft,transparent:true,depthWrite:false}));const uv=[],p=o.geometry.attributes.position;for(let i=0;i<p.count;i++)uv.push(i%2,-p.getZ(i)/6);o.geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));return o};
const foam=foamGeo();

// Ocean-side coastal backdrop: distant island ridges, sea stacks, lighthouses, and sailboats
{
  const dummy=new THREE.Object3D();
  // Distant mountain islands on the ocean horizon
  const islandGeo=new THREE.ConeGeometry(1,1,7,2);
  const ip=islandGeo.attributes.position;
  for(let i=0;i<ip.count;i++){
    const x=ip.getX(i),y=ip.getY(i),z=ip.getZ(i);
    const k=1+.22*Math.sin(x*5+z*7)+.12*Math.cos(y*6+x*3);
    ip.setXYZ(i,x*k,y,z*k);
  }
  islandGeo.computeVertexNormals();
  const islandMat=new THREE.MeshBasicMaterial({color:0x1b3a54});
  const islandCount=28;
  const islands=new THREE.InstancedMesh(islandGeo,islandMat,islandCount);
  for(let i=0;i<islandCount;i++){
    const z=i*(WORLD_LEN/20)-120+rnd(-45,45);
    const w=rnd(42,115),h=rnd(22,78),dep=rnd(55,140);
    dummy.position.set(curve(z)+HALF+rnd(160,360),h*.32-2,-z);
    dummy.rotation.set(0,rnd(0,6.28),0);
    dummy.scale.set(w,h,dep);
    dummy.updateMatrix();islands.setMatrixAt(i,dummy.matrix);
  }
  islands.matrixAutoUpdate=false;islands.updateMatrix();islands.frustumCulled=false;scene.add(islands);

  // Near-shore jagged sea stacks
  const stackGeo=new THREE.CylinderGeometry(.38,1,1,7,2);
  const sp2=stackGeo.attributes.position;
  for(let i=0;i<sp2.count;i++){
    const x=sp2.getX(i),y=sp2.getY(i),z=sp2.getZ(i);
    const k=1+.18*Math.sin(x*7+z*5)+.1*Math.sin(y*9);
    sp2.setXYZ(i,x*k,y,z*k);
  }
  stackGeo.computeVertexNormals();
  const stackMat=std(0x4b4a4c,{roughness:.92,flatShading:true});
  const stackCount=24;
  const stacks=new THREE.InstancedMesh(stackGeo,stackMat,stackCount);
  for(let i=0;i<stackCount;i++){
    const z=i*(WORLD_LEN/20)+30+rnd(-25,25);
    const s=rnd(4,11),h=rnd(8,26);
    dummy.position.set(curve(z)+HALF+rnd(30,90),h/2-1.5,-z);
    dummy.rotation.set(0,rnd(0,6.28),0);
    dummy.scale.set(s,h,s*rnd(.7,1.3));
    dummy.updateMatrix();stacks.setMatrixAt(i,dummy.matrix);
  }
  stacks.matrixAutoUpdate=false;stacks.updateMatrix();stacks.frustumCulled=false;scene.add(stacks);

  // Headland coastal lighthouses with warm glowing beacons
  const lhZ=[220,760,1340,1920];
  const lhTower=new THREE.InstancedMesh(new THREE.CylinderGeometry(.9,1.7,14,12),std(0xf4f1ea,{roughness:.6}),lhZ.length);
  const lhBand=new THREE.InstancedMesh(new THREE.CylinderGeometry(1.18,1.38,4.2,12),std(0xc8372d,{roughness:.55}),lhZ.length);
  const lhBeacon=new THREE.InstancedMesh(new THREE.SphereGeometry(1.05,10,8),std(0xfff3c4,{emissive:0xffdd75,emissiveIntensity:2.2}),lhZ.length);
  lhZ.forEach((z,i)=>{
    const cx=curve(z)+HALF+38;
    dummy.rotation.set(0,0,0);dummy.scale.set(1,1,1);
    dummy.position.set(cx,7,-z);dummy.updateMatrix();lhTower.setMatrixAt(i,dummy.matrix);
    dummy.position.set(cx,9.2,-z);dummy.updateMatrix();lhBand.setMatrixAt(i,dummy.matrix);
    dummy.position.set(cx,14.6,-z);dummy.updateMatrix();lhBeacon.setMatrixAt(i,dummy.matrix);
  });
  for(const m of [lhTower,lhBand,lhBeacon]){m.matrixAutoUpdate=false;m.updateMatrix();m.frustumCulled=false;scene.add(m);}

  // Distant sailboats for coastal scale
  const boatCount=14;
  const hullGeo=new THREE.BoxGeometry(1.8,.65,5.2);
  const sailGeo=new THREE.ConeGeometry(1.4,5.4,3);
  const hulls=new THREE.InstancedMesh(hullGeo,std(0xf2efe9,{roughness:.5}),boatCount);
  const sails=new THREE.InstancedMesh(sailGeo,std(0xffffff,{roughness:.7,emissive:0xffdfc2,emissiveIntensity:.18}),boatCount);
  for(let i=0;i<boatCount;i++){
    const z=rnd(60,WORLD_LEN+80),bx=curve(z)+HALF+rnd(48,145),ry=rnd(-.4,.4);
    dummy.rotation.set(0,ry,0);dummy.scale.set(1,1,1);
    dummy.position.set(bx,.15,-z);dummy.updateMatrix();hulls.setMatrixAt(i,dummy.matrix);
    dummy.position.set(bx,3.1,-z);dummy.scale.set(.3,1,1);dummy.updateMatrix();sails.setMatrixAt(i,dummy.matrix);
  }
  for(const m of [hulls,sails]){m.matrixAutoUpdate=false;m.updateMatrix();m.frustumCulled=false;scene.add(m);}
}

function scatter(g,m,count,place,shadow=true){
  const im=new THREE.InstancedMesh(g,m,count),o=new THREE.Object3D(),c=new THREE.Color();
  for(let i=0;i<count;i++){place(o,rnd(-30,WORLD_LEN+200),i);o.updateMatrix();im.setMatrixAt(i,o.matrix);im.setColorAt(i,c.setScalar(rnd(.7,1.15)))}
  im.castShadow=shadow;im.receiveShadow=true;im.frustumCulled=false;im.matrixAutoUpdate=false;im.updateMatrix();scene.add(im);return im;
}
const stone=new THREE.IcosahedronGeometry(1,2),sp=stone.attributes.position;
for(let i=0;i<sp.count;i++){const x=sp.getX(i),y=sp.getY(i),z=sp.getZ(i),k=1+.25*Math.sin(x*5+y*7)+.15*Math.sin(z*11+x*9);sp.setXYZ(i,x*k,y*k,z*k)}
stone.computeVertexNormals();
const sm=surface('seaside_rock',{metres:1.5});
scatter(stone,sm,260,(o,d)=>{const s=rnd(.2,1);o.position.set(curve(d)+HALF+rnd(6,9.5),s*.15,-d);o.scale.set(s,s*.6,s);o.rotation.set(rnd(0,3),rnd(0,6),0)});
scatter(stone,sm,900,(o,d,i)=>{const s=rnd(.03,.13);o.position.set(curve(d)+(i%2?1:-1)*(HALF+rnd(0,1.2)),s*.2,-d);o.scale.setScalar(s);o.rotation.set(rnd(0,3),rnd(0,6),0)},false);

const blades=[];for(let i=0;i<7;i++){const b=new THREE.PlaneGeometry(.055,.45,1,3),p=b.attributes.position,col=[];
  for(let j=0;j<p.count;j++){const h=p.getY(j)/.45+.5;p.setXYZ(j,p.getX(j)*(1-h*.85),h*.45,h*h*.16);col.push(.12+.5*h,.13+.42*h,.04+.14*h)}
  b.setAttribute('color',new THREE.Float32BufferAttribute(col,3));b.rotateY(i*.9);b.translate(Math.sin(i*2.4)*.09,0,Math.cos(i*2.4)*.09);blades.push(b)}
const tuft=mergeGeometries(blades);tuft.computeVertexNormals();
scatter(tuft,new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,roughness:.9}),4000,(o,d)=>{o.position.set(curve(d)-HALF-.4-Math.random()**1.6*11,0,-d);o.scale.setScalar(rnd(.6,1.6));o.rotation.y=rnd(0,6)},false);

// palms
const trunk=new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(new THREE.Vector3(),new THREE.Vector3(0,.55,0),new THREE.Vector3(.18,1,0)),24,.032,9);
const tp=trunk.attributes.position;for(let i=0;i<tp.count;i++){const k=1+(i%2)*0+.14*(Math.floor(i/10)%2);const t=tp.getY(i),cx=.18*t*t;tp.setX(i,cx+(tp.getX(i)-cx)*k);tp.setZ(i,tp.getZ(i)*k)}
const leafT=new THREE.CanvasTexture(canvas(512,128,g=>{g.lineCap='round';for(let x=8;x<500;x+=7){const r=60*Math.sin(Math.PI*x/520)+4;for(const s of[-1,1]){g.strokeStyle=`hsl(${rnd(62,88)},42%,${rnd(20,34)}%)`;g.lineWidth=rnd(3,6);g.beginPath();g.moveTo(x,64);g.quadraticCurveTo(x+14,64+s*r*.5,x+26,64+s*r);g.stroke()}}g.strokeStyle='#6d6a30';g.lineWidth=4;g.beginPath();g.moveTo(0,64);g.lineTo(505,64);g.stroke()}));
leafT.colorSpace=THREE.SRGBColorSpace;
const leaves=[];for(let i=0;i<13;i++){const l=new THREE.PlaneGeometry(3.6,1.3,10,2);l.translate(1.8,0,0);l.rotateX(-Math.PI/2);const p=l.attributes.position,lift=rnd(.1,.8);
  for(let j=0;j<p.count;j++){const x=p.getX(j);p.setY(j,x*lift-x*x*.2-Math.abs(p.getZ(j))*.3)}l.rotateY(i*2.4);l.computeVertexNormals();leaves.push(l)}
const spots=[];for(let d=10;d<WORLD_LEN+200;d+=rnd(9,20))spots.push([curve(d)-HALF-rnd(2.5,9),-d,rnd(5,9),rnd(-.8,.8)]);
scatter(trunk,std(0x6b5640,{roughness:.95}),spots.length,(o,d,i)=>{const[x,z,h,a]=spots[i];o.position.set(x,0,z);o.scale.setScalar(h);o.rotation.set(0,a,0)});
scatter(mergeGeometries(leaves),std(0xffffff,{map:leafT,alphaTest:.45,side:THREE.DoubleSide}),spots.length,(o,d,i)=>{const[x,z,h,a]=spots[i];o.position.set(x+Math.cos(a)*.18*h,h,z-Math.sin(a)*.18*h);o.scale.setScalar(rnd(.8,1.15));o.rotation.set(0,rnd(0,6),0)});
const coast=new THREE.Group();
for(const object of scene.children.slice(coastStart)) coast.add(object);
scene.add(coast);
const scenery=createScenery(scene,curve,WORLD_LEN);
const ahmedabad=createAhmedabadScenery(scene,curve,WORLD_LEN,HALF);
const riverfront=createRiverfrontScenery(scene,curve,WORLD_LEN,HALF);

// finish line markers
const finishStart=scene.children.length;
const red=std(0x6e1a12,{metalness:.4,roughness:.5});
const checks=[],boards=[];
for(const L of [DRAG_LEN, LEN]){
  for(let i=0;i<14;i++)for(let j=0;j<2;j++){
    const color=(i+j)%2?0x111111:0xbfbab0;
    checks.push([curve(L)-6.5+i,.006,-L-j,1,.012,1,color]);
    boards.push([curve(L)-6.5+i,6.3+j*.55,-L,1,.55,.12,color]);
  }
  for(const s of[-1,1])add(new THREE.CylinderGeometry(.18,.22,7.2,16),red,curve(L)+s*HALF,3.6,-L);
}
function checkerInstances(entries,shadow) {
  const mesh=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),std(0xffffff),entries.length);
  const transform=new THREE.Object3D(),color=new THREE.Color();
  entries.forEach(([x,y,z,sx,sy,sz,c],i)=>{
    transform.position.set(x,y,z);transform.scale.set(sx,sy,sz);transform.updateMatrix();
    mesh.setMatrixAt(i,transform.matrix);mesh.setColorAt(i,color.setHex(c));
  });
  mesh.castShadow=shadow;mesh.receiveShadow=true;scene.add(mesh);
}
checkerInstances(checks,false);checkerInstances(boards,true);
// Everything built on the z = -d road, hidden in City mode.
const straight=new THREE.Group();
straight.add(...straightRoad,...scene.children.slice(finishStart));
scene.add(straight);
// Ahmedabad City track: a fixed route on real streets. Game logic stays in (d, off); visuals go through the route.
const route=createRoute(routeData.points);
const cityRoad=createCityRoad(route,HALF);
cityRoad.visible=false;scene.add(cityRoad);
const streets=routeData.streets.map(st=>({...st,s:route.nearest(...routeData.points[st.point]).s}));
cityRoad.add(createCityScenery(route,streets,HALF));
const corners=createCorners(route.turns);

// player car setup
const paint=new THREE.MeshPhysicalMaterial({color:0xb51a12,metalness:.72,roughness:.24,clearcoat:1,clearcoatRoughness:.08});
const glass=new THREE.MeshPhysicalMaterial({color:0x172631,roughness:.08,metalness:.2,clearcoat:1,transparent:true,opacity:.78,side:THREE.DoubleSide});
const lamp=(c,e,i)=>std(c,{emissive:e,emissiveIntensity:i,roughness:.15});
const rear=lamp(0x220303,0xff7040,.9);
await loadStage('Preparing vehicles…');
const car=new THREE.Group(),body=buildCar({paint,glass,black:std(0x050505),chrome:std(0xcccccc,{metalness:1,roughness:.18}),rubber:std(0x0e0e0e,{roughness:.92}),rim:std(0x8e9298,{metalness:1,roughness:.3}),lampFront:lamp(0xbbbbbb,0xfff0d0,.6),lampRear:rear},{fine:1.3});
body.rotation.y=Math.PI;car.add(body);scene.add(car);
const feedback=createFeedback(scene,car);
const blob=add(new THREE.PlaneGeometry(2.8,5.4),new THREE.MeshBasicMaterial({transparent:true,depthWrite:false,map:new THREE.CanvasTexture(canvas(64,64,g=>{const r=g.createRadialGradient(32,32,8,32,32,32);r.addColorStop(0,'rgba(0,0,0,.65)');r.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=r;g.fillRect(0,0,64,64)}))}),0,.02,0,car);
blob.rotation.x=-Math.PI/2;blob.castShadow=false;

const gulls=[...Array(10)].map(()=>{const g=new THREE.Group(),m=std(0xd8d6d0,{side:THREE.DoubleSide});for(const s of[-1,1]){const w=new THREE.BufferGeometry();w.setAttribute('position',new THREE.Float32BufferAttribute([0,0,-.12,s*.75,0,.06,0,0,.14],3));w.computeVertexNormals();add(w,m,0,0,0,g)}scene.add(g);return{g,a:rnd(0,6),r:rnd(8,30),y:rnd(9,20),z:rnd(30,110)}});

// second car: Raijin S92 model (lazy-loaded in background so Red Coupe boots immediately)
const cars=[{obj:body,wheels:body.wheels,radius:.345,tails:[rear],glow:[rear.emissiveIntensity]}],shiny=[paint,glass];
const paintManager=createPaintManager([paint],storage);
function selectPaint(id) {
  if(!paintManager.select(id))return;
  document.querySelectorAll('#paint-options button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.paint===id)));
}
document.querySelectorAll('#paint-options button').forEach(b=>b.onclick=()=>selectPaint(b.dataset.paint));
selectPaint(paintManager.current);
const mirror=new Mirror(ren,scene,car,{size:mobile?32:64}).use(...new Set(shiny));
let mirrorRefresh=0;
let active=cars[0];
function choose(i){
  if(!cars[i])i=0;active=cars[i];cars.forEach(c=>c.obj.visible=c===active);
  document.querySelectorAll('#cars button').forEach((b,n)=>b.setAttribute('aria-pressed',n===i));
  try{localStorage.setItem('coastCar',i)}catch(e){}
}
document.querySelectorAll('#cars button').forEach((b,n)=>{b.onclick=()=>choose(n);b.hidden=!cars[n]});
let saved=0;try{saved=+localStorage.getItem('coastCar')||0}catch(e){}
choose(0);
if(typeof fetch==='function') {
  new GLTFLoader().loadAsync('./raijin.glb').then(gltf=>{
    const raijin=gltf.scene;
    const wheels=[],tails=new Set(),extraPaints=[];
    raijin.traverse(o=>{
      if(/^Wheel_(FL|FR|RL|RR)$/.test(o.name))wheels.push(o);
      if(o.isMesh){
        o.castShadow=!o.material.transparent;o.receiveShadow=true;
        if(/Taillight_Signature/.test(o.material.name))tails.add(o.material);
        if(/Body_Paint|Glass_Tinted|Chrome/.test(o.material.name))shiny.push(o.material);
        if(/Body_Paint/.test(o.material.name))extraPaints.push(o.material);
      }
    });
    raijin.rotation.y=Math.PI;raijin.visible=false;car.add(raijin);
    const entry={obj:raijin,wheels,radius:.32,tails:[...tails],glow:[...tails].map(m=>m.emissiveIntensity)};
    cars.push(entry);
    extraPaints.forEach(m=>{const color=paint.color.clone();m.color.copy(color);});
    const carBtns=document.querySelectorAll('#cars button');
    if(carBtns[1])carBtns[1].hidden=false;
    if(saved===1 && !started)choose(1);
    mirror.use(...new Set(shiny));mirrorRefresh=2;
  }).catch(e=>{console.warn('Raijin S92 unavailable offline:',e?.message||e);});
}

const look=new Look(ren,scene,cam,{lamp:sun,fog:.0018,fogTop:35,fogColor:'#fff',flare:.7,exposure:1.1,contrast:1.25,bloom:.12,steps:12});
ren.shadowMap.autoUpdate=false;
const trails=createTrails(scene);
const spray=new Spray(scene,{sun,color:'#b39b76',size:1.2});
await ready();

// Initialize Drag Subsystems
const progress=createProgress({getItem:k=>localStorage.getItem(k),setItem:(k,v)=>localStorage.setItem(k,v)});
const powertrain = createPowertrain(progress.getPowertrainModifiers());
const lanes = createLaneController(GRID_OFFSETS,0);
const countdown = createCountdownManager();
const trafficManager = createTrafficManager(THREE, scene,GRID_OFFSETS);
trafficManager.init(DRAG_LEN);
// Two-way traffic for the City track; it slows for turns.
const cityTraffic=createTrafficManager(THREE,scene,GRID_OFFSETS,{road:route.toWorld,twoWay:true,
  limit:(dist,dir)=>corners.limitAt(dist,{dir,speed:11,brake:5})});
cityTraffic.init(route.length);
let traffic=trafficManager;
const race=createRaceManager();
race.reset();
const grid=createGridVisuals(scene);
const results=createResults({
  panel:$('results'),progress,
  onAgain:()=>{$('results').hidden=true;$('go').click();},
  onMenu:()=>openMenu(),
  onTrack:()=>{openMenu();document.querySelector('#tracks button').focus();}
});
let difficulty='normal',falseStart=false;
let startLane=0;
let nearMissPopTimer=0,shake=0,fovBoost=0;
function applyCarVisuals() {
  const ug=UNDERGLOW_KITS[progress.equippedUnderglow]||UNDERGLOW_KITS.cyan;
  const fl=FLAME_KITS[progress.equippedFlame]||FLAME_KITS.cyan;
  feedback.setVisuals({underglowColor:ug.color,flameColor:fl.color,nightBoost:shownTrack()==='riverfront'});
}
function renderShop() {
  const upEl=$('shop-upgrades');
  if(upEl) {
    upEl.replaceChildren();
    for(const up of Object.values(UPGRADES)) {
      const lvl=progress.upgrades[up.id]||0;
      const cost=getUpgradeCost(up.id,lvl);
      const btn=document.createElement('button');
      btn.type='button';
      btn.textContent=cost===null?`${up.name} MAX`:`${up.name} L${lvl}→${lvl+1} (${cost})`;
      btn.disabled=cost===null||progress.credits<cost;
      btn.onclick=()=>{
        if(progress.buyUpgrade(up.id)){
          powertrain.setModifiers(progress.getPowertrainModifiers());
          showProgress();renderShop();
        }
      };
      upEl.append(btn);
    }
  }
  const renderCosmeticRow=(elId,kind,catalog,owned,equipped)=>{
    const el=$(elId);if(!el)return;
    el.replaceChildren();
    for(const item of Object.values(catalog)) {
      const isOwned=owned.includes(item.id);
      const btn=document.createElement('button');
      btn.type='button';
      btn.setAttribute('aria-pressed',String(equipped===item.id));
      btn.textContent=isOwned?item.name:`${item.name} (${item.cost})`;
      btn.disabled=!isOwned && progress.credits<item.cost;
      btn.onclick=()=>{
        const ok=isOwned?progress.equipCosmetic(kind,item.id):progress.buyCosmetic(kind,item.id);
        if(ok){applyCarVisuals();showProgress();renderShop();}
      };
      el.append(btn);
    }
  };
  renderCosmeticRow('underglow-options','underglow',UNDERGLOW_KITS,progress.ownedUnderglow,progress.equippedUnderglow);
  renderCosmeticRow('flame-options','flame',FLAME_KITS,progress.ownedFlames,progress.equippedFlame);
}
$('start-lane').onchange=()=>{startLane=Number($('start-lane').value);};
try{difficulty=localStorage.getItem('dragDifficulty')||'normal';}catch{}
if(!['easy','normal','hard'].includes(difficulty))difficulty='normal';
$('difficulty').value=difficulty;
$('difficulty').onchange=()=>{
  difficulty=$('difficulty').value;
  try{localStorage.setItem('dragDifficulty',difficulty);}catch{}
};
function showProgress() {
  const streak=progress.winStreak>1?' · Streak '+progress.winStreak:'';
  $('progress').textContent=progress.credits+' credits · '+progress.unlocks.at(-1)+streak+
    (progress.next?' · Next: '+progress.next.name+' at '+progress.next.credits:'');
  renderShop();
}
let lastLight='';
function showLights(stage) {
  const signature=stage.phase+String(stage.lit[3]);
  if(signature===lastLight)return;
  lastLight=signature;
  $('start-lights').hidden=false;
  $('start-lights').querySelector('.tree-phase').textContent=stage.phase;
  $('start-lights').querySelectorAll('.tree-lamps i').forEach((el,i)=>el.classList.toggle('on',stage.lit[i]));
  $('launch-now').hidden=stage.phase==='GREEN';
}
$('launch-now').onclick=()=>{if(raceState==='COUNTDOWN') falseStart=true;};
const dragHud = createDragHud($('drag-hud'));
if (dragHud) dragHud.resize();
window.addEventListener('resize', () => { if (dragHud) dragHud.resize(); });

// Environment and Mode settings
let gameMode = 'drag'; // 'race' | 'drag'
let currentTrack = 'ahmedabad';
let raceState = 'WAITING'; // 'WAITING' | 'COUNTDOWN' | 'RACING' | 'FINISHED' | 'BLOWN' | 'TOTALED'

gameMode=readSetting(storage,'coastMode','drag',['classic','drag','city','race']);
currentTrack=readSetting(storage,'coastTrack','ahmedabad',['city','ahmedabad','riverfront','desert']);
// Saved settings from before: "city" was a mode, and "classic" (Cruise) is now Race.
if(gameMode==='city') currentTrack='city';
if(gameMode!=='drag') gameMode='race';

const isCity = () => currentTrack==='city';
// The City track uses the Ahmedabad sky and lighting.
const shownTrack = () => isCity() ? 'ahmedabad' : currentTrack;
const raceLength = () => isCity() ? route.length : (gameMode==='drag' ? DRAG_LEN : LEN);
// Where distance d, `lateral` m right of centre, is in the world on the current track.
const pose = (dist, lateral) => isCity() ? route.toWorld(dist, lateral)
  : { x: curve(dist) + lateral, z: -dist, heading: -Math.atan((curve(dist + 2) - curve(dist)) / 2) };
// Race keeps the old Cruise best-time keys.
const bestKey = () => `coastBest_${gameMode==='race'?'classic':gameMode}_${currentTrack}`;
const getBest = () => {
  const value=Number(readSetting(storage,bestKey(),'0'));
  return Number.isFinite(value) && value>0?value:0;
};
const updateBestDisplay = () => {
  const b = getBest();
  $('best-time').textContent = 'Best: ' + (b ? b.toFixed(2) + ' s' : '--') + (isCity() ? ' · ' + (route.length/1000).toFixed(1) + ' km, ' + route.turns.length + ' turns' : '');
};

function setMode(mode) {
  gameMode = mode;
  try { localStorage.setItem('coastMode', mode); } catch(e){}
  document.querySelectorAll('#modes button').forEach(b => b.classList.toggle('active', b.dataset.mode === mode));

  const isDrag = mode === 'drag';
  $('drag-hud').style.display = isDrag ? 'block' : 'none';
  $('hud').style.display = 'flex';
  $('speed').style.display = isDrag ? 'none' : 'block';
  $('left').style.display = isDrag ? 'none' : 'block';
  $('time').style.display = 'block';
  $('btn-nos').style.display = isDrag ? 'block' : 'none';
  $('btn-stage').style.display = 'none';
  $('btn-brake').style.display = isDrag ? 'block' : 'none';
  $('difficulty-section').hidden=false;
  showProgress();

  if (isDrag) {
    $('instructions').innerHTML = '<b>W / Up:</b> Gas &bull; <b>S / Down:</b> Brake<br><b>A/D / Left/Right:</b> Steer &bull; <b>Shift / Ctrl:</b> Gears<br><b>Hold Space:</b> Boost<br><span style="color:#009966;font-weight:700;">Hold gas to stage RPM. Launch on green.</span>';
    $('btn-up').textContent = '▲ SHIFT'; $('btn-up').dataset.k = 'Shift';
    $('btn-down').textContent = '▼ CTRL'; $('btn-down').dataset.k = 'Control';
  } else {
    $('instructions').innerHTML = '<b>W / Up:</b> Gas &bull; <b>S / Down:</b> Brake<br><b>A/D / Left/Right:</b> Steer &bull; Touch supported';
    $('btn-up').textContent = '▲'; $('btn-up').dataset.k = 'ArrowUp';
    $('btn-down').textContent = '▼'; $('btn-down').dataset.k = 'ArrowDown';
  }
  updateBestDisplay();
}

function switchTrack(trackId) {
  currentTrack = trackId;
  try { localStorage.setItem('coastTrack', trackId); } catch(e){}
  document.querySelectorAll('#tracks button').forEach(b => b.classList.toggle('active', b.dataset.track === trackId));
  const city=isCity(), shown=shownTrack();
  trafficManager.setVisible(false);cityTraffic.setVisible(false);
  traffic=city?cityTraffic:trafficManager;
  $('city-credit').hidden=$('city-street').hidden=!city;
  $('turn-cue').hidden=true;
  document.body.classList.toggle('city',city);
  applyTrack(shown, { sun, look, roadMat, seaMesh: sea, cliffMesh, gulls, trafficManager });
  if(quality==='low') look.o.bloom=0;
  const isDusk=shown==='riverfront';
  scene.environmentIntensity=isDusk?0.45:1;
  look.o.flare=isDusk?0:(shown==='desert'?0.5:0.7);
  sun.visible=!isDusk;
  applyCarVisuals();
  coast.visible=shown==='sunset';
  straight.visible=!city;cityRoad.visible=city;
  scenery.select(shown);
  ahmedabad.select(city?'city':shown);
  riverfront.select(shown);
  look.u.uHeat.value=shown==='desert'?1:0;
  look.prev=null;
  mirrorRefresh=6;ren.shadowMap.needsUpdate=true;
  updateBestDisplay();
}

let quality=readSetting(storage,'dragCruiseQuality',mobile?'low':'med',['low','med','high']);
function applyQuality(q) {
  quality=q;
  writeSetting(storage,'dragCruiseQuality',q);
  document.querySelectorAll('#quality-options button').forEach(b=>b.classList.toggle('active',b.dataset.quality===q));
  const targetRatio=q==='low'?Math.min(devicePixelRatio,0.85):q==='med'?Math.min(devicePixelRatio,mobile?0.9:1.25):Math.min(devicePixelRatio,1.5);
  ratio=targetRatio;ren.setPixelRatio(ratio);fit();
  look.o.ao=q==='low'?0:q==='med'?0.65:1;
  look.o.steps=q==='low'?6:q==='med'?8:12;
  const trackCfg=getTrackConfig(shownTrack());
  look.o.bloom=q==='low'?0:trackCfg.lighting.bloom;
}
document.querySelectorAll('#quality-options button').forEach(b=>b.onclick=()=>applyQuality(b.dataset.quality));
applyQuality(quality);
document.querySelectorAll('#modes button').forEach(b => b.onclick = () => {setMode(b.dataset.mode);switchTrack(currentTrack);});
document.querySelectorAll('#tracks button').forEach(b => b.onclick = () => switchTrack(b.dataset.track));
setMode(gameMode);
switchTrack(currentTrack);

// Sound synthesizer
let au,master,eg,filt,wg,surf,oscs=[],dragAudio=null;
let paused=false,muted=readSetting(storage,'dragCruiseMuted','false')==='true';
function syncAudio() {
  if(master && au) master.gain.setTargetAtTime(muted||paused||!started||document.hidden?0:.5,au.currentTime,.035);
  $('audio-toggle').textContent=muted?'Sound off':'Sound on';
  $('audio-toggle').setAttribute('aria-pressed',String(muted));
  $('audio-toggle').setAttribute('aria-label',muted?'Enable sound':'Mute sound');
}
$('audio-toggle').onclick=()=>{
  muted=!muted;writeSetting(storage,'dragCruiseMuted',String(muted));
  if(!muted && au?.state==='suspended') au.resume().catch(()=>{});
  syncAudio();
};
syncAudio();
function sound(){
  if(au){au.resume().catch(()=>{});return}
  const Audio=window.AudioContext||window.webkitAudioContext;
  if(!Audio)return;
  try {
  au=new Audio();
  master=au.createGain();master.gain.value=0;master.connect(au.destination);
  filt=au.createBiquadFilter();eg=au.createGain();eg.gain.value=0;filt.connect(eg).connect(master);
  for(const k of[1,1.012,.5,.503]){const o=au.createOscillator();o.type='sawtooth';o.connect(filt);o.start();oscs.push([o,k])}
  const b=au.createBuffer(1,au.sampleRate*3,au.sampleRate),c=b.getChannelData(0);for(let i=c.length;i--;)c[i]=Math.random()*2-1;
  const noise=f=>{const s=au.createBufferSource();s.buffer=b;s.loop=true;const l=au.createBiquadFilter();l.type='bandpass';l.frequency.value=f;l.Q.value=.6;const g=au.createGain();g.gain.value=0;s.connect(l).connect(g).connect(master);s.start();return g};
  wg=noise(600);surf=noise(350);
  dragAudio = createDragAudio(au, master);
  au.resume().catch(()=>{});
  } catch(error) { console.warn('Audio unavailable',error);au=null;master=null; }
}

const keys={};
const controlKey=key=>({w:'ArrowUp',a:'ArrowLeft',s:'ArrowDown',d:'ArrowRight'}[key.toLowerCase()] || key);
addEventListener('keydown',e=>{
  if(!started || paused || raceState==='RESULTS' || gameMode!=='drag' && !racing) return;
  const key=controlKey(e.key);
  if(e.key==='Enter' && raceState==='COUNTDOWN') {
    e.preventDefault();falseStart=true;return;
  }
  if(e.repeat && gameMode==='drag' && ['Shift','Control'].includes(e.key)) return;
  if (['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Shift','Control',' '].includes(key)) {
    if (e.key !== 'F5' && e.key !== 'F12') e.preventDefault();
  }

  if (gameMode === 'drag' && raceState === 'RACING') {
    if (e.key === 'Shift') {
      const rating = shiftUp();
      if (rating) {
        for (const s of [-0.6, 0.6]) spray.emit({x: car.position.x+s, y: 0.1, z: car.position.z+1.6}, {x:0, y:0, z: -8}, 0.8);
      }
      return;
    }
    if (e.key === 'Control') {
      powertrain.shiftDown();
      return;
    }
  }

  keys[key] = true;
});

addEventListener('keyup',e=>keys[controlKey(e.key)]=false);
addEventListener('blur',()=>{for(const k in keys)keys[k]=false});

// Touch pad setup
document.querySelectorAll('#pad button').forEach(b=>{
  b.onpointerdown=e=>{
    e.preventDefault();
    b.setPointerCapture(e.pointerId);
    b.classList.add('pressed');
    const k = b.dataset.k;

    if (gameMode === 'drag' && raceState === 'RACING') {
      if (k === 'Shift') {
        shiftUp();
        return;
      }
      if (k === 'Control') {
        powertrain.shiftDown();
        return;
      }
    }

    keys[k] = true;
  };
  b.onpointerup=b.onpointercancel=b.onlostpointercapture=()=>{
    keys[b.dataset.k]=false;b.classList.remove('pressed');
  };
});

let d=0,off=0,v=0,t=0,racing=false,started=false,clock=0,lean=0,pitch=0,frames=0,slow=0;
let previousSpeed=0,shiftPulse=0,impact=0,mirrorClock=0,lastSharp=null,lastFov=0,cruiseSteer=0,cruiseLatVel=0;
let greenLeft=0,shadowClock=0,hudClock=0,audioClock=0,lastRender=0,contextLost=false;
const shiftRatings=new Set(['EARLY','GOOD','PERFECT','LATE']);
const trafficHit=(dist,x)=>traffic.occupied(dist,x);
const trafficAhead=(dist,x,speed)=>traffic.ahead(dist,x,speed);
// Rivals brake for City turns. In Race mode they also top out near the player's 58 m/s.
const RIVAL_PACE={easy:.88,normal:.94,hard:.99};
function raceOptions() {
  const pace=RIVAL_PACE[difficulty]??RIVAL_PACE.normal, city=isCity(), capped=gameMode==='race';
  const speedLimit=city||capped ? dist=>Math.min(capped?58*pace:Infinity, city?corners.limitAt(dist)*pace:Infinity) : null;
  return {length:raceLength(),speedLimit,keepLeft:city};
}
const telemetry={previousDistance:0,distance:0,x:0,speed:0,nos:100,shift:null};
function openMenu() {
  const rs=$('race-strip');if(rs)rs.style.display='none';
  racing=false;started=false;raceState='WAITING';d=off=v=t=previousSpeed=cruiseSteer=cruiseLatVel=0;
  greenLeft=0;
  paused=false;document.body.classList.remove('playing','paused');
  $('pause-panel').hidden=true;syncAudio();
  for(const key in keys) keys[key]=false;
  traffic.setVisible(false);$('turn-cue').hidden=true;
  grid.visible(false);results.reset();$('start-lights').hidden=true;
  $('countdown-banner').style.display='none';
  $('btn-stage').style.display='none';
  $('race-menu').style.display='none';
  $('menu-title').textContent='Drag Cruise';
  $('menu-title').style.color='';
  $('go').textContent='Start Race';
  $('msg').style.display='';
  setMode(gameMode);
}
function pauseRace(reason='Race paused by you.') {
  if(!started || paused || raceState==='RESULTS' || gameMode!=='drag' && !racing) return;
  paused=true;
  for(const k in keys) keys[k]=false;
  document.querySelectorAll('#pad .pressed').forEach(b=>b.classList.remove('pressed'));
  document.body.classList.add('paused');
  $('pause-reason').textContent=reason;$('pause-panel').hidden=false;syncAudio();
}
function resumeRace() {
  if(!paused || document.hidden)return;
  paused=false;document.body.classList.remove('paused');
  $('pause-panel').hidden=true;frameClock.reset(performance.now());look.prev=null;
  if(au?.state==='suspended') au.resume().catch(()=>{});
  syncAudio();
}
$('race-menu').textContent='Pause · Esc';
$('race-menu').onclick=()=>pauseRace();
$('resume-race').onclick=resumeRace;
$('quit-race').onclick=openMenu;
addEventListener('keydown',e=>{
  if(e.key==='Escape' && started) {e.preventDefault();paused?resumeRace():pauseRace();}
});
document.addEventListener('visibilitychange',()=>{
  if(document.hidden) {pauseRace('The game was paused while this tab was away.');syncAudio();}
});
addEventListener('pageshow',e=>{if(e.persisted) pauseRace('Welcome back. Resume when ready.');});
const wheelBases=new WeakMap();
for(const c of cars) for(const w of c.wheels) wheelBases.set(w,w.rotation.y);
function shiftUp() {
  const rating=powertrain.shiftUp();
  if(rating && dragAudio) dragAudio.playShift(rating);
  if(rating==='PERFECT') {
    shiftPulse=.26;
    feedback.triggerShockwave(0x00ffaa);
    feedback.emit('spark',car.position.x,.3,car.position.z+2.2,0,.8,v*.2,12);
    shake=Math.max(shake,.2);
  }
  return rating;
}

// Throttle, brake and steering shared by Cruise and City.
function cruiseDrive(dt, steerInput, grass) {
  const steerRate = steerInput !== 0 ? 7.5 : 10.5;
  cruiseSteer += (steerInput - cruiseSteer) * (1 - Math.exp(-dt * steerRate));

  // Progressive torque curve + quadratic aero drag + off-road rolling resistance
  const aero = 0.0018 * v * v;
  const offRoadDrag = grass ? 7.5 + v * 0.45 : 0;
  const speedFactor = Math.max(0.38, 1 - v / 74);
  if (keys.ArrowUp) {
    v += (25 * speedFactor - aero - offRoadDrag) * dt;
  } else if (keys.ArrowDown) {
    v -= (42 + aero * 1.6 + offRoadDrag) * dt;
  } else {
    v -= (4.8 + aero * 2.0 + offRoadDrag) * dt;
  }
  v = Math.max(0, Math.min(v, 58));

  // Speed-sensitive lateral grip & curve drift
  const grip = grass ? 0.52 : 1.0;
  const speedTurn = Math.min(1, v / 14) * (1 - Math.max(0, v - 36) / 90);
  const targetLatVel = cruiseSteer * 11.8 * speedTurn * grip;
  cruiseLatVel += (targetLatVel - cruiseLatVel) * (1 - Math.exp(-dt * (grass ? 5.5 : 9.0)));
  off += cruiseLatVel * dt;
  off = Math.max(-HALF - 1.5, Math.min(HALF + 1.5, off));
}

// A point `lat` m right of and `back` m behind the car, on whichever road is showing.
function around(lat, back) {
  return pose(d - back, off + lat);
}
// The same two directions as a velocity.
function drift(lat, back) {
  const h = isCity() ? route.toWorld(d).heading : 0, c = Math.cos(h), s = Math.sin(h);
  return { x: c * lat + s * back, z: -s * lat + c * back };
}

// City track: a turn taken too fast pushes the car wide, and the barriers hold it on the road.
// Takes and returns the lateral position and speed.
let wallContact = false;
function cityLimits(dt, lateral, speed) {
  const wide = corners.push(dt, d, speed);
  if (wide) { lateral += wide.drift; speed = Math.max(wide.vc, speed - wide.scrub); }
  const limit = HALF - .8;
  if (Math.abs(lateral) <= limit) {
    if (Math.abs(lateral) < limit - .15) wallContact = false;
    return { lateral, speed };
  }
  const side = Math.sign(lateral);
  lateral = side * limit;
  if (!wallContact && (side * cruiseLatVel > 2 || wide)) {
    // A real hit: bounce off the barrier and lose speed.
    cruiseLatVel = -side * Math.max(1.5, Math.abs(cruiseLatVel) * .35);
    speed = Math.max(Math.min(speed, 4), speed * .86);
    impact = Math.max(impact, .24);
    shake = Math.max(shake, .26);
    const p = pose(d, lateral + side * .9), w = drift(-side * 2.2, speed * .3);
    feedback.emit('spark', p.x, .4, p.z, w.x, 1.4, w.z, 16);
    if (dragAudio) dragAudio.playTireSkid();
  } else {
    // Scraping along it.
    if (side * cruiseLatVel > 0) cruiseLatVel = 0;
    speed = Math.max(Math.min(speed, 4), speed - (6 + (wide ? (speed - wide.vc) * 1.5 : 0)) * dt);
  }
  wallContact = true;
  return { lateral, speed };
}

// Street name and turn warning on the City track.
function cityHud() {
  const street = streets.findLast(st => st.s <= d) || streets[0];
  const label = street.name + ' · ' + street.gu;
  if ($('city-street').textContent !== label) $('city-street').textContent = label;
  const cue = $('turn-cue'), next = racing && corners.warning(d, v);
  cue.hidden = !next;
  if (!next) return;
  const text = (next.dir > 0 ? '↱ Right' : '↰ Left') + (next.distance ? ' in ' + Math.round(next.distance / 10) * 10 + ' m' : ' now') +
    ' · ' + next.kmh + ' km/h' + (next.brake ? ' · BRAKE' : '');
  if (cue.textContent !== text) cue.textContent = text;
  cue.classList.toggle('brake', next.brake);
}

function engineSound() {
  if (!au) return;
  const gear = Math.min(4, v / 11.5 | 0);
  const rpm = 1100 + 4200 * (v / 11.5 - gear * .75) / 1.75 + (gear ? 0 : 300);
  const f = rpm / 60 * 2;
  for (const [o, k] of oscs) o.frequency.value = f * k;
  filt.frequency.value = keys.ArrowUp ? 1600 : 450;
  eg.gain.value = racing ? (keys.ArrowUp ? .09 : .05) : 0;
  wg.gain.value = (v / 55) ** 2 * .5;
  surf.gain.value = racing ? .04 + .09 * Math.max(0, Math.sin(clock * .8)) : 0;
}

$('go').onclick=()=>{
  sound();
  d=0;off=0;v=0;t=0;
  previousSpeed=0;impact=shiftPulse=0;cruiseSteer=cruiseLatVel=0;fovBoost=shake=nearMissPopTimer=0;
  wallContact=false;
  greenLeft=0;
  const pop=$('near-miss-pop');if(pop)pop.classList.remove('show');
  started=true;
  document.body.classList.toggle('dragging',gameMode==='drag');
  paused=false;document.body.classList.add('playing');document.body.classList.remove('paused');
  syncAudio();frameClock.reset(performance.now());lastLight='';
  results.reset();falseStart=false;
  $('race-menu').style.display='block';
  look.prev=null;
  $('msg').style.display='none';
  $('go').blur();

  if (gameMode === 'drag') {
    racing = false;
    raceState = 'COUNTDOWN';
    powertrain.reset();
    race.reset(difficulty,startLane,raceOptions());grid.visible(true);
    lanes.reset(startLane);
    off = lanes.xOffset; lean = 0;
    const startAt = pose(0, off);
    car.position.set(startAt.x, 0, startAt.z);
    cam.fov = 65; lastFov = 65; cam.updateProjectionMatrix();
    countdown.reset();
    traffic.reset();
    traffic.setVisible(true);
    traffic.update(0,curve);
    countdown.onBeep = freq => { if (dragAudio) dragAudio.playBeep(freq); };
    showLights(startingLights(countdown.timeLeft, false));
    $('countdown-banner').textContent = countdown.getCountDisplay();
    $('countdown-banner').style.display = 'block';
    $('btn-stage').textContent='REV';
    $('btn-stage').setAttribute('aria-label','Hold throttle to stage');
    $('btn-stage').style.display = 'block';
  } else {
    grid.visible(true);
    race.reset(difficulty, startLane, raceOptions());
    race.start('GOOD', false);
    racing = true;
    raceState = 'RACING';
    off = GRID_OFFSETS[startLane]; lean = 0;
    const startAt = pose(0, off);
    car.position.set(startAt.x, 0, startAt.z);
    cam.fov = 65; lastFov = 65; cam.updateProjectionMatrix();
    const showTraffic = isCity() || currentTrack === 'ahmedabad' || currentTrack === 'riverfront';
    traffic.reset();
    traffic.setVisible(showTraffic);
    if (showTraffic) traffic.update(0, curve);
    $('countdown-banner').style.display = 'none';
  }
};

const frameClock=createFrameClock(performance.now());
// Add ?stats=1 to the address to see frame rate and draw calls per frame.
const statsBox=new URLSearchParams(location.search).has('stats')?document.body.appendChild(document.createElement('div')):null;
let statFrames=0,statTime=0;
if(statsBox){ren.info.autoReset=false;statsBox.id='stats';}
const nosButton=$('btn-nos');
const hudRate=mobile?1/24:1/30;
function loop(now){
  if(paused || document.hidden || contextLost) {
    frameClock.tick(now,true);requestAnimationFrame(loop);return;
  }
  if(!started && now-lastRender<33) {requestAnimationFrame(loop);return;}
  lastRender=now;
  const {raw,dt}=frameClock.tick(now);clock+=dt;hudClock+=dt;audioClock+=dt;
  const updateAudio=audioClock>=.04;
  if(updateAudio) audioClock=0;
  if(greenLeft>0) {
    greenLeft=Math.max(0,greenLeft-dt);
    if(!greenLeft) {
      if($('countdown-banner').textContent==='GO!') $('countdown-banner').style.display='none';
      $('start-lights').hidden=true;
    }
  }

  if (gameMode === 'drag') {
    const targetDistance=raceLength();
    if(raceState==='COUNTDOWN') {
      countdown.update(dt);
      powertrain.update(dt,!!keys.ArrowUp,true,false);
      const stage=startingLights(countdown.timeLeft,countdown.isGo);
      showLights(stage);
      $('countdown-banner').textContent=countdown.getCountDisplay();
      if(countdown.isGo) {
        race.start(countdown.evaluateLaunch(powertrain.rpm),falseStart);
        if(falseStart) {
          powertrain.shiftRating='FALSE START +0.75s';powertrain.ratingTimer=2;
        }
        raceState='RACING';racing=true;
        $('btn-stage').textContent='GAS';
        $('btn-stage').setAttribute('aria-label','Hold throttle');
        $('countdown-banner').textContent='GO!';
        greenLeft=.9;
      }
    } else if(raceState==='RACING' || raceState==='FINISHING') {
      const oldD=d,oldX=lanes.xOffset;
      traffic.update(dt,curve);
      if(raceState==='RACING') {
        const throttle=!!keys.ArrowUp && !keys.ArrowDown;
        const launched=race.tryLaunch(throttle,powertrain);
        if(launched && powertrain.shiftRating==='PERFECT LAUNCH') {
          if(dragAudio) dragAudio.playBOV();
          feedback.triggerShockwave(0x00ffaa);
        }
        if(race.launched) powertrain.update(dt,throttle,false,throttle && !!(keys[' '] || keys.Space),!!keys.ArrowDown);
        v=powertrain.speed;d+=v*dt;
        // Same smooth continuous steering feel as Cruise mode
        const steerInput = (keys.ArrowRight ? 1 : 0) - (keys.ArrowLeft ? 1 : 0);
        const steerRate = steerInput !== 0 ? 7.5 : 10.5;
        cruiseSteer += (steerInput - cruiseSteer) * (1 - Math.exp(-dt * steerRate));
        const speedTurn = Math.min(1, v / 14) * (1 - Math.max(0, v - 50) / 140);
        const targetLatVel = cruiseSteer * 11.8 * speedTurn;
        cruiseLatVel += (targetLatVel - cruiseLatVel) * (1 - Math.exp(-dt * 9.0));
        lanes.prevX = lanes.xOffset;
        lanes.xOffset += cruiseLatVel * dt;
        const maxDragOff = HALF - 0.9;
        if (isCity()) {
          const held = cityLimits(dt, lanes.xOffset, v);
          lanes.xOffset = held.lateral;
          v = powertrain.speed = held.speed;
        } else if (Math.abs(lanes.xOffset) > maxDragOff) {
          const side = Math.sign(lanes.xOffset);
          lanes.xOffset = side * maxDragOff;
          cruiseLatVel = -side * Math.max(1.5, Math.abs(cruiseLatVel) * 0.35);
          shake = Math.max(shake, 0.22);
          feedback.emit('spark', curve(d) + lanes.xOffset, 0.4, -d, -side * 2, 1.2, v * 0.25, 10);
          if (dragAudio) dragAudio.playTireSkid();
        }
        const tiltFactor = 1 - Math.exp(-dt * 12.0);
        const targetRoll = Math.max(-0.055, Math.min(0.055, -cruiseLatVel * 0.0045));
        const targetYaw = Math.max(-0.14, Math.min(0.14, -cruiseLatVel * 0.011));
        lanes.roll += (targetRoll - lanes.roll) * tiltFactor;
        lanes.yaw += (targetYaw - lanes.yaw) * tiltFactor;
        const hit=race.launched && (traffic.hitAt(oldD,d,oldX,lanes.xOffset) ||
          race.hitOpponent(oldD,d,oldX,lanes.xOffset,dt));
        if(hit || powertrain.isBlown) {
          impact=.65;shake=Math.max(shake,.6);race.failPlayer(hit?'Collision':'Engine failure');
          v=0;powertrain.speed=0;
          raceState='FINISHING';racing=false;
          $('btn-stage').style.display='none';
          if(dragAudio) dragAudio.playCrash();
          feedback.emit('spark',car.position.x,.55,car.position.z,0,2,5,70);
          feedback.emit('debris',car.position.x,.55,car.position.z,0,2,4,25);
        } else if(race.launched) {
          const nm=traffic.checkNearMiss(oldD,d,lanes.xOffset,v);
          if(nm) {
            const ev=race.recordNearMiss(powertrain);
            if(ev) {
              if(dragAudio) dragAudio.playNearMiss(ev.combo);
              feedback.pulse(1);feedback.triggerShockwave(0x00ffaa);
              feedback.emit('spark',car.position.x,.4,car.position.z,0,1.2,v*.18,14);
              shake=Math.max(shake,.28);
              const pop=$('near-miss-pop');
              if(pop){pop.textContent=`NEAR MISS x${ev.combo} · +NOS`;pop.classList.add('show');nearMissPopTimer=1.1;}
            }
          }
        }
      }
      telemetry.previousDistance=oldD;telemetry.distance=d;telemetry.x=lanes.xOffset;
      telemetry.speed=v;telemetry.nos=powertrain.nosRemaining;
      telemetry.shift=shiftRatings.has(powertrain.shiftRating)?powertrain.shiftRating:null;
      race.advance(dt,telemetry,trafficHit,trafficAhead,(d,x,v)=>traffic.laneClear(d,x,v));
      if(race.player.status==='finished' && raceState==='RACING') {
        raceState='FINISHING';racing=false;d=targetDistance;v=0;
        $('countdown-banner').textContent='Waiting for racers…';
        $('countdown-banner').style.display='block';
        const best=getBest();
        if(!best || race.player.finishTime<best) {
          try{localStorage.setItem(bestKey(),race.player.finishTime);}catch{}
        }
        progress.recordBestTime(currentTrack,race.player.finishTime);
      }
      t=race.player.finishTime ?? race.elapsed;
      if(race.done || race.player.status==='failed') {
        raceState='RESULTS';racing=false;v=0;
        $('btn-stage').style.display='none';$('race-menu').style.display='none';
        $('start-lights').hidden=true;
        $('countdown-banner').style.display='none';
        document.body.classList.remove('playing');
        if(dragAudio && race.player.status==='finished') dragAudio.playFinish(race.standings().find(r=>r.isPlayer)?.position===1);
        results.show(race);showProgress();
      }
    }
    off=lanes.xOffset;
    lean=lanes.roll;
    if(started && ['COUNTDOWN','RACING','FINISHING','RESULTS'].includes(raceState)) {
      grid.update(race,pose,startingLights(countdown.timeLeft,raceState!=='COUNTDOWN'),dt);
    }
    // Render Drag HUD
    if (dragHud && hudClock>=hudRate) {
      dragHud.render({
        rpm: powertrain.rpm,
        speed: v,
        gear: powertrain.gear,
        nos: powertrain.nosRemaining,
        shiftAlert: powertrain.shiftRating,
        alertTimer: powertrain.ratingTimer,
        isTotaled: raceState === 'TOTALED',
        isBlown: raceState === 'BLOWN',
        distanceLeft: Math.max(0, targetDistance - d)
      });
      hudClock=0;
      const strip=$('race-strip');
      if(strip) {
        strip.style.display=started?'flex':'none';
        const rows=race.standings();
        const me=rows.find(r=>r.isPlayer);
        if(me) $('pos-badge').textContent=`P${me.position}/${rows.length}`;
        const pct=Math.max(0,Math.min(100,(d/targetDistance)*100));
        $('prog-fill').style.width=pct.toFixed(1)+'%';
        const cb=$('combo-badge');
        if(cb){
          const combo=race.player?.combo||0;
          cb.hidden=combo<1;
          if(combo>=1) cb.textContent=`x${combo}`;
        }
      }
    }
    $('time').textContent = t.toFixed(1) + ' s';
    if (isCity()) cityHud();

    // Engine Audio Modulation
    if (au && updateAudio) {
      const f = (powertrain.rpm / 60) * 2;
      for (const [o, k] of oscs) o.frequency.value = f * k;
      filt.frequency.value = keys.ArrowUp ? 1700 : 500;
      let gainVal = (powertrain.rpm > 1050) ? 0.10 : 0.04;
      if (powertrain.rpm >= 7950) {
        // Rev limiter flutter stutter
        gainVal = (Math.sin(clock * 110) > 0) ? 0.10 : 0.01;
      }
      const audible=started && ['COUNTDOWN','RACING'].includes(raceState);
      eg.gain.value = audible?gainVal:0;
      wg.gain.value = audible?(v / 75) ** 2 * 0.5:0;
      surf.gain.value = audible?.03 + .06 * Math.max(0, Math.sin(clock * .8)):0;
    }
  } else {
    // === RACE MODE ===
    const steerInput = (keys.ArrowRight ? 1 : 0) - (keys.ArrowLeft ? 1 : 0);
    const city = isCity();
    const grass = !city && Math.abs(off) > HALF - 1;

    if (racing) {
      t += dt;
      cruiseDrive(dt, steerInput, grass);

      // Subtle off-road shoulder rumble
      if (grass && v > 8) {
        shake = Math.max(shake, Math.min(0.14, v / 350));
      }

      if (city) {
        const held = cityLimits(dt, off, v);
        off = held.lateral; v = held.speed;
      } else if (Math.abs(off) > HALF + 1.3) {
        if (Math.abs(cruiseLatVel) > 6.5 && v > 22) {
          impact = 0.55;
          feedback.emit('spark', curve(d) + off, 0.4, -d, 0, 2, v * 0.3, 32);
          feedback.emit('debris', curve(d) + off, 0.4, -d, 0, 2, v * 0.3, 16);
          if (dragAudio) dragAudio.playCrash();
          racing = false; started = false; raceState = 'WAITING'; v = 0; cruiseSteer = cruiseLatVel = 0;
          $('race-menu').style.display = 'none';
          document.body.classList.remove('playing');
          $('menu-title').textContent = 'GAME OVER'; $('menu-title').style.color = '';
          $('instructions').textContent = 'You hit the barrier hard. Start a new race to try again.';
          $('go').textContent = 'Start New Race'; $('msg').style.display = '';
        } else {
          // Glancing guardrail scrape & rebound
          const side = Math.sign(off);
          off = side * (HALF + 1.25);
          cruiseLatVel = -side * Math.max(2.0, Math.abs(cruiseLatVel) * 0.42);
          v = Math.max(4, v * 0.91);
          impact = Math.max(impact, 0.24);
          shake = Math.max(shake, 0.26);
          feedback.emit('spark', curve(d) + off, 0.4, -d, -side * 2.2, 1.4, v * 0.3, 16);
          if (dragAudio) dragAudio.playTireSkid();
        }
      }
      const oldCruiseD = d;
      d += v * dt;
      if (city || currentTrack === 'ahmedabad' || currentTrack === 'riverfront') {
        traffic.update(dt, curve);
        const bump = traffic.hitAt(oldCruiseD, d, off, off);
        if (bump) {
          v = Math.max(4, v * 0.55);
          const push = off >= 0 ? -1 : 1;
          cruiseLatVel = push * 4.5;
          impact = Math.max(impact, 0.35);
          shake = Math.max(shake, 0.38);
          const p = around(0, 0), w = drift(push * 2, v * 0.3);
          feedback.emit('spark', p.x, 0.5, p.z, w.x, 1.8, w.z, 20);
          if (dragAudio) dragAudio.playTireSkid();
        }
      }
      telemetry.previousDistance = oldCruiseD;
      telemetry.distance = d;
      telemetry.x = off;
      telemetry.speed = v;
      telemetry.nos = 100;
      telemetry.shift = null;
      race.advance(dt, telemetry, trafficHit, trafficAhead, (dist, lx, lv) => traffic.laneClear(dist, lx, lv));
      grid.update(race, pose, { phase: 'GREEN', lit: [false, false, false, true] }, dt);

      if (racing && d >= raceLength()) {
        racing=false;started=false;raceState='WAITING';
        const pos = race.standings().find(r => r.isPlayer)?.position || 1;
        d=off=v=cruiseSteer=cruiseLatVel=0;
        $('race-menu').style.display='none';
        grid.visible(false);
        const best = getBest();
        const isRecord = !best || t < best;
        if (isRecord) {
          try { localStorage.setItem(bestKey(), t); } catch(e){}
        }
        $('menu-title').textContent = pos === 1 ? 'VICTORY · P1' : `FINISHED · P${pos}/4`;
        $('menu-title').style.color = '';
        $('instructions').innerHTML = 'Place: <b>P' + pos + '/4</b> &bull; Finished in ' + t.toFixed(2) + ' s<br>' + (isRecord ? '<span style="color:#0e7c5a;font-weight:800;">New best time!</span>' : 'Best: ' + best.toFixed(2) + ' s');
        $('go').textContent = 'Race Again';
        $('msg').style.display = '';
        document.body.classList.remove('playing');
        if(dragAudio) dragAudio.playFinish(pos === 1);
      }
    } else {
      v = Math.max(0, v - 18 * dt);
      cruiseSteer *= Math.exp(-dt * 8);
      cruiseLatVel *= Math.exp(-dt * 8);
      d += v * dt;
    }

    const steer = cruiseSteer;
    lean += (Math.max(-0.055, Math.min(0.055, -cruiseLatVel * 0.0045)) - lean) * (1 - Math.exp(-dt * 10));

    const cruisePos = race.standings().find(r => r.isPlayer)?.position || 1;
    $('time').textContent = t.toFixed(1) + ' s · P' + cruisePos + '/4';
    $('speed').textContent = Math.round(v * 3.6) + ' km/h';
    $('left').textContent = Math.max(0, Math.ceil(raceLength() - d)) + ' m to go';
    if (city) cityHud();

    if (updateAudio) engineSound();
  }

  // Common vehicle physics and rendering
  const city=isCity(), here=city?route.toWorld(d,off):null;
  const x=city?here.x:curve(d)+off, z=city?here.z:-d;
  const nosActive=gameMode==='drag' && raceState==='RACING' && race.launched && !!keys.ArrowUp && !keys.ArrowDown && !!(keys[' '] || keys.Space) && powertrain.nosRemaining>0;
  if(nosButton.classList.contains('pressed')!==nosActive) nosButton.classList.toggle('pressed',nosActive);
  const acceleration=Math.max(-45,Math.min(45,(v-previousSpeed)/Math.max(dt,.001)));
  previousSpeed=v;
  pitch+=((acceleration*.00085+(nosActive?.009:0))-pitch)*(1-Math.exp(-dt*7));
  shiftPulse=Math.max(0,shiftPulse-dt);impact=Math.max(0,impact-dt);
  const compression=Math.max(-.025,Math.min(.025,-acceleration*.0005));
  car.position.set(x, 0, z);
  car.rotation.y = (city ? here.heading : -Math.atan((curve(d + 2) - curve(d)) / 2)) + (gameMode === 'drag' ? lanes.yaw : Math.max(-0.14, Math.min(0.14, -cruiseLatVel * 0.011)));
  active.obj.rotation.set(-pitch, Math.PI, lean, 'YXZ');
  active.obj.position.y=compression;
  active.wheels.forEach(w => {
    w.rotation.order='YXZ';
    w.rotation.x += v * dt / active.radius;
    const front=w.position.z>0;
    w.rotation.y=wheelBases.get(w)+(front ? -lean*2.8 : 0);
  });
  active.tails.forEach((m, i) => m.emissiveIntensity = active.glow[i] * (keys.ArrowDown && v>0 ? 3 : 1));
  if(nosActive || shiftPulse>0) {
    const p=around(0,2.7), w=drift(0,v*.2);
    feedback.emit('nitro',p.x,.3,p.z,w.x,0,w.z,Math.ceil(dt*90));
  }
  if(raceState==='COUNTDOWN' && powertrain.rpm>6500 || Math.abs(lean)>.035 && v>10) {
    for(const s of [-.8,.8]) {const p=around(s,1.3), w=drift(0,v*.25);feedback.emit('smoke',p.x,.12,p.z,w.x,.15,w.z,2);}
  }
  feedback.update(dt,nosActive,shiftPulse,clock);
  scenery.update(clock);
  ahmedabad.update(clock, dt);

  if (!city && Math.abs(off) > HALF - 1 && v > 3) {
    for (const s of [-0.8, 0.8]) spray.emit({x: x + s, y: 0, z: -d + 1.4}, {x: 0, y: 0, z: -v}, Math.min(1, v / 16));
  }
  spray.update(dt);
  trails.update(car.position,nosActive,dt,city?here.heading:0);
  rain.uRain.value=shownTrack()==='riverfront'&&quality!=='low'?1:0;
  rain.uTime.value=clock;

  nt.offset.set(clock * .35, clock * .2);
  foam.position.x = Math.sin(clock * .8) * .6;

  for (const q of gulls) {
    q.a += dt * .35;
    q.g.position.set(curve(d + q.z) + 10 + Math.cos(q.a) * q.r, q.y + Math.sin(q.a * 2), -d - q.z + Math.sin(q.a) * q.r);
    q.g.rotation.y = -q.a;
    const f = Math.sin(clock * 8 + q.r) * .4;
    q.g.children[0].rotation.z = -f;
    q.g.children[1].rotation.z = f;
  }

  if(nearMissPopTimer>0) {
    nearMissPopTimer=Math.max(0,nearMissPopTimer-dt);
    if(!nearMissPopTimer) {const pop=$('near-miss-pop');if(pop)pop.classList.remove('show');}
  }
  shake=Math.max(0,shake-dt*2.4);
  if(shiftPulse>0 && shiftPulse>.12) shake=Math.max(shake,.12);

  // Camera positioning
  if (!started) {
    const a = Math.sin(clock * .15) * .9 + .5;
    cam.position.set(x + Math.sin(a) * 10, 2.2, z + Math.cos(a) * 10);
    cam.lookAt(x, .7, z);
    cam.fov = 45;
  } else {
    const baseCamY = gameMode === 'drag' ? 4.2 : 5;
    const baseCamZ = gameMode === 'drag' ? 9.2 : 10;
    const vibration=impact*.12+shake*.09;
    // City: the camera sits on the route behind the car and looks ahead along it, so it turns with the road.
    const eye = city ? route.toWorld(d - baseCamZ, off * .8) : { x: curve(d - 9) + off * .8, z: -d + baseCamZ };
    const aim = city ? route.toWorld(d + 8, off * .6) : { x: curve(d + 8) + off * .6, z: -d - 8 };
    cam.position.set(eye.x + Math.sin(clock * 23)*vibration, baseCamY+Math.sin(clock*31)*vibration*.5, eye.z);
    cam.lookAt(aim.x, 1, aim.z);
    const targetFovBoost=Math.min(8,(v/90)*8)+(nosActive?6:0);
    fovBoost+=(targetFovBoost-fovBoost)*(1-Math.exp(-dt*7));
    cam.fov = 65 + fovBoost;
  }
  if(Math.abs(cam.fov-lastFov)>.01) {cam.updateProjectionMatrix();lastFov=cam.fov;}
  const sl=$('speed-lines');
  if(sl) sl.style.opacity=started?(nosActive?'0.85':v>55?String(Math.min(0.65,(v-55)/35)):'0'):'0';

  look.o.blur = 0;
  if(lastSharp!==active) { look.sharp(active.obj); lastSharp=active; }
  if(riverfront.skyDome.visible) riverfront.skyDome.position.copy(cam.position);
  sun.follow(car.position);
  mirrorClock+=dt;
  if(mirrorRefresh>0) {mirror.update();mirrorRefresh--;}
  else if(mirrorClock>=(started?(mobile?5:3.5):4)) { mirror.update(); mirrorClock=0; }
  shadowClock+=dt;
  if(shadowClock>=(quality==='low'?0.38:(mobile?0.3:0.2))) {ren.shadowMap.needsUpdate=true;shadowClock=0;}
  look.render();
  if (statsBox) {
    statFrames++; statTime += raw;
    if (statTime > .5) {
      statsBox.textContent = Math.round(statFrames / statTime) + ' fps · ' + ren.info.render.calls + ' draw calls';
      statFrames = statTime = 0;
    }
    ren.info.reset();
  }

  if (started && clock > 2) {
    frames++;
    slow += raw;
    if (frames === 90) {
      if (slow / 90 > 1 / 45) {
        const floor=mobile?.65:1;
        if (ratio > floor+.01) { ratio = Math.max(floor, ratio - .15); ren.setPixelRatio(ratio); fit(); }
        else look.o.steps = 8;
      }
      frames = slow = 0;
    }
  }

  requestAnimationFrame(loop);
}

window.game = { look, car, powertrain, lanes, trafficManager, get traffic() { return traffic; }, get state() { return { d, off, v, raceState }; }, race };
await loadStage('Finishing lighting…');
mirror.update(true);
mirrorRefresh=0;
ren.shadowMap.needsUpdate=true;
ren.domElement.addEventListener('webglcontextlost',e=>{
  e.preventDefault();contextLost=true;pauseRace('Graphics were interrupted. Resume when ready.');
  $('load-status').textContent='Graphics interrupted. Waiting for WebGL to recover.';
  $('loading').querySelector('.load-bar').hidden=true;$('load-retry').hidden=false;$('loading').hidden=false;
});
ren.domElement.addEventListener('webglcontextrestored',()=>{
  contextLost=false;mirrorRefresh=6;ren.shadowMap.needsUpdate=true;
  frameClock.reset(performance.now());look.prev=null;$('loading').hidden=true;
});
$('loading').hidden=true;$('msg').hidden=false;
requestAnimationFrame(loop);
$('go').disabled = false;
$('go').textContent = 'Start Race';
