import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {sky,surface,ready,Look,Spray,rock} from './kit/look.js';
import {car as buildCar} from './kit/car.js';
import {Mirror} from './kit/steel.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import glb from './raijin.glb';

// Drag racing modules
import { createPowertrain } from './drag/powertrain.js';
import { createLaneController } from './drag/lanes.js';
import { createTrafficManager } from './drag/traffic.js';
import { createCountdownManager } from './drag/staging.js';
import { createDragAudio } from './drag/audio.js';
import { createDragHud } from './drag/hud.js';
import { TRACKS, getTrackConfig, applyTrack } from './drag/tracks.js';

const $=id=>document.getElementById(id),LEN=1500,DRAG_LEN=1000,HALF=7,rnd=(a,b)=>a+Math.random()*(b-a);
const curve=d=>Math.sin(d/90)*14+Math.sin(d/41)*5;
$('go').disabled=true;$('go').textContent='Building…';

// Poly Haven scans when online, procedural textures when offline
const A=globalThis.ASSETS={};
const get=async(u,ms=3500)=>{const c=new AbortController();const id=setTimeout(()=>c.abort(),ms);try{const r=await fetch(u,{signal:c.signal});clearTimeout(id);if(!r.ok)throw 0;return URL.createObjectURL(await r.blob())}catch(e){clearTimeout(id);throw e}};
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
  let live=true;
  try{A[SKY]=await get(`https://dl.polyhaven.org/file/ph-assets/HDRIs/hdr/2k/${SKY}_2k.hdr`,3500)}catch(e){live=false}
  for(const[slug,spec]of Object.entries(list)){
    let ok=false;
    if(live){
      try{
        const maps=[['diff','diff'],['nor','nor_gl'],['arm','arm']];
        const res=await Promise.all(maps.map(([m,n])=>get(`https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/${slug}/${slug}_${n}_1k.jpg`,3000)));
        maps.forEach(([m],i)=>{A[`${slug}_${m}`]=res[i]});
        ok=true;
      }catch(e){}
    }
    if(!ok){
      const t=drawn(...spec);for(const m in t)A[`${slug}_${m}`]=t[m];
    }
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

const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(65,1,.1,3000);
const ren=new THREE.WebGLRenderer({antialias:false,powerPreference:'high-performance'});
let ratio=Math.min(devicePixelRatio,1.5);ren.setPixelRatio(ratio);document.body.prepend(ren.domElement);
const fit=()=>{ren.setSize(innerWidth,innerHeight);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix()};addEventListener('resize',fit);fit();
const sun=await sky(scene,SKY,{to:-Math.PI/2+.75,sunPower:2.8,shadow:45});
const add=(g,m,x=0,y=0,z=0,p=scene)=>{const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;p.add(o);return o};
const std=(color,o={})=>new THREE.MeshStandardMaterial({color,roughness:.8,...o});

function ribbon(a,b,y,m,from=-60,to=LEN+400){
  const v=[],idx=[];let n=0;
  for(let d=from;d<=to;d+=3,n++)v.push(curve(d)+a,y,-d,curve(d)+b,y,-d);
  for(let i=0;i<n-1;i++){const k=i*2;idx.push(k,k+1,k+2,k+1,k+3,k+2)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));g.setIndex(idx);g.computeVertexNormals();
  const o=add(g,m);o.castShadow=false;return o;
}
const CX='(vWp.x-sin(-vWp.z/90.)*14.-sin(-vWp.z/41.)*5.)';
const roadMat=surface('asphalt_02',{metres:3,wet:.24,top:true,key:'road',hook:{
  low:`.16*smoothstep(5.,6.9,abs(${CX}))+.08*smoothstep(.6,0.,abs(abs(abs(${CX})-3.2)-.9))`,
  color:`{float a=abs(${CX});float line=step(6.45,a)*step(a,6.7)+step(a,.09)*step(fract(-vWp.z/10.),.45);
  diffuseColor.rgb*=1.-.2*smoothstep(.7,0.,abs(abs(a-3.2)-.9));
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.46,.43,.36),line*smoothstep(.15,.6,vn(vWp.xz*7.)+.3));}`}});
ribbon(-HALF,HALF,0,roadMat);
ribbon(-22,-HALF,-.04,surface('withered_grass',{metres:2,top:true}));
ribbon(HALF,HALF+9,-.04,surface('coast_sand_01',{metres:3,top:true,wet:.1}));

