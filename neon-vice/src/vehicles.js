import * as THREE from '../vendor/three.module.min.js';
import { VEHICLES_CATALOG, WORLD_HALF } from './catalog.js';
import { buildVehicleModel, applyVehicleTuningVisuals } from './vehicle-builder.js';

export class VehicleSystem {
  constructor(scene) {
    this.scene = scene;
    this.vehicles = [];
    this.nextId = 1;
    this.explosions = [];
    this.spawnInitialCityFleet();
  }

  spawnVehicle(specId, x, z, yaw = 0, extra = {}) {
    const spec = VEHICLES_CATALOG.find((v) => v.id === specId) || VEHICLES_CATALOG[0];
    const tuning = extra.tuning || null;
    const mesh = buildVehicleModel(spec, tuning);
    mesh.position.set(x, extra.y ?? 0, z);
    mesh.rotation.y = yaw;
    this.scene.add(mesh);

    const armorLv = tuning?.armor || 1;
    const maxHp = Math.round(spec.hp * (1 + (armorLv - 1) * 0.2));

    const entity = {
      uid: this.nextId++,
      spec,
      tuning,
      mesh,
      pos: mesh.position,
      yaw,
      speed: 0,
      vx: 0,
      vz: 0,
      vy: 0,
      hp: maxHp,
      maxHp,
      driver: extra.driver || null,
      fireCooldown: 0,
      airborneTime: 0,
      driftTime: 0,
      steerAngle: 0,
      sirenPhase: Math.random() * 6,
      isDead: false
    };
    this.vehicles.push(entity);
    return entity;
  }

  applyTuningToEntity(v, tuning) {
    if (!v || !tuning) return;
    v.tuning = tuning;
    applyVehicleTuningVisuals(v.mesh, v.spec, tuning);
    const armorLv = tuning.armor || 1;
    v.maxHp = Math.round(v.spec.hp * (1 + (armorLv - 1) * 0.2));
    v.hp = Math.min(v.maxHp, Math.max(v.hp, v.maxHp));
  }

  spawnInitialCityFleet() {
    this.spawnVehicle('drift', -129, 29, 0.08);

    const spots = [
      ['sedan', -134, -40, 0],
      ['taxi', -80, -140, Math.PI / 2],
      ['muscle', -260, 120, Math.PI],
      ['convertible', 550, 160, 0],
      ['pickup', 550, -160, 0],
      ['scooter', -210, -80, 0.5],
      ['superbike', -80, -700, Math.PI / 2],
      ['suv', -810, -200, 0],
      ['monster', 240, 860, Math.PI / 2],
      ['van', 140, 720, 0],
      ['police_sedan', 20, -260, Math.PI],
      ['interceptor', 380, -20, 0],
      ['rally', -900, -880, Math.PI / 2],
      ['buggy', -1050, -880, 0],
      ['dirtbike', -740, -880, Math.PI],
      ['sportscar', 1180, 60, 0],
      ['hypercar', 1220, -80, Math.PI],
      ['swat', 500, -940, 0],
      ['apc', 540, -1010, Math.PI / 2],
      ['tank', 580, -960, Math.PI],
      ['boat', 825, 820, -Math.PI / 2],
      ['boat', 940, 30, 0],
      ['helicopter', -660, 680, 0],
      ['jet', -1120, 900, -Math.PI / 2]
    ];
    for (const [id, x, z, yaw] of spots) {
      this.spawnVehicle(id, x, z, yaw);
    }
  }

  removeVehicle(v) {
    if (!v) return;
    v.isDead = true;
    this.scene.remove(v.mesh);
    const idx = this.vehicles.indexOf(v);
    if (idx !== -1) this.vehicles.splice(idx, 1);
  }

