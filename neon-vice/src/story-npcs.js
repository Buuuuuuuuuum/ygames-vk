import * as THREE from '../vendor/three.module.min.js';
import { cloneCharacterAsset, hasAsset } from './asset-loader.js';

export const STORY_NPCS = [
  {
    id: 'tony',
    letter: 'T',
    x: -121,
    z: 26,
    yaw: 0.4,
    charKey: 'char_suit',
    tintHex: 0x00f0ff,
    ringColor: 0x00f0ff,
    badgeCss: '#00f0ff',
    quests: [
      { id: 'sq_tony_1', kind: 'deliver', from: { x: -136, z: -12 }, to: { x: 550, z: 160 }, vehicle: 'convertible', reward: 3200, xp: 140, stars: 1 },
      { id: 'sq_tony_2', kind: 'clear', district: 'strip', target: { x: -80, z: -720 }, enemies: 5, reward: 5500, xp: 190, stars: 1 },
      { id: 'sq_tony_3', kind: 'deliver', from: { x: -200, z: 120 }, to: { x: 1200, z: 0 }, vehicle: 'hypercar', reward: 9500, xp: 280, stars: 2 }
    ]
  },
  {
    id: 'lucia',
    letter: 'L',
    x: 672,
    z: 12,
    yaw: -Math.PI * 0.5,
    charKey: 'char_beach',
    tintHex: 0xff2a85,
    ringColor: 0xff2a85,
    badgeCss: '#ff2a85',
    quests: [
      { id: 'sq_lucia_1', kind: 'race', waypoints: [{ x: 560, z: 0 }, { x: 560, z: -400 }, { x: 140, z: -400 }, { x: 140, z: 0 }], timeLimit: 52, reward: 4200, xp: 160, stars: 0 },
      { id: 'sq_lucia_2', kind: 'stunt', count: 2, target: { x: 640, z: -120 }, reward: 6400, xp: 210, stars: 0 },
      { id: 'sq_lucia_3', kind: 'race', waypoints: [{ x: 680, z: 0 }, { x: 860, z: 0 }, { x: 560, z: 240 }, { x: 1200, z: 0 }], timeLimit: 65, reward: 11500, xp: 300, stars: 1 }
    ]
  },
  {
    id: 'rico',
    letter: 'R',
    x: -108,
    z: -246,
    yaw: -Math.PI * 0.35,
    charKey: 'char_cyber',
    tintHex: 0x10b981,
    ringColor: 0x10b981,
    badgeCss: '#10b981',
    quests: [
      { id: 'sq_rico_1', kind: 'deliver', from: { x: -140, z: -260 }, to: { x: -900, z: -880 }, vehicle: 'rally', reward: 4500, xp: 170, stars: 1 },
      { id: 'sq_rico_2', kind: 'stunt', count: 2, target: { x: -60, z: -160 }, reward: 6800, xp: 220, stars: 0 },
      { id: 'sq_rico_3', kind: 'police_evade', minStars: 3, duration: 30, reward: 10500, xp: 290, stars: 3 }
    ]
  },
  {
    id: 'vito',
    letter: 'V',
    x: 18,
    z: 10,
    yaw: -0.5,
    charKey: 'char_suit',
    tintHex: 0xfacc15,
    ringColor: 0xfacc15,
    badgeCss: '#facc15',
    quests: [
      { id: 'sq_vito_1', kind: 'clear', district: 'downtown', target: { x: -200, z: 120 }, enemies: 5, reward: 5000, xp: 180, stars: 2 },
      { id: 'sq_vito_2', kind: 'clear', district: 'harbor', target: { x: 240, z: 880 }, enemies: 7, reward: 8800, xp: 250, stars: 2 },
      { id: 'sq_vito_3', kind: 'police_evade', minStars: 4, duration: 35, reward: 14500, xp: 340, stars: 4 }
    ]
  },
  {
    id: 'colt',
    letter: 'K',
    x: 365,
    z: -595,
    yaw: Math.PI * 0.15,
    charKey: 'char_swat',
    tintHex: 0x38bdf8,
    ringColor: 0xef4444,
    badgeCss: '#38bdf8',
    quests: [
      { id: 'sq_colt_1', kind: 'clear', district: 'desert', target: { x: -880, z: -880 }, enemies: 6, reward: 7200, xp: 220, stars: 2 },
      { id: 'sq_colt_2', kind: 'clear', district: 'airport', target: { x: -860, z: 680 }, enemies: 8, reward: 11800, xp: 300, stars: 3 },
      { id: 'sq_colt_3', kind: 'clear', district: 'military', target: { x: 540, z: -980 }, enemies: 10, reward: 18000, xp: 420, stars: 4 }
    ]
  }
];

