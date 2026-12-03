import * as THREE from '../vendor/three.module.min.js';
import { cloneCharacterAsset, hasAsset } from './asset-loader.js';

export const DISTRICT_BOSSES = [
  { id: 'boss_strip', district: 'strip', x: -80, z: -780, hp: 420, reward: 12000, xp: 350, charKey: 'char_cyber', tintHex: 0xff2a85, colorCss: '#ff2a85' },
  { id: 'boss_harbor', district: 'harbor', x: 260, z: 930, hp: 540, reward: 16000, xp: 420, charKey: 'char_swat', tintHex: 0xff944d, colorCss: '#ff944d' },
  { id: 'boss_island', district: 'island', x: 1220, z: -140, hp: 680, reward: 24000, xp: 520, charKey: 'char_suit', tintHex: 0xfacc15, colorCss: '#facc15' },
  { id: 'boss_military', district: 'military', x: 560, z: -1040, hp: 900, reward: 35000, xp: 700, charKey: 'char_swat', tintHex: 0xef4444, colorCss: '#ef4444' }
];

export class BossSystem {
  constructor(scene, aiSystem, defeatedIds = []) {
    this.scene = scene;
    this.aiSystem = aiSystem;
    this.bosses = [];
    this.activeBoss = null;
    this._spawnBosses(defeatedIds);
  }

  _spawnBosses(defeatedIds = []) {
    const crownGeo = new THREE.OctahedronGeometry(0.55, 0);
    const crownMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
    const ringGeo = new THREE.RingGeometry(2.2, 3.0, 24);

    for (const def of DISTRICT_BOSSES) {
      if (defeatedIds.includes(def.id)) continue;

      let mesh;
      let charModel = null;
      if (hasAsset(def.charKey)) {
        charModel = cloneCharacterAsset(def.charKey, 2.58, def.tintHex, 0.5);
        if (charModel) mesh = charModel.group;
      }
      if (!mesh) {
        mesh = new THREE.Mesh(
          new THREE.BoxGeometry(1.1, 2.4, 0.7),
          new THREE.MeshStandardMaterial({ color: def.tintHex, flatShading: true })
        );
        mesh.position.y = 1.2;
      }
      mesh.position.set(def.x, 0, def.z);
      this.scene.add(mesh);

      const aura = new THREE.Group();
      aura.position.set(def.x, 0, def.z);
      const ring = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: def.tintHex, side: THREE.DoubleSide }));
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.16;
      const crown = new THREE.Mesh(crownGeo, crownMat);
      crown.position.y = 3.45;
      aura.add(ring, crown);
      this.scene.add(aura);

      const npc = {
        mesh,
        charModel,
        walking: false,
        pos: mesh.position,
        role: 'boss',
        bossId: def.id,
        bossDef: def,
        hp: def.hp,
        maxHp: def.hp,
        dead: false,
        shootTimer: 1.0,
        ramCd: 0,
        missionTag: true
      };
      this.aiSystem.npcs.push(npc);
      this.bosses.push({ def, npc, aura, ring, crown });
    }
  }

  update(dt, player) {
    const pPos = player.vehicle ? player.vehicle.pos : player.pos;
    const now = performance.now() * 0.003;
    let nearest = null;
    let nearestD = 70;

    for (let i = this.bosses.length - 1; i >= 0; i--) {
      const b = this.bosses[i];
      if (b.npc.dead) {
        this.scene.remove(b.aura);
        this.bosses.splice(i, 1);
        continue;
      }
      b.aura.position.set(b.npc.pos.x, b.npc.pos.y, b.npc.pos.z);
      b.ring.rotation.z += dt * 1.4;
      b.crown.rotation.y += dt * 2.5;
      b.crown.position.y = 3.45 + Math.sin(now + i) * 0.22;

      const d = Math.hypot(b.npc.pos.x - pPos.x, b.npc.pos.z - pPos.z);
      if (d < nearestD) {
        nearestD = d;
        nearest = { def: b.def, npc: b.npc };
      }
    }

    this.activeBoss = nearest;
    return nearest;
  }
}
