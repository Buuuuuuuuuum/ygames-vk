import * as THREE from '../vendor/three.module.min.js';
import { MISSIONS_CATALOG, PROPERTIES_CATALOG, DISTRICTS, STASH_CASES } from './catalog.js';
import { t } from './i18n.js';

export class MissionAndEmpireSystem {
  constructor(scene) {
    this.scene = scene;
    this.activeMission = null;

    const ringGeo = new THREE.RingGeometry(4.2, 5.6, 28);
    this.beaconRing = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: 0x00ffaa, side: THREE.DoubleSide }));
    this.beaconRing.rotation.x = -Math.PI / 2;
    this.beaconBeam = new THREE.Mesh(
      new THREE.CylinderGeometry(1.2, 2.8, 75, 12, 1, true),
      new THREE.MeshBasicMaterial({ color: 0x00ffaa, transparent: true, opacity: 0.28, side: THREE.DoubleSide })
    );
    this.beaconGroup = new THREE.Group();
    this.beaconBeam.position.y = 37.5;
    this.beaconGroup.add(this.beaconRing, this.beaconBeam);
    this.beaconGroup.visible = false;
    this.scene.add(this.beaconGroup);

    // Sleek glowing cyan flat chevron GPS indicator ahead of player
    const arrowShape = new THREE.Shape();
    arrowShape.moveTo(0, 0.72);
    arrowShape.lineTo(0.46, -0.35);
    arrowShape.lineTo(0.14, -0.15);
    arrowShape.lineTo(0, -0.45);
    arrowShape.lineTo(-0.14, -0.15);
    arrowShape.lineTo(-0.46, -0.35);
    arrowShape.closePath();
    const arrowGeo = new THREE.ExtrudeGeometry(arrowShape, { depth: 0.08, bevelEnabled: false });
    arrowGeo.rotateX(Math.PI / 2);
    this.gpsArrow = new THREE.Mesh(
      arrowGeo,
      new THREE.MeshBasicMaterial({ color: 0x00f5d4, transparent: true, opacity: 0.92 })
    );
    this.gpsArrow.visible = false;
    this.scene.add(this.gpsArrow);
  }

  getTotalIncomePerMin(state) {
    let total = 0;
    for (const id of state.ownedProperties || []) {
      const prop = PROPERTIES_CATALOG.find((p) => p.id === id);
      if (prop) total += prop.incomePerMin;
    }
    const bossMult = 1 + ((state.defeatedBosses || []).length) * 0.15;
    return Math.round(total * (state.empirePackOwned ? 2 : 1) * bossMult);
  }

  tickPassiveIncome(state, dt) {
    const ratePerMin = this.getTotalIncomePerMin(state);
    if (ratePerMin <= 0) return;
    state.pendingPassive = Math.min(350000, (state.pendingPassive || 0) + (ratePerMin / 60) * dt);
  }

  getContractByIndex(idx) {
    if (idx < MISSIONS_CATALOG.length) {
      return MISSIONS_CATALOG[idx];
    }
    const dist = DISTRICTS[idx % DISTRICTS.length];
    return {
      id: `rad_${idx}`,
      kind: idx % 2 === 0 ? 'clear' : 'drive_to',
      district: dist.id,
      target: { ...dist.center },
      enemies: 6 + (idx % 5),
      reward: 16000 + (idx % 6) * 2800,
      stars: 2
    };
  }

  startMission(idx, aiSystem, vehicleSystem) {
    const def = this.getContractByIndex(idx);
    return this.startCustomMission(def, aiSystem, vehicleSystem);
  }

  startCustomMission(def, aiSystem, vehicleSystem) {
    this.cancelMission();
    const runtime = {
      def,
      wpIdx: 0,
      timeLeft: def.timeLimit || 0,
      stuntsLeft: def.count || 0,
      evadeLeft: def.duration || 0,
      deliveryPhase: def.kind === 'deliver' ? 'pickup' : null,
      targetVehicle: null,
      npcs: []
    };

    if (def.stars > 0 && aiSystem.wantedStars < def.stars) {
      aiSystem.addHeat(def.stars === 1 ? 35 : def.stars === 2 ? 95 : def.stars === 3 ? 175 : 275);
    }

    if (def.kind === 'clear') {
      runtime.npcs = aiSystem.spawnGangWave(def.target.x, def.target.z, def.enemies || 5, true);
    } else if (def.kind === 'deliver') {
      runtime.targetVehicle = vehicleSystem.spawnVehicle(def.vehicle || 'sportscar', def.from.x, def.from.z, 0);
    }

    this.activeMission = runtime;
    return runtime;
  }

  cancelMission() {
    if (!this.activeMission) return;
    for (const npc of this.activeMission.npcs || []) {
      npc.missionTag = false;
    }
    this.activeMission = null;
    this.beaconGroup.visible = false;
  }

  getObjectivePoint() {
    if (!this.activeMission) return null;
    const m = this.activeMission;
    const d = m.def;
    if (d.kind === 'drive_to' || d.kind === 'stunt' || d.kind === 'clear') {
      if (d.kind === 'clear') {
        const alive = m.npcs.find((n) => !n.dead);
        if (alive) return { x: alive.pos.x, z: alive.pos.z };
      }
      return d.target;
    }
    if (d.kind === 'race') return d.waypoints[m.wpIdx] || null;
    if (d.kind === 'deliver') {
      if (m.deliveryPhase === 'pickup' && m.targetVehicle) {
        return { x: m.targetVehicle.pos.x, z: m.targetVehicle.pos.z };
      }
      return d.to;
    }
    return null;
  }

  getMissionHudText() {
    if (!this.activeMission) return '';
    const m = this.activeMission;
    const d = m.def;
    if (d.kind === 'drive_to') return t('miss_drive_to', { dist: t(`dist_${d.district || 'beach'}`) });
    if (d.kind === 'stunt') return t('miss_stunt', { left: m.stuntsLeft });
    if (d.kind === 'race') return t('miss_race', { done: m.wpIdx, total: d.waypoints.length }) + ` (${Math.ceil(m.timeLeft)}s)`;
    if (d.kind === 'clear') return t('miss_clear', { dist: t(`dist_${d.district}`), left: m.npcs.filter((n) => !n.dead).length });
    if (d.kind === 'deliver') return t('miss_deliver', { veh: t(`veh_${d.vehicle}`) });
    if (d.kind === 'police_evade') return t('miss_police_evade', { stars: d.minStars, sec: Math.ceil(m.evadeLeft) });
    return '';
  }

  notifyStunt() {
    if (this.activeMission?.def.kind === 'stunt') {
      this.activeMission.stuntsLeft = Math.max(0, this.activeMission.stuntsLeft - 1);
    }
  }

  update(dt, player, aiSystem, vehicleSystem, state, callbacks) {
    const pPos = player.vehicle ? player.vehicle.pos : player.pos;

    // 1. Check 50 Collectible Stash Cases
    const collected = state.collectedCases || [];
    for (const c of STASH_CASES) {
      if (collected.includes(c.id)) continue;
      if (Math.hypot(pPos.x - c.x, pPos.z - c.z) < 4.5 && pPos.y < 5) {
        collected.push(c.id);
        state.collectedCases = collected;
        callbacks?.onCaseCollected?.(c, collected.length);
      }
    }

    // Beacon & GPS Chevron (Custom GPS pin overrides active mission guidance until reached)
    const cw = callbacks?.customWaypoint || null;
    if (cw && Math.hypot(pPos.x - cw.x, pPos.z - cw.z) < 14) {
      callbacks?.onWaypointReached?.();
    }
    const obj = cw || this.getObjectivePoint();
    const targetHex = cw ? 0x00f0ff : 0x00ffaa;
    this.beaconRing.material.color.setHex(targetHex);
    this.beaconBeam.material.color.setHex(targetHex);
    this.gpsArrow.material.color.setHex(targetHex);
    if (obj) {
      this.beaconGroup.visible = true;
      this.beaconGroup.position.set(obj.x, 0.25, obj.z);
      this.beaconRing.rotation.z += dt * 1.8;

      const dx = obj.x - pPos.x;
      const dz = obj.z - pPos.z;
      const dist = Math.hypot(dx, dz) || 1;
      const offset = player.vehicle ? 4.4 : 2.1;
      this.gpsArrow.visible = true;
      this.gpsArrow.position.set(pPos.x + (dx / dist) * offset, pPos.y + 0.35, pPos.z + (dz / dist) * offset);
      this.gpsArrow.lookAt(obj.x, pPos.y + 0.35, obj.z);
    } else {
      this.beaconGroup.visible = false;
      this.gpsArrow.visible = false;
    }

    if (!this.activeMission) return;
    const m = this.activeMission;
    const d = m.def;

    if (d.kind === 'drive_to') {
      if (Math.hypot(pPos.x - d.target.x, pPos.z - d.target.z) < 12) this._completeMission(callbacks);
    } else if (d.kind === 'stunt') {
      if (m.stuntsLeft <= 0) this._completeMission(callbacks);
    } else if (d.kind === 'race') {
      m.timeLeft -= dt;
      if (m.timeLeft <= 0) {
        this.cancelMission();
        callbacks?.onMissionFail?.();
        return;
      }
      const wp = d.waypoints[m.wpIdx];
      if (wp && Math.hypot(pPos.x - wp.x, pPos.z - wp.z) < 15) {
        m.wpIdx += 1;
        if (m.wpIdx >= d.waypoints.length) this._completeMission(callbacks);
      }
    } else if (d.kind === 'clear') {
      if (m.npcs.filter((n) => !n.dead).length === 0) {
        if (d.district && !state.capturedDistricts.includes(d.district)) {
          state.capturedDistricts.push(d.district);
          const distObj = DISTRICTS.find((x) => x.id === d.district);
          callbacks?.onDistrictCaptured?.(d.district, distObj?.bounty || 3000);
        }
        this._completeMission(callbacks);
      }
    } else if (d.kind === 'deliver') {
      if (m.targetVehicle?.isDead) {
        this.cancelMission();
        callbacks?.onMissionFail?.();
        return;
      }
      if (m.deliveryPhase === 'pickup' && player.vehicle === m.targetVehicle) m.deliveryPhase = 'dropoff';
      else if (m.deliveryPhase === 'dropoff' && player.vehicle === m.targetVehicle) {
        if (Math.hypot(pPos.x - d.to.x, pPos.z - d.to.z) < 14) this._completeMission(callbacks);
      }
    } else if (d.kind === 'police_evade') {
      if (aiSystem.wantedStars >= d.minStars) {
        m.evadeLeft -= dt;
        if (m.evadeLeft <= 0) {
          aiSystem.clearWanted();
          this._completeMission(callbacks);
        }
      }
    }
  }

  _completeMission(callbacks) {
    const done = this.activeMission;
    this.activeMission = null;
    this.beaconGroup.visible = false;
    this.gpsArrow.visible = false;
    callbacks?.onMissionWin?.(done.def);
  }
}