  summonVehicleNear(specId, px, pz, pyaw, world, opts = {}) {
    const spec = VEHICLES_CATALOG.find((v) => v.id === specId) || VEHICLES_CATALOG[0];
    let sx = px - Math.sin(pyaw) * 8.5;
    let sz = pz - Math.cos(pyaw) * 8.5;
    let notice = null;

    if (spec.kind === 'boat') {
      sx = 835;
      sz = 820;
      notice = 'boatWaterHint';
    } else if (world.isWater(sx, sz)) {
      sx = 560;
      sz = 0;
    } else if (spec.kind === 'jet' || spec.kind === 'heli') {
      notice = 'airRunwayHint';
    }

    const v = this.spawnVehicle(specId, sx, sz, pyaw, opts);
    return { vehicle: v, noticeKey: notice };
  }

  updatePlayerVehicle(v, input, dt, world, audio, fx, callbacks) {
    const spec = v.spec;
    const tun = v.tuning || {};
    const engineMult = 1 + ((tun.engine || 1) - 1) * 0.08;
    const nitroStatMult = 1 + ((tun.nitro || 1) - 1) * 0.09;
    const handlingMult = 1 + ((tun.handling || 1) - 1) * 0.08;

    v.fireCooldown = Math.max(0, v.fireCooldown - dt);
    v.sirenPhase += dt * 10;

    if (v.mesh.userData.sirens?.length === 2) {
      const b = Math.sin(v.sirenPhase) > 0;
      v.mesh.userData.sirens[0].visible = b;
      v.mesh.userData.sirens[1].visible = !b;
    }

    if (spec.armed && input.shoot && v.fireCooldown <= 0) {
      v.fireCooldown = spec.id === 'tank' ? 1.05 : 0.4;
      const forwardX = -Math.sin(v.yaw);
      const forwardZ = -Math.cos(v.yaw);
      callbacks?.onFireWeapon?.(
        v.pos.x + forwardX * 4.5,
        v.pos.y + 1.85,
        v.pos.z + forwardZ * 4.5,
        forwardX,
        0,
        forwardZ,
        spec.id === 'tank' ? 'cannon' : 'rocket'
      );
      audio?.playShot(spec.id === 'tank' ? 'cannon' : 'rpg');
    }

    if (spec.kind === 'heli') {
      this._updateHeli(v, input, dt, world);
      audio?.updateEngine(true, Math.abs(v.speed) / spec.maxSpeed + v.pos.y * 0.015, true);
      return;
    }

    if (spec.kind === 'jet') {
      this._updateJet(v, input, dt, world, fx);
      audio?.updateEngine(true, Math.abs(v.speed) / spec.maxSpeed, true);
      return;
    }

    const throttle = (input.forward ? 1 : 0) - (input.backward ? 1 : 0);
    const steer = (input.left ? 1 : 0) - (input.right ? 1 : 0);
    const useNitro = Boolean(input.nitro && throttle > 0);
    const nitroMult = useNitro ? 1.42 * nitroStatMult : 1.0;

    // 2-axis Arcade Drift Physics
    const fX = -Math.sin(v.yaw);
    const fZ = -Math.cos(v.yaw);
    const rX = Math.cos(v.yaw);
    const rZ = -Math.sin(v.yaw);

    let forwardVel = v.vx * fX + v.vz * fZ;
    let lateralVel = v.vx * rX + v.vz * rZ;

    if (throttle < 0 && forwardVel > 3.5) {
      // Strong progressive braking before reversing
      forwardVel = Math.max(0, forwardVel - spec.accel * 1.9 * dt);
    } else if (throttle !== 0) {
      forwardVel += throttle * spec.accel * engineMult * nitroMult * dt;
    } else {
      forwardVel *= Math.pow(0.28, dt);
      if (Math.abs(forwardVel) < 0.18) forwardVel = 0;
    }

    const maxF = spec.maxSpeed * engineMult * nitroMult;
    forwardVel = Math.max(-spec.maxSpeed * 0.4, Math.min(maxF, forwardVel));

    v.steerAngle = THREE.MathUtils.lerp(v.steerAngle || 0, steer, Math.min(1, dt * 9));
    const speedNorm = Math.min(1, Math.abs(forwardVel) / 8.5);
    const highSpeedTaper = 1 / (1 + Math.abs(forwardVel) * 0.011);
    const turnDir = forwardVel >= -0.1 ? 1 : -1;
    v.yaw += v.steerAngle * spec.turn * handlingMult * speedNorm * highSpeedTaper * turnDir * dt;

    // Recompute forward/right after yaw change so lateral momentum creates smooth drift slip
    const nfX = -Math.sin(v.yaw);
    const nfZ = -Math.cos(v.yaw);
    const nrX = Math.cos(v.yaw);
    const nrZ = -Math.sin(v.yaw);

    const baseGrip = (spec.drift < 0.87 ? 5.0 : 8.2) * handlingMult;
    const effectiveGrip = (input.backward || input.brake) && forwardVel > 8 ? baseGrip * 0.42 : baseGrip;
    lateralVel *= Math.exp(-effectiveGrip * dt);

    v.vx = nfX * forwardVel + nrX * lateralVel;
    v.vz = nfZ * forwardVel + nrZ * lateralVel;
    v.speed = Math.hypot(v.vx, v.vz) * (forwardVel >= 0 ? 1 : -1);

    const nextX = v.pos.x + v.vx * dt;
    const nextZ = v.pos.z + v.vz * dt;

    // Reactive brake lights
    if (v.mesh.userData.brakeLights?.length) {
      const braking = throttle < 0;
      const col = braking ? 0xff2244 : 0x7f1d1d;
      for (const bl of v.mesh.userData.brakeLights) bl.material.color.setHex(col);
    }

    // Nitro exhaust flames + drift smoke/skidmarks
    if (useNitro && Math.random() < 0.65) {
      fx?.emitNitroFlame(v.pos.x - nfX * 2.3, v.pos.y + 0.55, v.pos.z - nfZ * 2.3, -nfX, -nfZ);
    }

    const slipSpeed = Math.abs(lateralVel);
    if (spec.kind !== 'boat' && v.pos.y < 0.5 && slipSpeed > 5.2 && Math.abs(forwardVel) > 10) {
      v.driftTime += dt;
      if (Math.random() < 0.55) fx?.emitDriftSmoke(v.pos.x - nfX * 1.4, v.pos.y, v.pos.z - nfZ * 1.4);
      if (Math.random() < 0.7) fx?.emitSkidmark(v.pos.x - nfX * 1.4, v.pos.y, v.pos.z - nfZ * 1.4, v.yaw);
      if (Math.random() < 0.35) audio?.playDriftScreech?.();
      if (v.driftTime >= 1.2) {
        v.driftTime -= 1.2;
        callbacks?.onDriftBonus?.(Math.round(45 + slipSpeed * 5));
      }
    } else {
      v.driftTime = Math.max(0, v.driftTime - dt * 2);
    }

    if (spec.kind === 'boat') {
      if (world.isWater(nextX, nextZ)) {
        v.pos.x = Math.max(785, Math.min(WORLD_HALF - 20, nextX));
        v.pos.z = Math.max(-WORLD_HALF + 20, Math.min(WORLD_HALF - 20, nextZ));
        if (Math.abs(v.speed) > 12 && Math.random() < 0.5) {
          fx?.emitWaterSpray(v.pos.x - nfX * 2.6, v.pos.y, v.pos.z - nfZ * 2.6);
        }
      } else {
        v.vx *= -0.25;
        v.vz *= -0.25;
      }
      v.pos.y = -0.3 + Math.sin(performance.now() * 0.004) * 0.14;
      v.mesh.rotation.y = v.yaw;
      if (v.mesh.userData.chassis) {
        v.mesh.userData.chassis.rotation.z = THREE.MathUtils.lerp(v.mesh.userData.chassis.rotation.z, steer * 0.15 * speedNorm, Math.min(1, dt * 8));
        v.mesh.userData.chassis.rotation.x = THREE.MathUtils.lerp(v.mesh.userData.chassis.rotation.x, (throttle > 0 ? 0.06 : 0), Math.min(1, dt * 6));
      }
      audio?.updateEngine(true, Math.abs(v.speed) / spec.maxSpeed, false);
      return;
    }

    const prevX = v.pos.x;
    const prevZ = v.pos.z;
    if (world.isWater(nextX, nextZ) && v.pos.y < 1.5) {
      v.vx *= -0.35;
      v.vz *= -0.35;
    } else {
      v.pos.x = nextX;
      v.pos.z = nextZ;
    }

    const hitWall = world.resolveCircleCollision(v.pos, spec.kind === 'tank' ? 2.5 : 1.75, v.pos.y);
    if (hitWall) {
      const nx = v.pos.x - nextX;
      const nz = v.pos.z - nextZ;
      const nLen = Math.hypot(nx, nz);
      if (nLen > 0.001) {
        const ux = nx / nLen;
        const uz = nz / nLen;
        const vn = v.vx * ux + v.vz * uz;
        if (vn < 0) {
          v.vx = (v.vx - vn * ux) * 0.78;
          v.vz = (v.vz - vn * uz) * 0.78;
        }
      } else {
        v.vx *= 0.6;
        v.vz *= 0.6;
      }
      if (v.pos.x === nextX && v.pos.z === nextZ) {
        v.pos.x = prevX;
        v.pos.z = prevZ;
      }
    }

    const groundH = world.getGroundHeight(v.pos.x, v.pos.z);
    if (v.pos.y > groundH + 0.15) {
      v.vy -= 26 * dt;
      v.pos.y += v.vy * dt;
      v.airborneTime += dt;
      if (v.pos.y <= groundH) {
        v.pos.y = groundH;
        v.vy = 0;
        if (v.airborneTime > 0.72) {
          callbacks?.onStunt?.(Math.min(1500, Math.round(v.airborneTime * 250)));
        }
        v.airborneTime = 0;
      }
    } else {
      const slopeJump = (groundH - v.pos.y) / Math.max(0.001, dt);
      v.pos.y = groundH;
      v.vy = Math.max(0, Math.min(26, slopeJump * 0.85));
      v.airborneTime = 0;
    }

    v.mesh.rotation.y = v.yaw;
    if (v.mesh.userData.chassis) {
      const ch = v.mesh.userData.chassis;
      const slipRoll = THREE.MathUtils.clamp(-lateralVel * 0.006, -0.1, 0.1);
      const targetRoll = spec.kind === 'moto'
        ? (v.steerAngle || 0) * 0.42 * speedNorm
        : (v.steerAngle || 0) * 0.065 * speedNorm + slipRoll;
      const targetPitch = throttle < 0 ? -0.055 : useNitro ? 0.048 : throttle > 0 ? 0.018 : 0;
      ch.rotation.z = THREE.MathUtils.lerp(ch.rotation.z, targetRoll, Math.min(1, dt * 8));
      ch.rotation.x = THREE.MathUtils.lerp(ch.rotation.x, targetPitch, Math.min(1, dt * 8));
    }

    // Spin & steer procedural wheels
    for (let i = 0; i < v.mesh.userData.wheels.length; i++) {
      const w = v.mesh.userData.wheels[i];
      if (w.children[0]) w.children[0].rotation.x -= v.speed * dt * 0.9;
      if (spec.kind !== 'moto' && i < 2) {
        w.rotation.y = THREE.MathUtils.lerp(w.rotation.y, (v.steerAngle || 0) * 0.38, Math.min(1, dt * 12));
      }
    }

    // Spin & steer GLB car wheels
    const gw = v.mesh.userData.glbWheels;
    if (gw) {
      const spinDir = v.mesh.userData.glbFacesPosZ ? 1 : -1;
      const steerYaw = (v.steerAngle || 0) * 0.42;
      for (const fw of gw.front) {
        fw.rotation.order = 'YXZ';
        fw.rotation.y = THREE.MathUtils.lerp(fw.rotation.y, steerYaw, Math.min(1, dt * 12));
        fw.rotation.x += spinDir * v.speed * dt * 1.1;
      }
      for (const rw of gw.rear) {
        rw.rotation.x += spinDir * v.speed * dt * 1.1;
      }
    }

    audio?.updateEngine(true, Math.abs(v.speed) / spec.maxSpeed, false);
  }