// cliff on the land side
const cg=new THREE.PlaneGeometry(26,LEN+460,26,900);cg.rotateX(-Math.PI/2);
const cp=cg.attributes.position;
for(let i=0;i<cp.count;i++){const x=cp.getX(i),d=-cp.getZ(i)+(LEN+340)/2,k=Math.min(1,(13-x)/11);
  cp.setXYZ(i,curve(d)-33+x,k**.6*(9+5*Math.sin(d/37)+3*Math.sin(d/13))-.1,-d)}
cg.computeVertexNormals();rock(cg,{size:5,depth:1.8,keep:x=>1});
const cliffMesh=add(cg,surface('seaside_rock',{metres:4,tint:'#c9b7a4'}));

// far ridges
for(const[x,h,col]of[[-130,45,0x3a3b30],[-320,110,0x4a4c4c]]){
  const g=new THREE.PlaneGeometry(3400,1,200,1),p=g.attributes.position;
  for(let i=0;i<p.count;i++){const u=p.getX(i);p.setY(i,p.getY(i)>0?h*(.55+.25*Math.sin(u/97+x)+.15*Math.sin(u/31)+.05*Math.sin(u/9)):-2)}
  const m=add(g,new THREE.MeshBasicMaterial({color:col,side:THREE.DoubleSide}),x,0,-800);m.rotation.y=Math.PI/2;m.castShadow=false;
}

// sea
const nt=new THREE.TextureLoader().load(drawn('#808080',['#b0b0b0','#505050','#999999'],128).nor);
nt.wrapS=nt.wrapT=THREE.RepeatWrapping;nt.repeat.set(220,400);
const sea=add(new THREE.PlaneGeometry(2200,4000),std(0x0b2a33,{roughness:.16,normalMap:nt,normalScale:new THREE.Vector2(.7,.7)}),1115,-.3,-800);
sea.rotation.x=-Math.PI/2;sea.castShadow=false;
const ft=new THREE.CanvasTexture(canvas(256,256,g=>{for(let n=1600;n--;){g.fillStyle=`rgba(225,225,215,${rnd(.2,.8)})`;g.beginPath();g.arc(rnd(60,200),rnd(0,256),rnd(1,6),0,7);g.fill()}}));
const foamGeo=()=>{const o=ribbon(HALF+7.5,HALF+10,-.02,std(0xffffff,{map:ft,transparent:true,depthWrite:false}));const uv=[],p=o.geometry.attributes.position;for(let i=0;i<p.count;i++)uv.push(i%2,-p.getZ(i)/6);o.geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));return o};
const foam=foamGeo();

function scatter(g,m,count,place,shadow=true){
  const im=new THREE.InstancedMesh(g,m,count),o=new THREE.Object3D(),c=new THREE.Color();
  for(let i=0;i<count;i++){place(o,rnd(-30,LEN+200),i);o.updateMatrix();im.setMatrixAt(i,o.matrix);im.setColorAt(i,c.setScalar(rnd(.7,1.15)))}
  im.castShadow=shadow;im.receiveShadow=true;im.frustumCulled=false;scene.add(im);return im;
}
const stone=new THREE.IcosahedronGeometry(1,2),sp=stone.attributes.position;
for(let i=0;i<sp.count;i++){const x=sp.getX(i),y=sp.getY(i),z=sp.getZ(i),k=1+.25*Math.sin(x*5+y*7)+.15*Math.sin(z*11+x*9);sp.setXYZ(i,x*k,y*k,z*k)}
stone.computeVertexNormals();
const sm=surface('seaside_rock',{metres:1.5});
scatter(stone,sm,380,(o,d)=>{const s=rnd(.2,1);o.position.set(curve(d)+HALF+rnd(6,9.5),s*.15,-d);o.scale.set(s,s*.6,s);o.rotation.set(rnd(0,3),rnd(0,6),0)});
scatter(stone,sm,1800,(o,d,i)=>{const s=rnd(.03,.13);o.position.set(curve(d)+(i%2?1:-1)*(HALF+rnd(0,1.2)),s*.2,-d);o.scale.setScalar(s);o.rotation.set(rnd(0,3),rnd(0,6),0)},false);

