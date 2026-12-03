import * as THREE from '../vendor/three.module.min.js';

const EVENT_TYPES = ['convoy', 'street_race', 'mugger', 'supply_drop', 'cop_chase'];

export class RandomEventSystem {
  constructor(scene) {
    this.scene = scene;
    this.active = null;
    this._nextTimer = 8;
    this._cycleIdx = 0;

    // Reusable 3D Gold Event Beacon (used by Supply Drop & Street Sprint finish)
    this.beaconGroup = new THREE.Group();
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(3.8, 5.2, 24),
      new THREE.MeshBasicMaterial({ color: 0xfacc15, side: THREE.DoubleSide })
    );
    ring.rotation.x = -Math.PI / 2;
    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(1.1, 2.2, 62, 12, 1, true),
      new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.28, side: THREE.DoubleSide })
    );
    beam.position.y = 31;
    const crate = new THREE.Mesh(
      new THREE.BoxGeometry(1.8, 1.3, 1.8),
      new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0x713f12, metalness: 0.5, roughness: 0.25 })
    );
    crate.position.y = 1.1;
    this.crateMesh = crate;
    this.beaconGroup.add(ring, beam, crate);
    this.beaconGroup.visible = false;
    this.scene.add(this.beaconGroup);
  }

  getActiveEventInfo() {
    if (!this.active) return null;
    const a = this.active;
    let x = a.x;
    let z = a.z;
    if (a.targetVehicle && !a.targetVehicle.isDead) {
      x = a.targetVehicle.pos.x;
      z = a.targetVehicle.pos.z;
    } else if (a.targetNpc && !a.targetNpc.dead) {
      x = a.targetNpc.pos.x;
      z = a.targetNpc.pos.z;
    }
    return {
      type: a.type,
      x,
      z,
      timeLeft: Math.ceil(a.timeLeft),
      labelKey: `evPill_${a.type}`
    };
  }

  _clearActive(vehicleSystem = null) {
    if (!this.active) return;
    if (this.active.targetVehicle && vehicleSystem && !this.active.targetVehicle.isDead) {
      this.active.targetVehicle.isEventTarget = false;
      this.active.targetVehicle.isEventConvoy = false;
      this.active.targetVehicle.isFugitive = false;
    }
    if (this.active.copVehicle && vehicleSystem && !this.active.copVehicle.isDead) {
      vehicleSystem.removeVehicle(this.active.copVehicle);
    }
    this.beaconGroup.visible = false;
    this.active = null;
  }

  triggerNextEvent(world, player, aiSystem, vehicleSystem, callbacks) {
    this._clearActive(vehicleSystem);
    const pPos = player.vehicle ? player.vehicle.pos : player.pos;
    if (world.isWater(pPos.x, pPos.z)) return false;

    const type = EVENT_TYPES[this._cycleIdx % EVENT_TYPES.length];
    this._cycleIdx += 1;

    const nearRx = world.roadsX.reduce((best, rx) => (Math.abs(rx - pPos.x) < Math.abs(best - pPos.x) ? rx : best), world.roadsX[0]);

    if (type === 'convoy') {
      const sz = Math.max(-1050, Math.min(1050, pPos.z + (pPos.z > 0 ? -95 : 95)));
      const veh = vehicleSystem.spawnVehicle('swat', nearRx + 3.8, sz, pPos.z > 0 ? Math.PI : 0, { driver: 'traffic' });
      veh.isEventConvoy = true;
      veh.isEventTarget = true;
      aiSystem.trafficVehicles.push(veh);
      this.active = { type, x: veh.pos.x, z: veh.pos.z, timeLeft: 65, targetVehicle: veh };
      callbacks?.onEventStart?.(type);
      return true;
    }

    if (type === 'street_race') {
      const finishZ = pPos.z > 200 ? pPos.z - 250 : pPos.z + 250;
      const startZ = pPos.z + (finishZ > pPos.z ? 24 : -24);
      const yaw = finishZ > pPos.z ? Math.PI : 0;
      const rival = vehicleSystem.spawnVehicle('sportscar', nearRx - 3.8, startZ, yaw, { driver: 'traffic' });
      rival.isEventTarget = true;
      aiSystem.trafficVehicles.push(rival);
      this.beaconGroup.position.set(nearRx, 0.15, finishZ);
      this.crateMesh.visible = false;
      this.beaconGroup.visible = true;
      this.active = { type, x: nearRx, z: finishZ, timeLeft: 26, targetVehicle: rival };
      callbacks?.onEventStart?.(type);
      return true;
    }

    if (type === 'mugger') {
      const sx = nearRx + (Math.random() > 0.5 ? 9.6 : -9.6);
      const sz = Math.max(-1050, Math.min(1050, pPos.z + (pPos.z > 0 ? -42 : 42)));
      const list = aiSystem.spawnGangWave(sx, sz, 1, true, 'mugger');
      const mug = list[0];
      if (mug) {
        mug.noHeat = true;
        this.active = { type, x: mug.pos.x, z: mug.pos.z, timeLeft: 38, targetNpc: mug };
        callbacks?.onEventStart?.(type);
        return true;
      }
      return false;
    }

    if (type === 'supply_drop') {
      const sx = Math.max(-1150, Math.min(620, pPos.x + (Math.random() > 0.5 ? 80 : -80)));
      const sz = Math.max(-1150, Math.min(1150, pPos.z + (Math.random() > 0.5 ? 80 : -80)));
      if (world.isWater(sx, sz)) return false;
      aiSystem.spawnGangWave(sx, sz, 3, true, 'gang');
      this.beaconGroup.position.set(sx, world.getGroundHeight(sx, sz), sz);
      this.crateMesh.visible = true;
      this.beaconGroup.visible = true;
      this.active = { type, x: sx, z: sz, timeLeft: 55 };
      callbacks?.onEventStart?.(type);
      return true;
    }

    // cop_chase
    const fz = Math.max(-1050, Math.min(1050, pPos.z + (pPos.z > 0 ? -75 : 75)));
    const fugitive = vehicleSystem.spawnVehicle('muscle', nearRx + 3.8, fz, pPos.z > 0 ? Math.PI : 0, { driver: 'traffic' });
    fugitive.isFugitive = true;
    fugitive.isEventTarget = true;
    aiSystem.trafficVehicles.push(fugitive);
    const cop = vehicleSystem.spawnVehicle('police_sedan', nearRx + 3.8, fz + (pPos.z > 0 ? 18 : -18), pPos.z > 0 ? Math.PI : 0, { driver: 'traffic' });
    cop.isFugitive = true;
    cop.isEventTarget = true;
    aiSystem.trafficVehicles.push(cop);
    this.active = { type, x: fugitive.pos.x, z: fugitive.pos.z, timeLeft: 50, targetVehicle: fugitive, copVehicle: cop };
    callbacks?.onEventStart?.(type);
    return true;
  }

  onVehicleDestroyed(v, callbacks) {
    if (!this.active || this.active.targetVehicle !== v) return;
    if (this.active.type === 'convoy') {
      const done = this.active.type;
      this._clearActive();
      callbacks?.onEventWin?.(done, 5000, 180);
    } else if (this.active.type === 'cop_chase') {
      const done = this.active.type;
      this._clearActive();
      callbacks?.onEventWin?.(done, 3000, 130);
    }
  }

  onNpcDefeated(npc, callbacks) {
    if (!this.active || this.active.type !== 'mugger' || this.active.targetNpc !== npc) return;
    this._clearActive();
    callbacks?.onEventWin?.('mugger', 2400, 110);
  }

  update(dt, world, player, aiSystem, vehicleSystem, fx, audio, callbacks) {
    if (!this.active) {
      this._nextTimer -= dt;
      if (this._nextTimer <= 0) {
        this._nextTimer = 44;
        this.triggerNextEvent(world, player, aiSystem, vehicleSystem, callbacks);
      }
      return;
    }

    const a = this.active;
    a.timeLeft -= dt;
    if (a.timeLeft <= 0) {
      this._clearActive(vehicleSystem);
      return;
    }

    const pPos = player.vehicle ? player.vehicle.pos : player.pos;

    if (a.type === 'street_race') {
      if (Math.hypot(pPos.x - a.x, pPos.z - a.z) < 12) {
        fx?.emitBurst(a.x, 1.5, a.z, 0x00f0ff, 18);
        audio?.playCash?.();
        this._clearActive(vehicleSystem);
        callbacks?.onEventWin?.('street_race', 3500, 140);
      }
    } else if (a.type === 'supply_drop') {
      this.crateMesh.rotation.y += dt * 2.2;
      if (Math.hypot(pPos.x - a.x, pPos.z - a.z) < 5.5) {
        fx?.emitBurst(a.x, 1.5, a.z, 0xfacc15, 20);
        audio?.playCash?.();
        this._clearActive(vehicleSystem);
        callbacks?.onEventWin?.('supply_drop', 4200, 160);
      }
    } else if (a.type === 'cop_chase' && a.copVehicle?.mesh?.userData?.sirens?.length === 2) {
      const b = Math.sin(performance.now() * 0.014) > 0;
      a.copVehicle.mesh.userData.sirens[0].visible = b;
      a.copVehicle.mesh.userData.sirens[1].visible = !b;
      if (player.vehicle && a.targetVehicle && !a.targetVehicle.isDead && Math.hypot(pPos.x - a.targetVehicle.pos.x, pPos.z - a.targetVehicle.pos.z) < 4.5 && Math.abs(player.vehicle.speed) > 16) {
        vehicleSystem.damageVehicle(a.targetVehicle, 999, world, audio, () => this.onVehicleDestroyed(a.targetVehicle, callbacks));
      }
    } else if (a.type === 'convoy' && player.vehicle && a.targetVehicle && !a.targetVehicle.isDead) {
      if (Math.hypot(pPos.x - a.targetVehicle.pos.x, pPos.z - a.targetVehicle.pos.z) < 4.8 && Math.abs(player.vehicle.speed) > 20) {
        vehicleSystem.damageVehicle(a.targetVehicle, 160, world, audio, () => this.onVehicleDestroyed(a.targetVehicle, callbacks));
      }
    }
  }
}
