/**
 * Civilian Traffic Hazards and Collision Subsystem for NFSU2 Drag Mode
 */

import { LANE_OFFSETS } from './lanes.js';
import { sweptOverlap } from './race-manager.js';

export function createTrafficManager(THREE = null, scene = null, offsets=LANE_OFFSETS) {
  const manager = {
    vehicles: [],
    meshes: [],
    isTotaled: false,

    init(trackLength = 1000) {
      this.isTotaled = false;
      // Fixed layout designed to force thrilling lane transitions:
      // e.g. at 240m (lane 0), 380m (lane 1), 540m (lane 2), 690m (lane 0), 820m (lane 1), 910m (lane 2)
      const layout = [
        { lane: 0, d: 230, speed: 15.0, color: 0x334466 }, // Navy Sedan
        { lane: 1, d: 380, speed: 16.2, color: 0x888877 }, // Silver Hatchback
        { lane: 2, d: 530, speed: 14.8, color: 0x225533 }, // Forest Green Wagon
        { lane: 0, d: 680, speed: 15.5, color: 0x996633 }, // Bronze Coupe
        { lane: 1, d: 810, speed: 16.0, color: 0x444444 }, // Slate Gray Sedan
        { lane: 2, d: 910, speed: 15.0, color: 0x883322 }  // Maroon Wagon
      ];

      this.vehicles = layout.map((item,i) => ({
        lane: offsets.length===4 ? [1,2,3,0,2,1][i] : item.lane,
        d: item.d,
        prevD:item.d,
        initD: item.d,
        speed: item.speed,
        color: item.color
      }));

      // If Three.js and scene are present, build 3D vehicle models
      if (THREE && scene && this.meshes.length === 0) {
        this.buildMeshes(THREE, scene);
      }
    },

    buildMeshes(THREE, scene) {
      const bodyMat = col => new THREE.MeshStandardMaterial({ color: col, roughness: 0.4, metalness: 0.3 });
      const glassMat = new THREE.MeshPhysicalMaterial({ color: 0x111111, roughness: 0.1, metalness: 0.5 });
      const tailMat = new THREE.MeshStandardMaterial({ color: 0x660000, emissive: 0xff1100, emissiveIntensity: 1.5 });
      const wheelMat = new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: 0.9 });

      for (const v of this.vehicles) {
        const group = new THREE.Group();

        // Main vehicle body
        const bodyGeo = new THREE.BoxGeometry(1.85, 0.65, 3.65+(v.color%3)*.18);
        const bodyMesh = new THREE.Mesh(bodyGeo, bodyMat(v.color));
        bodyMesh.position.y = 0.6;
        bodyMesh.castShadow = true;
        group.add(bodyMesh);

        // Cabin / Roof
        const cabinGeo = new THREE.BoxGeometry(1.5, 0.55, 1.65+(v.color%5)*.15);
        const cabinMesh = new THREE.Mesh(cabinGeo, glassMat);
        cabinMesh.position.set(0, 1.15, -0.2);
        cabinMesh.castShadow = true;
        group.add(cabinMesh);
        const roof=new THREE.Mesh(new THREE.BoxGeometry(1.49,.08,1.65+(v.color%5)*.15),bodyMat(v.color));
        roof.position.set(0,1.44,-.2);group.add(roof);
        for(const s of [-1,1]) {
          const mirror=new THREE.Mesh(new THREE.BoxGeometry(.18,.12,.22),bodyMat(v.color));
          mirror.position.set(s*.96,1,-.65);group.add(mirror);
        }

        // Glowing red taillights
        for (const s of [-0.65, 0.65]) {
          const tailGeo = new THREE.BoxGeometry(0.35, 0.14, 0.08);
          const tailMesh = new THREE.Mesh(tailGeo, tailMat);
          tailMesh.position.set(s, 0.75, 1.91);
          group.add(tailMesh);
        }

        // Wheels
        for (const x of [-0.95, 0.95]) {
          for (const z of [-1.15, 1.15]) {
            const wheelGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.22, 12);
            wheelGeo.rotateZ(Math.PI / 2);
            const wheelMesh = new THREE.Mesh(wheelGeo, wheelMat);
            wheelMesh.position.set(x, 0.32, z);
            group.add(wheelMesh);
          }
        }

        group.visible = false;
        scene.add(group);
        this.meshes.push(group);
      }
    },

    reset() {
      this.isTotaled = false;
      for (let i = 0; i < this.vehicles.length; i++) {
        this.vehicles[i].d = this.vehicles[i].initD;
        this.vehicles[i].prevD = this.vehicles[i].initD;
      }
    },

    setVisible(visible) {
      for (const m of this.meshes) {
        m.visible = visible;
      }
    },

    update(dt, curve = null) {
      for (let i = 0; i < this.vehicles.length; i++) {
        const v = this.vehicles[i];
        v.prevD=v.d;v.d += v.speed * dt;

        if (this.meshes[i] && curve) {
          const laneX = offsets[v.lane];
          const roadX = curve(v.d);
          const y = 0.0;
          this.meshes[i].position.set(roadX + laneX, y, -v.d);

          // Align rotation with road tangent
          const tangent = (curve(v.d + 2) - curve(v.d)) / 2;
          this.meshes[i].rotation.y = -Math.atan(tangent);
        }
      }
    },

    checkCollision(playerD, playerOffset) {
      for (const v of this.vehicles) {
        const laneX = offsets[v.lane];
        const distZ = Math.abs(playerD - v.d);
        const distX = Math.abs(playerOffset - laneX);

        // Bounding cylinder / box check
        if (distX < 1.6 && distZ < 3.8) {
          this.isTotaled = true;
          return v;
        }
      }
      return null;
    },

    hitAt(d0,d1,x0,x1) {
      return this.vehicles.find(v=>sweptOverlap(x0-offsets[v.lane],x1-offsets[v.lane],
        d0-v.prevD,d1-v.d,1.6,3.8)) || null;
    },

    ahead(d,x,speed) {
      return this.vehicles.some(v=>Math.abs(x-offsets[v.lane])<1.6 && v.d>d &&
        speed>v.speed+1 && v.d-d < 9+(speed-v.speed)**2/55);
    },
    occupied(d,x) {
      return this.vehicles.some(v=>Math.abs(x-offsets[v.lane])<1.6 && Math.abs(v.d-d)<3.8);
    }
  };

  return manager;
}