const blades=[];for(let i=0;i<7;i++){const b=new THREE.PlaneGeometry(.035,.45,1,3),p=b.attributes.position,col=[];
  for(let j=0;j<p.count;j++){const h=p.getY(j)/.45+.5;p.setXYZ(j,p.getX(j)*(1-h*.85),h*.45,h*h*.16);col.push(.12+.5*h,.13+.42*h,.04+.14*h)}
  b.setAttribute('color',new THREE.Float32BufferAttribute(col,3));b.rotateY(i*.9);b.translate(Math.sin(i*2.4)*.09,0,Math.cos(i*2.4)*.09);blades.push(b)}
const tuft=mergeGeometries(blades);tuft.computeVertexNormals();
scatter(tuft,new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,roughness:.9}),14000,(o,d)=>{o.position.set(curve(d)-HALF-.4-Math.random()**1.6*11,0,-d);o.scale.setScalar(rnd(.5,1.5));o.rotation.y=rnd(0,6)},false);

// palms
const trunk=new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(new THREE.Vector3(),new THREE.Vector3(0,.55,0),new THREE.Vector3(.18,1,0)),24,.032,9);
const tp=trunk.attributes.position;for(let i=0;i<tp.count;i++){const k=1+(i%2)*0+.14*(Math.floor(i/10)%2);const t=tp.getY(i),cx=.18*t*t;tp.setX(i,cx+(tp.getX(i)-cx)*k);tp.setZ(i,tp.getZ(i)*k)}
const leafT=new THREE.CanvasTexture(canvas(512,128,g=>{g.lineCap='round';for(let x=8;x<500;x+=7){const r=60*Math.sin(Math.PI*x/520)+4;for(const s of[-1,1]){g.strokeStyle=`hsl(${rnd(62,88)},42%,${rnd(20,34)}%)`;g.lineWidth=rnd(3,6);g.beginPath();g.moveTo(x,64);g.quadraticCurveTo(x+14,64+s*r*.5,x+26,64+s*r);g.stroke()}}g.strokeStyle='#6d6a30';g.lineWidth=4;g.beginPath();g.moveTo(0,64);g.lineTo(505,64);g.stroke()}));
leafT.colorSpace=THREE.SRGBColorSpace;
const leaves=[];for(let i=0;i<13;i++){const l=new THREE.PlaneGeometry(3.6,1.3,10,2);l.translate(1.8,0,0);l.rotateX(-Math.PI/2);const p=l.attributes.position,lift=rnd(.1,.8);
  for(let j=0;j<p.count;j++){const x=p.getX(j);p.setY(j,x*lift-x*x*.2-Math.abs(p.getZ(j))*.3)}l.rotateY(i*2.4);l.computeVertexNormals();leaves.push(l)}
const spots=[];for(let d=10;d<LEN+200;d+=rnd(9,20))spots.push([curve(d)-HALF-rnd(2.5,9),-d,rnd(5,9),rnd(-.8,.8)]);
scatter(trunk,std(0x6b5640,{roughness:.95}),spots.length,(o,d,i)=>{const[x,z,h,a]=spots[i];o.position.set(x,0,z);o.scale.setScalar(h);o.rotation.set(0,a,0)});
scatter(mergeGeometries(leaves),std(0xffffff,{map:leafT,alphaTest:.45,side:THREE.DoubleSide}),spots.length,(o,d,i)=>{const[x,z,h,a]=spots[i];o.position.set(x+Math.cos(a)*.18*h,h,z-Math.sin(a)*.18*h);o.scale.setScalar(rnd(.8,1.15));o.rotation.set(0,rnd(0,6),0)});

// finish line markers
const dark=std(0x111111),white=std(0xbfbab0),red=std(0x6e1a12,{metalness:.4,roughness:.5});
for(const L of [DRAG_LEN, LEN]){
  for(let i=0;i<14;i++)for(let j=0;j<2;j++){add(new THREE.BoxGeometry(1,.012,1),(i+j)%2?dark:white,curve(L)-6.5+i,.006,-L-j);add(new THREE.BoxGeometry(1,.55,.12),(i+j)%2?dark:white,curve(L)-6.5+i,6.3+j*.55,-L)}
  for(const s of[-1,1])add(new THREE.CylinderGeometry(.18,.22,7.2,16),red,curve(L)+s*HALF,3.6,-L);
}