  _updateHeli(v, input, dt, world) {
    const spec = v.spec;
    const throttle = (input.forward ? 1 : 0) - (input.backward ? 1 : 0);
    const steer = (input.left ? 1 : 0) - (input.right ? 1 : 0);
    const lift = input.nitro || input.up ? 1 : input.brake || input.down ? -1 : 0;

    v.yaw += steer * spec.turn * dt;
    v.speed = THREE.MathUtils.lerp(v.speed, throttle * spec.maxSpeed, Math.min(1, dt * 2.5));

    const groundH = Math.max(0, world.getGroundHeight(v.pos.x, v.pos.z));
    if (lift > 0) v.vy = THREE.MathUtils.lerp(v.vy, 25, Math.min(1, dt * 4));
    else if (lift < 0) v.vy = THREE.MathUtils.lerp(v.vy, -22, Math.min(1, dt * 4));
    else if (v.pos.y > groundH + 0.5) v.vy = THREE.MathUtils.lerp(v.vy, 0, Math.min(1, dt * 5));
    else v.vy = 0;

    v.pos.y = Math.max(groundH, Math.min(130, v.pos.y + v.vy * dt));
    if (v.pos.y > groundH + 0.5 || Math.abs(v.speed) > 1) {
      v.pos.x += -Math.sin(v.yaw) * v.speed * dt;
      v.pos.z += -Math.cos(v.yaw) * v.speed * dt;
      if (v.pos.y < 26) world.resolveCircleCollision(v.pos, 2.5, v.pos.y);
      else {
        v.pos.x = Math.max(-WORLD_HALF + 30, Math.min(WORLD_HALF - 30, v.pos.x));
        v.pos.z = Math.max(-WORLD_HALF + 30, Math.min(WORLD_HALF - 30, v.pos.z));
      }
    }

    v.mesh.rotation.y = v.yaw;
    v.mesh.rotation.x = THREE.MathUtils.lerp(v.mesh.rotation.x, -throttle * 0.22, Math.min(1, dt * 6));
    v.mesh.rotation.z = THREE.MathUtils.lerp(v.mesh.rotation.z, steer * 0.25, Math.min(1, dt * 6));

    if (v.mesh.userData.mainRotor) v.mesh.userData.mainRotor.rotation.y += dt * (v.pos.y > groundH + 0.4 ? 26 : 12);
    if (v.mesh.userData.tailRotor) v.mesh.userData.tailRotor.rotation.x += dt * 32;
  }

