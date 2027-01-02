import {LANE_OFFSETS} from './lanes.js';
import {FINISH,sweptOverlap} from './race-manager.js';

// road(d, lateral) places vehicles on a bending road; twoWay puts oncoming traffic in the right-hand half;
// limit(d, dir) is the fastest a vehicle may go there.
export function createTrafficManager(THREE=null,scene=null,offsets=LANE_OFFSETS,{road=null,twoWay=false,limit=null}={}) {
  const nearMissed = new Set();
  const manager={
    vehicles:[],meshes:[],fleet:null,tailMat:null,isTotaled:false,
    init(trackLength=FINISH) {
      this.isTotaled=false;
      nearMissed.clear();
      const colors=[0x334466,0x888877,0x225533,0x996633,0x444444,0x883322,0x527987,0x704f83];
      const lanes=offsets.length===4?[1,3,0,2,1,0,3,2]:[0,2,1,0,1,2];
      this.vehicles=[];
      this.end=trackLength+110;
      if(twoWay) {
        // Keep left: lanes 0 and 1 go the player's way, 2 and 3 come toward them.
        // The player's two lanes share a speed and are staggered, so they are never blocked side by side.
        const add=(lane,d,dir,cruise)=>this.vehicles.push({lane,d,prevD:d,initD:d,dir,cruise,
          speed:dir*cruise,color:colors[this.vehicles.length%colors.length]});
        for(let d=190;d<trackLength-65;d+=260) add(0,d,1,15);
        for(let d=320;d<trackLength-65;d+=260) add(1,d,1,15);
        for(let d=340;d<trackLength+800;d+=230) add(2,d,-1,15);
        for(let d=450;d<trackLength+800;d+=210) add(3,d,-1,12);
      } else {
        // Stagger traffic so adjacent lanes remain available for passing.
        for(let d=180,i=0;d<trackLength-65;i++,d+=96+(i%4)*9) {
          this.vehicles.push({lane:lanes[i%lanes.length],d,prevD:d,initD:d,
            speed:14+(i*7%11)*.8,color:colors[i%colors.length]});
        }
      }
      if(THREE && scene) {
        if(this.fleet) this.dispose();
        this.buildMeshes(THREE,scene);
      }
    },
    buildMeshes(T,worldScene) {
      const parts=[],box=new T.BoxGeometry(1,1,1);
      const wheel=new T.CylinderGeometry(.32,.32,.22,12).rotateZ(Math.PI/2);
      const paint=new T.MeshStandardMaterial({color:0xffffff,roughness:.4,metalness:.3});
      const glass=new T.MeshStandardMaterial({color:0x17232c,roughness:.15,metalness:.45});
      const rubber=new T.MeshStandardMaterial({color:0x1a1a1a,roughness:.9});
      const tail=new T.MeshStandardMaterial({color:0x660000,emissive:0xff1100,emissiveIntensity:1.5});
      const head=new T.MeshStandardMaterial({color:0xffffff,emissive:0xfff2cc,emissiveIntensity:1.4});
      this.tailMat=tail;
      this.headMat=head;
      const body=[],cabins=[],wheels=[],tails=[],heads=[];
      this.vehicles.forEach((v,i)=>{
        const length=3.65+(v.color%3)*.18, roof=1.65+(v.color%5)*.15;
        body.push([i,0,.58,0,1.86,.62,length],[i,0,1.42,-.18,1.46,.08,roof],[i,0,.28,0,1.92,.14,length*.94]);
        cabins.push([i,0,1.14,-.18,1.48,.54,roof]);
        tails.push([i,0,.74,length/2+.01,1.38,.06,.06]); // full-width light bar
        for(const s of [-1,1]) {
          body.push([i,s*.96,1,-.65,.18,.12,.22]);
          tails.push([i,s*.66,.74,length/2,.34,.14,.08]);
          heads.push([i,s*.66,.66,-length/2,.38,.12,.08]);
          for(const z of [-1.15,1.15]) wheels.push([i,s*.95,.32,z,1,1,1]);
        }
      });
      const add=(geometry,material,entries,colored=false)=>{
        const mesh=new T.InstancedMesh(geometry,material,entries.length);
        const temp=new T.Object3D(),indices=[],locals=[];
        entries.forEach(([i,x,y,z,sx,sy,sz],n)=>{
          temp.position.set(x,y,z);temp.scale.set(sx,sy,sz);temp.updateMatrix();
          indices.push(i);locals.push(temp.matrix.clone());
          if(colored)mesh.setColorAt(n,new T.Color(this.vehicles[i].color));
        });
        mesh.visible=false;mesh.frustumCulled=false;worldScene.add(mesh);
        this.meshes.push(mesh);parts.push({mesh,indices,locals});
      };
      add(box,paint,body,true);add(box,glass,cabins);add(wheel,rubber,wheels);add(box,tail,tails);add(box,head,heads);
      const matrices=this.vehicles.map(()=>new T.Matrix4()),combined=new T.Matrix4();
      const end=this.end;
      this.fleet={update(vehicles,curve) {
        vehicles.forEach((v,i)=>{
          if(road) {
            if(v.d<-30 || v.d>end) {matrices[i].makeScale(0,0,0);return;}
            const p=road(v.d,offsets[v.lane]);
            matrices[i].makeRotationY(p.heading+(v.dir<0?Math.PI:0));
            matrices[i].setPosition(p.x,0,p.z);
            return;
          }
          const tangent=(curve(v.d+2)-curve(v.d))/2;
          matrices[i].makeRotationY(-Math.atan(tangent));
          matrices[i].setPosition(curve(v.d)+offsets[v.lane],0,-v.d);
        });
        for(const {mesh,indices,locals} of parts) {
          for(let i=0;i<indices.length;i++) {
            combined.multiplyMatrices(matrices[indices[i]],locals[i]);mesh.setMatrixAt(i,combined);
          }
          mesh.instanceMatrix.needsUpdate=true;
        }
      }};
    },
    dispose() {
      // Box geometry and materials are shared by the fleet.
      if(this.fleet) {
        const geometries=new Set(this.meshes.map(m=>m.geometry));
        const materials=new Set(this.meshes.map(m=>m.material));
        for(const m of this.meshes)m.removeFromParent();
        for(const g of geometries)g.dispose();
        for(const m of materials)m.dispose();
      }
      this.meshes=[];this.fleet=null;
    },
    reset() {
      this.isTotaled=false;
      nearMissed.clear();
      for(const v of this.vehicles) {v.d=v.initD;v.prevD=v.initD;}
    },
    setNightMode(isNight) {
      if(this.tailMat) this.tailMat.emissiveIntensity = isNight ? 3.8 : 1.5;
      if(this.headMat) this.headMat.emissiveIntensity = isNight ? 3.2 : 1.4;
    },
    setVisible(visible) {for(const m of this.meshes)m.visible=visible;},
    update(dt,curve=null) {
      for(const v of this.vehicles) {
        if(limit && v.cruise) v.speed=(v.dir||1)*Math.min(v.cruise,limit(v.d,v.dir||1));
        v.prevD=v.d;v.d+=v.speed*dt;
      }
      if(curve && this.fleet)this.fleet.update(this.vehicles,curve);
    },
    checkCollision(playerD,playerOffset) {
      for(const v of this.vehicles) {
        if(Math.abs(playerOffset-offsets[v.lane])<1.6 && Math.abs(playerD-v.d)<3.8) {
          this.isTotaled=true;return v;
        }
      }
      return null;
    },
    checkNearMiss(prevD,d,x,speed) {
      if(speed<28) return null;
      for(const v of this.vehicles) {
        if(nearMissed.has(v)) continue;
        // Oncoming cars move a lot in one frame, so compare against where they were too.
        const crossed=v.dir<0 ? prevD<=v.prevD && d>=v.d : (prevD<=v.d && d>=v.d) || (Math.abs(d-v.d)<4.2 && prevD<d);
        if(!crossed) continue;
        const gap=Math.abs(x-offsets[v.lane]);
        if(gap>=1.6 && gap<=4.0) {
          nearMissed.add(v);
          return {vehicle:v,gap};
        }
      }
      return null;
    },
    hitAt(d0,d1,x0,x1) {
      return this.vehicles.find(v=>sweptOverlap(x0-offsets[v.lane],x1-offsets[v.lane],d0-v.prevD,d1-v.d,1.6,3.8))||null;
    },
    ahead(d,x,speed) {
      return this.vehicles.some(v=>Math.abs(x-offsets[v.lane])<1.6 && v.d>d &&
        (v.d-d<6 || speed>v.speed+0.25 && v.d-d<9+(speed-v.speed)**2/55));
    },
    laneClear(d,x,speed) {
      return !this.vehicles.some(v=>Math.abs(x-offsets[v.lane])<1.6 &&
        v.d-d > -30 && v.d-d < 12+Math.max(0,speed-v.speed)**2/55+speed*.8);
    },
    occupied(d,x) {
      return this.vehicles.some(v=>Math.abs(x-offsets[v.lane])<1.6 && Math.abs(v.d-d)<3.8);
    }
  };
  return manager;
}