// player car setup
const paint=new THREE.MeshPhysicalMaterial({color:0x8c120d,metalness:.5,roughness:.36,clearcoat:1,clearcoatRoughness:.03});
const glass=new THREE.MeshPhysicalMaterial({color:0x06090d,roughness:.04,metalness:.3,clearcoat:1});
const lamp=(c,e,i)=>std(c,{emissive:e,emissiveIntensity:i,roughness:.15});
const rear=lamp(0x220303,0xff7040,.9);
const car=new THREE.Group(),body=buildCar({paint,glass,black:std(0x050505),chrome:std(0xcccccc,{metalness:1,roughness:.18}),rubber:std(0x0e0e0e,{roughness:.92}),rim:std(0x8e9298,{metalness:1,roughness:.3}),lampFront:lamp(0xbbbbbb,0xfff0d0,.6),lampRear:rear},{fine:1.3});
body.rotation.y=Math.PI;car.add(body);scene.add(car);
const blob=add(new THREE.PlaneGeometry(2.8,5.4),new THREE.MeshBasicMaterial({transparent:true,depthWrite:false,map:new THREE.CanvasTexture(canvas(64,64,g=>{const r=g.createRadialGradient(32,32,8,32,32,32);r.addColorStop(0,'rgba(0,0,0,.65)');r.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=r;g.fillRect(0,0,64,64)}))}),0,.02,0,car);
blob.rotation.x=-Math.PI/2;blob.castShadow=false;

const gulls=[...Array(10)].map(()=>{const g=new THREE.Group(),m=std(0xd8d6d0,{side:THREE.DoubleSide});for(const s of[-1,1]){const w=new THREE.BufferGeometry();w.setAttribute('position',new THREE.Float32BufferAttribute([0,0,-.12,s*.75,0,.06,0,0,.14],3));w.computeVertexNormals();add(w,m,0,0,0,g)}scene.add(g);return{g,a:rnd(0,6),r:rnd(8,30),y:rnd(9,20),z:rnd(30,110)}});

// second car: Raijin S92 model
const bitmap=self.createImageBitmap;self.createImageBitmap=undefined;
let raijin=null;
try{raijin=(await new GLTFLoader().parseAsync(glb.slice().buffer,'')).scene}catch(e){console.error('Raijin failed to load',e)}
self.createImageBitmap=bitmap;
const cars=[{obj:body,wheels:body.wheels,radius:.345,tails:[rear]}],shiny=[paint,glass];
if(raijin){
  const wheels=[],tails=new Set();
  raijin.traverse(o=>{if(/^Wheel_(FL|FR|RL|RR)$/.test(o.name))wheels.push(o);
    if(o.isMesh){o.castShadow=!o.material.transparent;o.receiveShadow=true;
      if(/Taillight_Signature/.test(o.material.name))tails.add(o.material);
      if(/Body_Paint|Glass_Tinted|Chrome/.test(o.material.name))shiny.push(o.material)}});
  raijin.rotation.y=Math.PI;car.add(raijin);
  cars.push({obj:raijin,wheels,radius:.32,tails:[...tails]});
}
for(const c of cars)c.glow=c.tails.map(m=>m.emissiveIntensity);
const mirror=new Mirror(ren,scene,car).use(...new Set(shiny));
let active=cars[0];
function choose(i){
  if(!cars[i])i=0;active=cars[i];cars.forEach(c=>c.obj.visible=c===active);
  document.querySelectorAll('#cars button').forEach((b,n)=>b.setAttribute('aria-pressed',n===i));
  try{localStorage.setItem('coastCar',i)}catch(e){}
}
document.querySelectorAll('#cars button').forEach((b,n)=>{b.onclick=()=>choose(n);b.hidden=!cars[n]});
let saved=0;try{saved=+localStorage.getItem('coastCar')||0}catch(e){}
choose(saved);

const look=new Look(ren,scene,cam,{lamp:sun,fog:.0018,fogTop:35,fogColor:'#fff',flare:.7,exposure:1.1,contrast:1.25,bloom:.12,steps:12});
const spray=new Spray(scene,{sun,color:'#b39b76',size:1.2});
await ready();

// Initialize Drag Subsystems
const powertrain = createPowertrain();
const lanes = createLaneController();
const countdown = createCountdownManager();
const trafficManager = createTrafficManager(THREE, scene);
trafficManager.init(DRAG_LEN);
const dragHud = createDragHud($('drag-hud'));
if (dragHud) dragHud.resize();
window.addEventListener('resize', () => { if (dragHud) dragHud.resize(); });