export class StoryNpcSystem {
  constructor(scene) {
    this.scene = scene;
    this.actors = [];
    this.nearestNpc = null;
    this._buildActors();
  }

  _buildActors() {
    const markerGeo = new THREE.OctahedronGeometry(0.45, 0);
    const markerMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });

    for (const def of STORY_NPCS) {
      const group = new THREE.Group();
      group.position.set(def.x, 0, def.z);
      group.rotation.y = def.yaw;

      let charModel = null;
      if (hasAsset(def.charKey)) {
        charModel = cloneCharacterAsset(def.charKey, 1.94, def.tintHex, 0.25);
        if (charModel) {
          group.add(charModel.group);
        }
      }
      if (!charModel) {
        const body = new THREE.Mesh(
          new THREE.BoxGeometry(0.75, 1.6, 0.45),
          new THREE.MeshStandardMaterial({ color: def.ringColor, flatShading: true })
        );
        body.position.y = 0.85;
        group.add(body);
      }

      const ring = new THREE.Mesh(
        new THREE.RingGeometry(1.5, 2.05, 24),
        new THREE.MeshBasicMaterial({ color: def.ringColor, side: THREE.DoubleSide })
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.14;

      const marker = new THREE.Mesh(markerGeo, markerMat);
      marker.position.y = 2.75;

      group.add(ring, marker);
      this.scene.add(group);
      this.actors.push({ def, group, charModel, ring, marker });
    }
  }

  getQuestFor(npcId, state) {
    const def = STORY_NPCS.find((n) => n.id === npcId);
    if (!def) return null;
    const progress = (state.storyProgress && state.storyProgress[npcId]) || 0;
    const idx = Math.min(progress, def.quests.length - 1);
    const baseQuest = def.quests[idx];
    const isRepeat = progress >= def.quests.length;
    return {
      npc: def,
      chapterNum: idx + 1,
      totalChapters: def.quests.length,
      isRepeat,
      quest: {
        ...baseQuest,
        storyNpcId: def.id,
        storyChapter: idx + 1,
        reward: isRepeat ? Math.round(baseQuest.reward * 1.15) : baseQuest.reward
      }
    };
  }

  update(dt, player) {
    const pPos = player.vehicle ? player.vehicle.pos : player.pos;
    const now = performance.now() * 0.003;
    let closest = null;
    let closestD = 10.5;

    for (const a of this.actors) {
      a.charModel?.mixer?.update(dt);
      a.marker.rotation.y += dt * 2.4;
      a.marker.position.y = 2.75 + Math.sin(now + a.def.x) * 0.22;
      a.ring.rotation.z += dt * 1.1;

      const dx = pPos.x - a.def.x;
      const dz = pPos.z - a.def.z;
      const d = Math.hypot(dx, dz);
      if (d < 15) {
        a.group.rotation.y = Math.atan2(-dx, -dz);
      } else {
        a.group.rotation.y = a.def.yaw;
      }
      if (!player.vehicle && d < closestD) {
        closestD = d;
        closest = a.def;
      }
    }

    this.nearestNpc = closest;
    return closest;
  }
}