  _updateJet(v, input, dt, world, fx) {
    const spec = v.spec;
    const throttle = (input.forward || input.nitro ? 1 : 0) - (input.backward ? 1 : 0);
    const steer = (input.left ? 1 : 0) - (input.right ? 1 : 0);
    const climb = input.nitro || input.up ? 1 : input.down ? -1 : (throttle > 0 && v.speed > 26 ? 0.65 : 0);

    v.yaw += steer * spec.turn * dt;
    const targetS = throttle > 0 ? spec.maxSpeed * (input.nitro ? 1.25 : 1.0) : (v.pos.y > 4 ? 44 : 0);
    v.speed = THREE.MathUtils.lerp(v.speed, targetS, Math.min(1, dt * (throttle > 0 ? 1.4 : 0.9)));

    const groundH = Math.max(0, world.getGroundHeight(v.pos.x, v.pos.z));
    if (v.speed > 26 && climb > 0) v.vy = THREE.MathUtils.lerp(v.vy, 28, Math.min(1, dt * 3));
    else if (climb < 0) v.vy = THREE.MathUtils.lerp(v.vy, -24, Math.min(1, dt * 3));
    else v.vy = THREE.MathUtils.lerp(v.vy, v.pos.y > 4 && v.speed < 22 ? -10 : 0, Math.min(1, dt * 4));

    v.pos.y = Math.max(groundH, Math.min(160, v.pos.y + v.vy * dt));
    v.pos.x += -Math.sin(v.yaw) * v.speed * dt;
    v.pos.z += -Math.cos(v.yaw) * v.speed * dt;
    if (v.pos.y < 16) world.resolveCircleCollision(v.pos, 3.0, v.pos.y);
    else {
      v.pos.x = Math.max(-WORLD_HALF + 40, Math.min(WORLD_HALF - 40, v.pos.x));
      v.pos.z = Math.max(-WORLD_HALF + 40, Math.min(WORLD_HALF - 40, v.pos.z));
    }

    v.mesh.rotation.y = v.yaw;
    v.mesh.rotation.x = THREE.MathUtils.lerp(v.mesh.rotation.x, v.vy * 0.015, Math.min(1, dt * 5));
    v.mesh.rotation.z = THREE.MathUtils.lerp(v.mesh.rotation.z, steer * 0.45, Math.min(1, dt * 5));

    if (v.mesh.userData.afterburner) {
      v.mesh.userData.afterburner.visible = v.speed > 18;
      v.mesh.userData.afterburner.scale.y = 0.8 + Math.random() * 0.5;
    }
    if (v.speed > 45 && Math.random() < 0.45) {
      fx?.emitNitroFlame(v.pos.x + Math.sin(v.yaw) * 4.5, v.pos.y + 1.1, v.pos.z + Math.cos(v.yaw) * 4.5, Math.sin(v.yaw), Math.cos(v.yaw));
    }
  }