// Environment and Mode settings
let gameMode = 'drag'; // 'classic' | 'drag'
let currentTrack = 'sunset'; // 'sunset' | 'neon' | 'desert'
let raceState = 'WAITING'; // 'WAITING' | 'COUNTDOWN' | 'RACING' | 'FINISHED' | 'BLOWN' | 'TOTALED'

try { gameMode = localStorage.getItem('coastMode') || 'drag'; } catch(e){}
try { currentTrack = localStorage.getItem('coastTrack') || 'sunset'; } catch(e){}

const bestKey = () => `coastBest_${gameMode}_${currentTrack}`;
const getBest = () => (+localStorage.getItem(bestKey()) || 0);
const updateBestDisplay = () => {
  const b = getBest();
  $('best-time').textContent = 'Best: ' + (b ? b.toFixed(2) + ' s' : '--');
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

  if (isDrag) {
    $('instructions').innerHTML = '<b>Shift:</b> Gear Up &bull; <b>Ctrl:</b> Gear Down<br><b>Left/Right:</b> Switch Lanes &bull; <b>Space:</b> NOS<br><span style="color:#009966;font-weight:700;">Hold Up at start line to stage RPM!</span>';
    $('btn-up').textContent = '▲ SHIFT'; $('btn-up').dataset.k = 'Shift';
    $('btn-down').textContent = '▼ CTRL'; $('btn-down').dataset.k = 'Control';
  } else {
    $('instructions').innerHTML = 'Arrow keys or touch buttons to drive.<br>Up to go, down to brake.';
    $('btn-up').textContent = '▲'; $('btn-up').dataset.k = 'ArrowUp';
    $('btn-down').textContent = '▼'; $('btn-down').dataset.k = 'ArrowDown';
  }
  updateBestDisplay();
}

function switchTrack(trackId) {
  currentTrack = trackId;
  try { localStorage.setItem('coastTrack', trackId); } catch(e){}
  document.querySelectorAll('#tracks button').forEach(b => b.classList.toggle('active', b.dataset.track === trackId));
  applyTrack(trackId, { sun, look, roadMat, seaMesh: sea, cliffMesh, gulls });
  updateBestDisplay();
}

document.querySelectorAll('#modes button').forEach(b => b.onclick = () => setMode(b.dataset.mode));
document.querySelectorAll('#tracks button').forEach(b => b.onclick = () => switchTrack(b.dataset.track));
setMode(gameMode);
switchTrack(currentTrack);

// Sound synthesizer
let au,master,eg,filt,wg,surf,oscs=[],dragAudio=null;
function sound(){
  if(au){au.resume();return}
  au=new AudioContext();
  master=au.createGain();master.gain.value=.5;master.connect(au.destination);
  filt=au.createBiquadFilter();eg=au.createGain();eg.gain.value=0;filt.connect(eg).connect(master);
  for(const k of[1,1.012,.5,.503]){const o=au.createOscillator();o.type='sawtooth';o.connect(filt);o.start();oscs.push([o,k])}
  const b=au.createBuffer(1,au.sampleRate*3,au.sampleRate),c=b.getChannelData(0);for(let i=c.length;i--;)c[i]=Math.random()*2-1;
  const noise=f=>{const s=au.createBufferSource();s.buffer=b;s.loop=true;const l=au.createBiquadFilter();l.type='bandpass';l.frequency.value=f;l.Q.value=.6;const g=au.createGain();g.gain.value=0;s.connect(l).connect(g).connect(master);s.start();return g};
  wg=noise(600);surf=noise(350);
  dragAudio = createDragAudio(au, master);
}

const keys={};
addEventListener('keydown',e=>{
  if (['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Shift','Control',' '].includes(e.key)) {
    if (e.key !== 'F5' && e.key !== 'F12') e.preventDefault();
  }

  if (gameMode === 'drag' && raceState === 'RACING') {
    if (e.key === 'Shift') {
      const rating = powertrain.shiftUp();
      if (rating && dragAudio) dragAudio.playBOV();
      if (rating) {
        for (const s of [-0.6, 0.6]) spray.emit({x: car.position.x+s, y: 0.1, z: car.position.z+1.6}, {x:0, y:0, z: -8}, 0.8);
      }
      return;
    }
    if (e.key === 'Control') {
      powertrain.shiftDown();
      return;
    }
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
      lanes.moveLeft();
      if (lanes.justShifted && dragAudio) dragAudio.playTireSkid();
      lanes.justShifted = false;
      return;
    }
    if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
      lanes.moveRight();
      if (lanes.justShifted && dragAudio) dragAudio.playTireSkid();
      lanes.justShifted = false;
      return;
    }
  }

  keys[e.key] = true;
});

addEventListener('keyup',e=>keys[e.key]=false);
addEventListener('blur',()=>{for(const k in keys)keys[k]=false});

// Touch pad setup
document.querySelectorAll('#pad button').forEach(b=>{
  b.onpointerdown=e=>{
    e.preventDefault();
    b.setPointerCapture(e.pointerId);
    const k = b.dataset.k;

    if (gameMode === 'drag' && raceState === 'RACING') {
      if (k === 'Shift') {
        const rating = powertrain.shiftUp();
        if (rating && dragAudio) dragAudio.playBOV();
        return;
      }
      if (k === 'Control') {
        powertrain.shiftDown();
        return;
      }
      if (k === 'ArrowLeft') {
        lanes.moveLeft();
        if (lanes.justShifted && dragAudio) dragAudio.playTireSkid();
        lanes.justShifted = false;
        return;
      }
      if (k === 'ArrowRight') {
        lanes.moveRight();
        if (lanes.justShifted && dragAudio) dragAudio.playTireSkid();
        lanes.justShifted = false;
        return;
      }
    }

    keys[k] = true;
  };
  b.onpointerup=b.onpointercancel=b.onlostpointercapture=()=>keys[b.dataset.k]=false;
});

let d=0,off=0,v=0,t=0,racing=false,started=false,clock=0,lean=0,pitch=0,frames=0,slow=0;

$('go').onclick=()=>{
  sound();
  d=0;off=0;v=0;t=0;
  started=true;
  look.prev=null;
  mirror.update(true);
  $('msg').style.display='none';
  $('go').blur();

  if (gameMode === 'drag') {
    racing = false;
    raceState = 'COUNTDOWN';
    powertrain.reset();
    lanes.reset();
    countdown.reset();
    trafficManager.reset();
    trafficManager.setVisible(true);
    countdown.onBeep = freq => { if (dragAudio) dragAudio.playBeep(freq); };
    $('countdown-banner').style.display = 'block';
  } else {
    racing = true;
    raceState = 'RACING';
    trafficManager.setVisible(false);
    $('countdown-banner').style.display = 'none';
  }
};