  findNearestEnterable(x, z, maxDist = 7.5) {
    let best = null;
    let bestD = maxDist;
    for (const v of this.vehicles) {
      if (v.isDead) continue;
      const d = Math.hypot(v.pos.x - x, v.pos.z - z);
      if (d < bestD) {
        bestD = d;
        best = v;
      }
    }
    return best;
  }

  damageVehicle(v, amount, world, audio, onKill) {
    if (v.isDead) return false;
    v.hp -= amount;
    if (v.hp <= 0) {
      v.isDead = true;
      audio?.playExplosion();
      this.spawnExplosion(v.pos.x, v.pos.y + 1.2, v.pos.z);
      this.scene.remove(v.mesh);
      onKill?.(v);
      return true;
    }
    return false;
  }

  spawnExplosion(x, y, z) {
    const sphere = new THREE.Mesh(
      new THREE.SphereGeometry(1, 12, 10),
      new THREE.MeshBasicMaterial({ color: 0xff6b2b, transparent: true, opacity: 0.9 })
    );
    sphere.position.set(x, y, z);
    this.scene.add(sphere);
    this.explosions.push({ mesh: sphere, life: 0.48, maxLife: 0.48 });
  }

  updateExplosions(dt) {
    for (let i = this.explosions.length - 1; i >= 0; i--) {
      const e = this.explosions[i];
      e.life -= dt;
      if (e.life <= 0) {
        this.scene.remove(e.mesh);
        this.explosions.splice(i, 1);
        continue;
      }
      const p = 1 - e.life / e.maxLife;
      const s = 1.6 + p * 9.5;
      e.mesh.scale.set(s, s, s);
      e.mesh.material.opacity = (1 - p) * 0.85;
    }
  }
}