let last=performance.now();
function loop(now){
  const raw=(now-last)/1000,dt=Math.min(raw,.05);last=now;clock+=dt;

  if (gameMode === 'drag') {
    // === NFSU2 DRAG RACE MODE ===
    const targetDistance = DRAG_LEN;

    if (raceState === 'COUNTDOWN') {
      countdown.update(dt);
      $('countdown-banner').textContent = countdown.getCountDisplay();
      // Player revs up RPM during countdown
      powertrain.update(dt, keys.ArrowUp, true, false);

      if (countdown.isGo) {
        raceState = 'RACING';
        racing = true;
        $('countdown-banner').textContent = 'GO!';
        setTimeout(() => { $('countdown-banner').style.display = 'none'; }, 900);

        // Evaluate launch sweet spot
        const launch = countdown.evaluateLaunch(powertrain.rpm);
        if (launch === 'PERFECT') {
          powertrain.speed += 4.5; // instant jump
          powertrain.shiftRating = 'PERFECT LAUNCH!';
          powertrain.ratingTimer = 2.0;
          if (dragAudio) dragAudio.playBOV();
        } else if (launch === 'BURNOUT') {
          powertrain.shiftRating = 'WHEELSPIN!';
          powertrain.ratingTimer = 1.5;
          for (const s of [-0.8, 0.8]) spray.emit({x: car.position.x+s, y: 0.1, z: car.position.z+1.4}, {x:0, y:0, z: -10}, 1.2);
        }
      }
    } else if (raceState === 'RACING') {
      t += dt;
      // In NFSU2 drag, throttle is automatically pinned (WOT)
      const isWOT = !powertrain.isBlown;
      const isNos = keys[' '] || keys.Space;
      powertrain.update(dt, isWOT, false, isNos);
      lanes.update(dt);
      trafficManager.update(dt, curve);

      v = powertrain.speed;
      d += v * dt;

      // Check civilian collision
      const hit = trafficManager.checkCollision(d, lanes.xOffset);
      if (hit) {
        raceState = 'TOTALED';
        racing = false;
        powertrain.speed = 0;
        if (dragAudio) dragAudio.playCrash();
        for (let p = 0; p < 12; p++) spray.emit({x: car.position.x, y: 0.5, z: car.position.z}, {x: (Math.random()-0.5)*18, y: rnd(2,6), z: (Math.random()-0.5)*18}, 1.5);
        setTimeout(() => {
          $('menu-title').textContent = 'TOTALED!';
          $('menu-title').style.color = '#ff0033';
          $('instructions').innerHTML = '<span style="color:#ff0033;font-weight:900;">WRECKED!</span> You crashed into traffic.<br>Use <b>Arrow Left/Right</b> to dodge cars!';
          $('go').textContent = 'Try Again';
          $('msg').style.display = '';
        }, 1500);
      }

      // Check engine blowout
      if (powertrain.isBlown) {
        raceState = 'BLOWN';
        racing = false;
        for (const s of [-0.4, 0.4]) spray.emit({x: car.position.x+s, y: 0.8, z: car.position.z-1.2}, {x: 0, y: 3.5, z: -v*0.4}, 1.4);
        setTimeout(() => {
          $('menu-title').textContent = 'BLOWN ENGINE!';
          $('menu-title').style.color = '#ff0033';
          $('instructions').innerHTML = '<span style="color:#ff0033;font-weight:900;">OVERHEATED!</span> You bounced on redline too long.<br>Shift up before the needle hits the red zone!';
          $('go').textContent = 'Race Again';
          $('msg').style.display = '';
        }, 1500);
      }

      // Check finish line
      if (d >= targetDistance) {
        raceState = 'FINISHED';
        racing = false;
        const best = getBest();
        const isRecord = !best || t < best;
        if (isRecord) {
          try { localStorage.setItem(bestKey(), t); } catch(e){}
        }
        $('menu-title').textContent = 'RACE FINISHED';
        $('menu-title').style.color = '#102238';
        $('instructions').innerHTML = 'Finished in <b>' + t.toFixed(2) + ' s</b><br>' + (isRecord ? '<span style="color:#0e7c5a;font-weight:800;">★ NEW BEST TIME! ★</span>' : 'Best: ' + best.toFixed(2) + ' s');
        $('go').textContent = 'Race Again';
        $('msg').style.display = '';
      }
    } else {
      // Stopped or coasting
      v = Math.max(0, v - 15 * dt);
      d += v * dt;
    }

    off = lanes.xOffset;
    lean = lanes.roll;
    pitch += (((keys[' '] && powertrain.nosRemaining > 0) ? 0.025 : 0.008) - pitch) * dt * 6;

    // Render Drag HUD
    if (dragHud) {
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
    }
    $('time').textContent = t.toFixed(1) + ' s';

    // Engine Audio Modulation
    if (au) {
      const f = (powertrain.rpm / 60) * 2;
      for (const [o, k] of oscs) o.frequency.value = f * k;
      filt.frequency.value = (raceState === 'RACING' || keys.ArrowUp) ? 1700 : 500;
      let gainVal = (powertrain.rpm > 1050) ? 0.10 : 0.04;
      if (powertrain.rpm >= 7950) {
        // Rev limiter flutter stutter
        gainVal = (Math.sin(clock * 110) > 0) ? 0.10 : 0.01;
      }
      eg.gain.value = gainVal;
      wg.gain.value = (v / 75) ** 2 * 0.5;
      surf.gain.value = .03 + .06 * Math.max(0, Math.sin(clock * .8));
    }
  } else {
    // === CLASSIC CRUISE MODE ===
    const steer = (keys.ArrowRight ? 1 : 0) - (keys.ArrowLeft ? 1 : 0);
    const grass = Math.abs(off) > HALF - 1;

    if (racing) {
      t += dt;
      v += (keys.ArrowUp ? 22 : keys.ArrowDown ? -45 : -8) * dt;
      v = Math.max(0, Math.min(v, grass ? 16 : 55));
      off += steer * Math.min(v, 20) * .6 * dt;
      off -= (curve(d + v * dt) - curve(d)) * .6;
      off = Math.max(-12, Math.min(12, off));
      d += v * dt;

      if (d >= LEN) {
        racing = false;
        const best = getBest();
        const isRecord = !best || t < best;
        if (isRecord) {
          try { localStorage.setItem(bestKey(), t); } catch(e){}
        }
        $('menu-title').textContent = 'FINISHED';
        $('menu-title').style.color = '#102238';
        $('instructions').innerHTML = 'Finished in ' + t.toFixed(2) + ' s<br>' + (isRecord ? '<span style="color:#0e7c5a;font-weight:800;">New best time!</span>' : 'Best: ' + best.toFixed(2) + ' s');
        $('go').textContent = 'Race Again';
        $('msg').style.display = '';
      }
    } else {
      v = Math.max(0, v - 20 * dt);
      d += v * dt;
    }

    lean += (steer * Math.min(v / 20, 1) * .03 - lean) * dt * 6;
    pitch += ((keys.ArrowUp ? .012 : keys.ArrowDown && v ? -.025 : 0) - pitch) * dt * 6;

    $('time').textContent = t.toFixed(1) + ' s';
    $('speed').textContent = Math.round(v * 3.6) + ' km/h';
    $('left').textContent = Math.max(0, Math.ceil(LEN - d)) + ' m to go';

    if (au) {
      const gear = Math.min(4, v / 11.5 | 0);
      const rpm = 1100 + 4200 * (v / 11.5 - gear * .75) / 1.75 + (gear ? 0 : 300);
      const f = rpm / 60 * 2;
      for (const [o, k] of oscs) o.frequency.value = f * k;
      filt.frequency.value = keys.ArrowUp ? 1600 : 450;
      eg.gain.value = racing ? (keys.ArrowUp ? .09 : .05) : 0;
      wg.gain.value = (v / 55) ** 2 * .5;
      surf.gain.value = .04 + .09 * Math.max(0, Math.sin(clock * .8));
    }
  }

  // Common vehicle physics and rendering
  const x = curve(d) + off;
  const shake = Math.sin(clock * 47) * v * 0.00012;
  car.position.set(x, shake, -d);
  car.rotation.y = -Math.atan((curve(d + 2) - curve(d)) / 2) - (gameMode === 'drag' ? lanes.roll * 0.4 : (keys.ArrowRight ? 1 : keys.ArrowLeft ? -1 : 0) * 0.1);
  active.obj.rotation.set(-pitch, Math.PI, lean, 'YXZ');
  active.wheels.forEach(w => w.rotation.x += v * dt / active.radius);
  active.tails.forEach((m, i) => m.emissiveIntensity = active.glow[i] * (keys.ArrowDown ? 2.2 : 1));

  if (Math.abs(off) > HALF - 1 && v > 3) {
    for (const s of [-0.8, 0.8]) spray.emit({x: x + s, y: 0, z: -d + 1.4}, {x: 0, y: 0, z: -v}, Math.min(1, v / 16));
  }
  spray.update(dt);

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

  // Camera positioning
  if (!started) {
    const a = Math.sin(clock * .15) * .9 + .5;
    cam.position.set(x + Math.sin(a) * 10, 2.2, -d + Math.cos(a) * 10);
    cam.lookAt(x, .7, -d);
    cam.fov = 45;
  } else {
    // Tighter, lower drag camera angle with NOS FOV warp
    const nosFovBoost = (gameMode === 'drag' && (keys[' '] || keys.Space) && powertrain.nosRemaining > 0) ? 12 : 0;
    const baseCamY = gameMode === 'drag' ? 4.2 : 5;
    const baseCamZ = gameMode === 'drag' ? 9.2 : 10;
    cam.position.set(curve(d - 9) + off * .8 + Math.sin(clock * 9) * v * .0006, baseCamY, -d + baseCamZ);
    cam.lookAt(curve(d + 8) + off * .6, 1, -d - 8);
    cam.fov = 65 + (v / 65) * 12 + nosFovBoost;
  }
  cam.updateProjectionMatrix();

  look.o.blur = v > 15 ? .45 * v / 55 : 0;
  look.sharp(car);
  sun.follow(car.position);
  mirror.update();
  look.render();

  if (clock > 2) {
    frames++;
    slow += raw;
    if (frames === 90) {
      if (slow / 90 > 1 / 45) {
        if (ratio > 1) { ratio = Math.max(1, ratio - .25); ren.setPixelRatio(ratio); fit(); }
        else look.o.steps = 8;
      }
      frames = slow = 0;
    }
  }

  requestAnimationFrame(loop);
}

window.game = { look, car, powertrain, lanes, trafficManager };
mirror.update(true);
requestAnimationFrame(loop);
$('go').disabled = false;
$('go').textContent = 'Start Race';
