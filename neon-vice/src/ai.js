import * as THREE from '../vendor/three.module.min.js';
import { WORLD_HALF } from './catalog.js';
import { cloneCharacterAsset, cloneAnimalAsset, hasAsset } from './asset-loader.js';

function createNpcVisual(role = 'gang') {
  const tintColor = role === 'police' ? 0x1d4ed8 : role === 'swat' ? 0x0f172a : role === 'mugger' ? 0xef4444 : 0xff007f;
  const charKey = role === 'police' ? 'char_suit' : role === 'swat' ? 'char_swat' : role === 'mugger' ? 'char_cyber' : 'char_casual';
  const tintStr = role === 'swat' ? 0 : role === 'police' ? 0.35 : role === 'mugger' ? 0.55 : 0.28;

  if (hasAsset(charKey)) {
    const cloned = cloneCharacterAsset(charKey, 1.92, tintColor, tintStr);
    if (cloned) {
      return { mesh: cloned.group, charModel: cloned };
    }
  }

  const g = new THREE.Group();
  const bodyColor = role === 'police' ? 0x1d4ed8 : role === 'swat' ? 0x0f172a : role === 'mugger' ? 0xef4444 : 0xff007f;
  const visorColor = role === 'police' ? 0x00f0ff : role === 'swat' ? 0xef4444 : 0xffe066;

  const torso = new THREE.Mesh(
    new THREE.BoxGeometry(0.7, 1.0, 0.42),
    new THREE.MeshStandardMaterial({ color: bodyColor, flatShading: true })
  );
  torso.position.y = 1.1;
  const head = new THREE.Mesh(
    new THREE.BoxGeometry(0.46, 0.46, 0.46),
    new THREE.MeshStandardMaterial({ color: 0xf1c27d, flatShading: true })
  );
  head.position.y = 1.85;
  const visor = new THREE.Mesh(
    new THREE.BoxGeometry(0.5, 0.14, 0.18),
    new THREE.MeshBasicMaterial({ color: visorColor })
  );
  visor.position.set(0, 1.88, -0.2);
  const legs = new THREE.Mesh(
    new THREE.BoxGeometry(0.55, 0.75, 0.36),
    new THREE.MeshStandardMaterial({ color: 0x111827, flatShading: true })
  );
  legs.position.y = 0.38;

  g.add(legs, torso, head, visor);
  return { mesh: g, charModel: null };
}

const PED_TINTS = [null, 0xff2a85, 0x00f0ff, 0xfacc15, 0x22c55e, 0xa855f7, 0xf97316];
const TRAFFIC_POOL = ['sedan', 'taxi', 'convertible', 'pickup', 'suv', 'muscle', 'van', 'sportscar'];

export class AISystem {
  constructor(scene) {
    this.scene = scene;
    this.npcs = [];
    this.pedestrians = [];
    this.animals = [];
    this.cashDrops = [];
    this.heat = 0; // 0..500
    this.wantedStars = 0;
    this.evadeTimer = 0;
    this._trafficSpawnTimer = 0;
    this._pedSpawnTimer = 0;
    this._animalSpawnTimer = 0;
    this._policeSpawnTimer = 0;
    this._gangPatrolTimer = 8;
    this._lastTrafficHornAt = 0;
    this.trafficVehicles = [];
    this.policeVehicles = [];
    this._cashGeo = new THREE.BoxGeometry(0.85, 0.42, 0.52);
    this._cashMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x065f46, roughness: 0.3 });
    this._cashRingGeo = new THREE.RingGeometry(0.75, 1.0, 14);
    this._cashRingMat = new THREE.MeshBasicMaterial({ color: 0x4ade80, side: THREE.DoubleSide });
  }

  addHeat(amount) {
    this.heat = Math.min(500, this.heat + amount);
    this.evadeTimer = 14;
    this._syncStars();
  }

  clearWanted(vehicleSystem = null) {
    this.heat = 0;
    this.wantedStars = 0;
    this.evadeTimer = 0;
    for (const pv of this.policeVehicles) {
      if (vehicleSystem) vehicleSystem.removeVehicle(pv);
      else pv.driver = null;
    }
    this.policeVehicles = [];
  }

  _syncStars() {
    if (this.heat >= 380) this.wantedStars = 5;
    else if (this.heat >= 260) this.wantedStars = 4;
    else if (this.heat >= 160) this.wantedStars = 3;
    else if (this.heat >= 80) this.wantedStars = 2;
    else if (this.heat >= 25) this.wantedStars = 1;
    else this.wantedStars = 0;
  }

  alertNearbyPeds(origin, radius = 22) {
    if (!origin) return;
    for (const p of this.pedestrians) {
      const dx = p.pos.x - origin.x;
      const dz = p.pos.z - origin.z;
      const d = Math.hypot(dx, dz);
      if (d < radius) {
        p.panicTimer = 3.8;
        p.yaw = Math.atan2(-dx, -dz) + (Math.random() - 0.5) * 0.4;
        if (p.charModel?.actions?.sprint) {
          p.charModel.actions.idle?.stop();
          p.charModel.actions.walk?.stop();
          p.charModel.actions.sprint.reset().fadeIn(0.15).play();
        }
      }
    }
  }

  spawnExDriverPed(x, z, yaw, world) {
    const keys = ['char_casual', 'char_suit', 'char_beach'];
    const key = keys[Math.floor(Math.random() * keys.length)];
    if (!hasAsset(key)) return;
    const tint = PED_TINTS[Math.floor(Math.random() * PED_TINTS.length)];
    const cloned = cloneCharacterAsset(key, 1.82, tint, tint ? 0.35 : 0);
    if (!cloned) return;
    const sx = x + Math.cos(yaw) * 2.2;
    const sz = z - Math.sin(yaw) * 2.2;
    cloned.group.position.set(sx, world.getGroundHeight(sx, sz), sz);
    const fleeYaw = yaw + Math.PI * 0.5;
    if (cloned.actions?.sprint || cloned.actions?.walk) {
      cloned.actions.idle?.stop();
      (cloned.actions.sprint || cloned.actions.walk).reset().play();
    }
    this.scene.add(cloned.group);
    this.pedestrians.push({
      mesh: cloned.group,
      charModel: cloned,
      pos: cloned.group.position,
      yaw: fleeYaw,
      archetype: 'walker',
      speed: 2.7,
      panicTimer: 4.5
    });
  }

  spawnStreetCashDrop(x, z, amount = 250) {
    if (this.cashDrops.length >= 24) return;
    const g = new THREE.Group();
    const box = new THREE.Mesh(this._cashGeo, this._cashMat);
    box.position.y = 0.65;
    const ring = new THREE.Mesh(this._cashRingGeo, this._cashRingMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.14;
    g.add(box, ring);
    g.position.set(x, 0, z);
    this.scene.add(g);
    this.cashDrops.push({ mesh: g, box, x, z, amount, life: 45 });
  }

  updateCashDrops(dt, pPos, onCollect) {
    for (let i = this.cashDrops.length - 1; i >= 0; i--) {
      const c = this.cashDrops[i];
      c.life -= dt;
      c.box.rotation.y += dt * 3.0;
      if (Math.hypot(c.x - pPos.x, c.z - pPos.z) < 3.6) {
        this.scene.remove(c.mesh);
        this.cashDrops.splice(i, 1);
        onCollect?.(c.amount);
        continue;
      }
      if (c.life <= 0) {
        this.scene.remove(c.mesh);
        this.cashDrops.splice(i, 1);
      }
    }
  }

  seedInitialCrowd(world, player, vehicleSystem) {
    const pPos = player.vehicle ? player.vehicle.pos : player.pos;
    // Populate 9 traffic cars on visible Downtown avenues on frame 1
    const presetTraffic = [
      { x: -136.2, z: -22, yaw: 0, id: 'taxi' },
      { x: -143.8, z: -55, yaw: Math.PI, id: 'sedan' },
      { x: -136.2, z: -95, yaw: 0, id: 'convertible' },
      { x: -143.8, z: -150, yaw: Math.PI, id: 'muscle' },
      { x: -92, z: -116.2, yaw: -Math.PI / 2, id: 'sportscar' },
      { x: -185, z: -123.8, yaw: Math.PI / 2, id: 'suv' },
      { x: -136.2, z: 92, yaw: 0, id: 'van' },
      { x: 136.2, z: -40, yaw: 0, id: 'pickup' },
      { x: -143.8, z: 18, yaw: Math.PI, id: 'convertible' }
    ];
    for (const pt of presetTraffic) {
      if (Math.hypot(pt.x - pPos.x, pt.z - pPos.z) < 220) {
        const car = vehicleSystem.spawnVehicle(pt.id, pt.x, pt.z, pt.yaw, { driver: 'traffic' });
        car.turnCooldown = 2.0;
        car.blockedTimer = 0;
        this.trafficVehicles.push(car);
      }
    }

    // Populate 10 varied pedestrians right along nearby sidewalks on frame 1
    const presetPeds = [
      { x: -130.5, z: 16, yaw: 0, key: 'char_beach', archetype: 'walker' },
      { x: -130.5, z: -12, yaw: Math.PI, key: 'char_suit', archetype: 'walker' },
      { x: -149.2, z: 6, yaw: 0, key: 'char_casual', archetype: 'walker' },
      { x: -149.2, z: -32, yaw: Math.PI, key: 'char_cyber', archetype: 'jogger' },
      { x: -129.0, z: 42, yaw: 0.3, key: 'char_casual', archetype: 'hangout' },
      { x: -127.6, z: 43, yaw: -2.6, key: 'char_beach', archetype: 'hangout' }
    ];
    for (const pp of presetPeds) {
      if (!hasAsset(pp.key)) continue;
      const tint = PED_TINTS[Math.floor(Math.random() * PED_TINTS.length)];
      const cloned = cloneCharacterAsset(pp.key, 1.84, tint, tint ? 0.38 : 0);
      if (!cloned) continue;
      cloned.group.position.set(pp.x, world.getGroundHeight(pp.x, pp.z), pp.z);
      if (pp.archetype === 'hangout') {
        cloned.actions.idle?.reset().play();
      } else {
        const act = pp.archetype === 'jogger' ? (cloned.actions?.sprint || cloned.actions?.walk) : cloned.actions?.walk;
        if (act) {
          cloned.actions.idle?.stop();
          act.reset().play();
        }
      }
      this.scene.add(cloned.group);
      this.pedestrians.push({
        mesh: cloned.group,
        charModel: cloned,
        pos: cloned.group.position,
        yaw: pp.yaw,
        archetype: pp.archetype,
        speed: pp.archetype === 'hangout' ? 0 : pp.archetype === 'jogger' ? 4.4 : 2.5 + Math.random() * 0.9,
        panicTimer: 0
      });
    }
    for (let i = 0; i < 4; i++) {
      this._spawnSidewalkPed(world, pPos, 18, 80);
    }
  }

  _spawnTrafficCar(world, pPos, vehicleSystem, minD = 55, maxD = 185) {
    if (this.trafficVehicles.length >= 18 || vehicleSystem.vehicles.length >= 75) return false;
    const nearX = world.roadsX.filter((rx) => Math.abs(rx - pPos.x) < 185);
    const nearZ = world.roadsZ.filter((rz) => Math.abs(rz - pPos.z) < 185);
    const useX = nearX.length > 0 && (nearZ.length === 0 || Math.random() > 0.45);
    if (!useX && nearZ.length === 0) return false;

    let sx;
    let sz;
    let yaw;
    if (useX) {
      const rx = nearX[Math.floor(Math.random() * nearX.length)];
      const forward = Math.random() > 0.5;
      yaw = forward ? 0 : Math.PI;
      sx = rx + (forward ? 3.8 : -3.8);
      sz = Math.max(-1080, Math.min(1080, pPos.z + (Math.random() > 0.5 ? 1 : -1) * (minD + Math.random() * (maxD - minD))));
    } else {
      const rz = nearZ[Math.floor(Math.random() * nearZ.length)];
      const east = Math.random() > 0.5;
      yaw = east ? -Math.PI / 2 : Math.PI / 2;
      sx = Math.max(-1080, Math.min(720, pPos.x + (Math.random() > 0.5 ? 1 : -1) * (minD + Math.random() * (maxD - minD))));
      sz = rz + (east ? 3.8 : -3.8);
    }

    if (world.isWater(sx, sz)) return false;
    const probe = new THREE.Vector3(sx, 0, sz);
    if (world.resolveCircleCollision(probe, 2.0, 0)) return false;
    for (const v of vehicleSystem.vehicles) {
      if (!v.isDead && Math.hypot(v.pos.x - sx, v.pos.z - sz) < 19) return false;
    }

    const pick = TRAFFIC_POOL[Math.floor(Math.random() * TRAFFIC_POOL.length)];
    const car = vehicleSystem.spawnVehicle(pick, sx, sz, yaw, { driver: 'traffic' });
    car.turnCooldown = 2.0;
    car.blockedTimer = 0;
    this.trafficVehicles.push(car);
    return true;
  }

  _spawnSidewalkPed(world, pPos, minD = 18, maxD = 88) {
    if (this.pedestrians.length >= 14) return false;
    const keys = ['char_casual', 'char_beach', 'char_suit', 'char_cyber'];
    const key = keys[Math.floor(Math.random() * keys.length)];
    if (!hasAsset(key)) return false;

    const nearX = world.roadsX.filter((rx) => Math.abs(rx - pPos.x) < 95);
    const nearZ = world.roadsZ.filter((rz) => Math.abs(rz - pPos.z) < 95);
    let sx;
    let sz;
    let yaw;
    if (nearX.length > 0 && (nearZ.length === 0 || Math.random() > 0.45)) {
      const rx = nearX[Math.floor(Math.random() * nearX.length)];
      sx = rx + (Math.random() > 0.5 ? 9.6 : -9.6);
      sz = Math.max(-1080, Math.min(1080, pPos.z + (Math.random() > 0.5 ? 1 : -1) * (minD + Math.random() * (maxD - minD))));
      yaw = Math.random() > 0.5 ? 0 : Math.PI;
    } else if (nearZ.length > 0) {
      const rz = nearZ[Math.floor(Math.random() * nearZ.length)];
      sx = Math.max(-1080, Math.min(720, pPos.x + (Math.random() > 0.5 ? 1 : -1) * (minD + Math.random() * (maxD - minD))));
      sz = rz + (Math.random() > 0.5 ? 9.6 : -9.6);
      yaw = Math.random() > 0.5 ? Math.PI / 2 : -Math.PI / 2;
    } else {
      const ang = Math.random() * Math.PI * 2;
      const d = minD + Math.random() * (maxD - minD);
      sx = pPos.x + Math.cos(ang) * d;
      sz = pPos.z + Math.sin(ang) * d;
      yaw = ang;
    }

    if (world.isWater(sx, sz) || Math.hypot(sx - pPos.x, sz - pPos.z) > 130) return false;
    const probe = new THREE.Vector3(sx, 0, sz);
    if (world.resolveCircleCollision(probe, 0.8, 0)) return false;

    const tint = PED_TINTS[Math.floor(Math.random() * PED_TINTS.length)];
    const cloned = cloneCharacterAsset(key, 1.82, tint, tint ? 0.38 : 0);
    if (!cloned) return false;

    const roll = Math.random();
    const archetype = roll < 0.18 ? 'jogger' : roll < 0.32 ? 'hangout' : 'walker';
    cloned.group.position.set(sx, world.getGroundHeight(sx, sz), sz);
    if (archetype === 'hangout') {
      cloned.actions.idle?.reset().play();
    } else {
      const act = archetype === 'jogger' ? (cloned.actions?.sprint || cloned.actions?.walk) : cloned.actions?.walk;
      if (act) {
        cloned.actions.idle?.stop();
        act.reset().play();
      }
    }
    this.scene.add(cloned.group);
    this.pedestrians.push({
      mesh: cloned.group,
      charModel: cloned,
      pos: cloned.group.position,
      yaw,
      archetype,
      speed: archetype === 'hangout' ? 0 : archetype === 'jogger' ? 4.4 : 2.3 + Math.random() * 1.25,
      panicTimer: 0
    });
    return true;
  }

  spawnGangWave(cx, cz, count = 4, missionTag = true, role = 'gang') {
    const created = [];
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const dist = 10 + Math.random() * 14;
      const x = Math.max(-WORLD_HALF + 40, Math.min(WORLD_HALF - 40, cx + Math.cos(ang) * dist));
      const z = Math.max(-WORLD_HALF + 40, Math.min(WORLD_HALF - 40, cz + Math.sin(ang) * dist));
      const vis = createNpcVisual(role);
      const mesh = vis.mesh;
      mesh.position.set(x, 0, z);
      this.scene.add(mesh);
      const npc = {
        mesh,
        charModel: vis.charModel,
        walking: false,
        pos: mesh.position,
        role,
        hp: role === 'mugger' ? 50 : 75,
        dead: false,
        shootTimer: 1.0 + Math.random(),
        missionTag
      };
      this.npcs.push(npc);
      created.push(npc);
    }
    return created;
  }

  damageNpc(npc, amount, weaponSystem, callbacks) {
    if (npc.dead) return false;
    npc.hp -= amount;
    weaponSystem?.spawnSparks(npc.pos.x, npc.pos.y + 1.2, npc.pos.z, 0xffe066, 5);
    if (npc.hp <= 0) {
      npc.dead = true;
      this.scene.remove(npc.mesh);
      if (!npc.noHeat) {
        this.addHeat(npc.role === 'police' || npc.role === 'swat' ? 40 : 18);
      }
      if (npc.role === 'gang') {
        this.spawnStreetCashDrop(npc.pos.x, npc.pos.z, 220 + Math.floor(Math.random() * 180));
      }
      callbacks?.onNpcDefeated?.(npc);
      return true;
    }
    return false;
  }

  update(dt, world, player, vehicleSystem, weaponSystem, callbacks, audio = null) {
    const pPos = player.vehicle ? player.vehicle.pos : player.pos;

    // 1. Living 2-Way City Traffic (up to 18 active cars around player, clean rotation)
    this._trafficSpawnTimer -= dt;
    for (let i = this.trafficVehicles.length - 1; i >= 0; i--) {
      const v = this.trafficVehicles[i];
      if (v.isDead || v.driver !== 'traffic' || Math.hypot(v.pos.x - pPos.x, v.pos.z - pPos.z) > 240) {
        if (v.driver === 'traffic' && !v.isDead && !v.isEventTarget) {
          vehicleSystem.removeVehicle(v);
        }
        this.trafficVehicles.splice(i, 1);
        continue;
      }

      const dirX = -Math.sin(v.yaw);
      const dirZ = -Math.cos(v.yaw);

      let blockedAhead = false;
      let blockedByPlayer = false;
      const dPlayer = Math.hypot(pPos.x - v.pos.x, pPos.z - v.pos.z);
      if (dPlayer < 13 && (pPos.x - v.pos.x) * dirX + (pPos.z - v.pos.z) * dirZ > 0) {
        blockedAhead = true;
        blockedByPlayer = true;
      } else {
        for (const other of this.trafficVehicles) {
          if (other === v) continue;
          const dx = other.pos.x - v.pos.x;
          const dz = other.pos.z - v.pos.z;
          const dist = Math.hypot(dx, dz);
          if (dist < 13 && (dx * dirX + dz * dirZ) / Math.max(1, dist) > 0.72) {
            blockedAhead = true;
            break;
          }
        }
      }

      if (blockedByPlayer && player.vehicle && !v.isEventTarget) {
        v.blockedTimer = (v.blockedTimer || 0) + dt;
        const nowMs = performance.now();
        if (v.blockedTimer > 1.8 && nowMs - this._lastTrafficHornAt > 4500) {
          v.blockedTimer = 0;
          this._lastTrafficHornAt = nowMs;
          audio?.playHorn?.();
        }
      } else {
        v.blockedTimer = 0;
      }

      const baseCruise = v.isEventConvoy ? 18 : v.isFugitive ? 26 : 15.5;
      const targetSpd = blockedAhead && !v.isFugitive ? 0 : baseCruise;
      v.speed = THREE.MathUtils.lerp(v.speed || 0, targetSpd, Math.min(1, dt * 6));
      v.pos.x += dirX * v.speed * dt;
      v.pos.z += dirZ * v.speed * dt;

      v.turnCooldown = Math.max(0, (v.turnCooldown || 0) - dt);
      if (v.turnCooldown <= 0 && Math.abs(v.speed) > 8) {
        const atX = world.roadsX.some((rx) => Math.abs(v.pos.x - rx) < 1.2);
        const atZ = world.roadsZ.some((rz) => Math.abs(v.pos.z - rz) < 1.2);
        if (atX && atZ && Math.random() < 0.28) {
          v.yaw += Math.random() > 0.5 ? Math.PI * 0.5 : -Math.PI * 0.5;
          v.turnCooldown = 4.5;
        }
      }

      if (world.resolveCircleCollision(v.pos, 1.85, 0) || world.isWater(v.pos.x, v.pos.z)) {
        v.yaw += Math.PI * 0.5;
      }
      v.pos.y = world.getGroundHeight(v.pos.x, v.pos.z);
      v.mesh.rotation.y = v.yaw;

      const gw = v.mesh.userData?.glbWheels;
      if (gw && Math.abs(v.speed) > 0.5) {
        const spinDir = v.mesh.userData.glbFacesPosZ ? 1 : -1;
        for (const fw of gw.front) fw.rotation.x += spinDir * v.speed * dt * 1.1;
        for (const rw of gw.rear) rw.rotation.x += spinDir * v.speed * dt * 1.1;
      }
    }

    if (this._trafficSpawnTimer <= 0 && this.trafficVehicles.length < 18) {
      this._trafficSpawnTimer = 0.45;
      this._spawnTrafficCar(world, pPos, vehicleSystem);
    }

    // 1b. Bustling Sidewalk Pedestrians (up to 14 active citizens + joggers + hangouts)
    this._pedSpawnTimer -= dt;
    const carFast = player.vehicle && Math.abs(player.vehicle.speed) > 12;
    for (let i = this.pedestrians.length - 1; i >= 0; i--) {
      const p = this.pedestrians[i];
      const distP = Math.hypot(p.pos.x - pPos.x, p.pos.z - pPos.z);
      if (distP > 108) {
        this.scene.remove(p.mesh);
        this.pedestrians.splice(i, 1);
        continue;
      }

      if (carFast && distP < 9.5 && p.panicTimer <= 0) {
        p.panicTimer = 3.4;
        p.yaw = Math.atan2(-(p.pos.x - pPos.x), -(p.pos.z - pPos.z));
        if (p.charModel?.actions?.sprint) {
          p.charModel.actions.idle?.stop();
          p.charModel.actions.walk?.stop();
          p.charModel.actions.sprint.reset().fadeIn(0.15).play();
        }
      }

      let curSpeed = p.speed;
      if (p.panicTimer > 0) {
        p.panicTimer -= dt;
        curSpeed = 6.2;
        if (p.panicTimer <= 0) {
          p.charModel?.actions?.sprint?.stop();
          if (p.archetype === 'hangout') p.charModel?.actions?.idle?.reset().play();
          else if (p.archetype === 'jogger') (p.charModel?.actions?.sprint || p.charModel?.actions?.walk)?.reset().play();
          else p.charModel?.actions?.walk?.reset().play();
        }
      }

      if (curSpeed > 0.05) {
        p.pos.x += (-Math.sin(p.yaw)) * curSpeed * dt;
        p.pos.z += (-Math.cos(p.yaw)) * curSpeed * dt;
        if (world.resolveCircleCollision(p.pos, 0.55, 0) || world.isWater(p.pos.x, p.pos.z)) {
          p.yaw += Math.PI * 0.5;
        }
      }
      p.pos.y = world.getGroundHeight(p.pos.x, p.pos.z);
      p.mesh.rotation.y = p.yaw;
      if (distP < 68) p.charModel?.mixer?.update(dt);
    }

    if (this._pedSpawnTimer <= 0 && this.pedestrians.length < 14) {
      this._pedSpawnTimer = 0.45;
      this._spawnSidewalkPed(world, pPos);
    }

    // 1c. Periodic Ambient Street Gang Crew (non-mission rival crew dropping street cash)
    this._gangPatrolTimer -= dt;
    if (this._gangPatrolTimer <= 0) {
      this._gangPatrolTimer = 26;
      const ambientCount = this.npcs.filter((n) => !n.missionTag && n.role === 'gang').length;
      if (ambientCount === 0 && !world.isWater(pPos.x, pPos.z)) {
        const ang = Math.random() * Math.PI * 2;
        const gx = pPos.x + Math.cos(ang) * 72;
        const gz = pPos.z + Math.sin(ang) * 72;
        if (!world.isWater(gx, gz)) {
          this.spawnGangWave(gx, gz, 3, false, 'gang');
        }
      }
    }

    // 1d. Live Wildlife & Dogs (up to 6 around player)
    this._animalSpawnTimer -= dt;
    for (let i = this.animals.length - 1; i >= 0; i--) {
      const a = this.animals[i];
      const distA = Math.hypot(a.pos.x - pPos.x, a.pos.z - pPos.z);
      if (distA > 125) {
        this.scene.remove(a.mesh);
        this.animals.splice(i, 1);
        continue;
      }
      if (distA < 8.5) {
        a.yaw = Math.atan2(-(a.pos.x - pPos.x), -(a.pos.z - pPos.z));
      } else {
        a.turnTimer -= dt;
        if (a.turnTimer <= 0) {
          a.turnTimer = 2.5 + Math.random() * 3.0;
          a.yaw += (Math.random() - 0.5) * 1.4;
        }
      }
      const spd = distA < 9 ? a.speed * 2.1 : a.speed;
      a.pos.x += (-Math.sin(a.yaw)) * spd * dt;
      a.pos.z += (-Math.cos(a.yaw)) * spd * dt;
      if (world.resolveCircleCollision(a.pos, 0.75, 0) || world.isWater(a.pos.x, a.pos.z)) {
        a.yaw += Math.PI * 0.75;
      }
      a.pos.y = world.getGroundHeight(a.pos.x, a.pos.z);
      a.mesh.rotation.y = a.yaw;
      if (distA < 68) a.model?.mixer?.update(dt * (distA < 9 ? 1.8 : 1.0));
    }

    if (this._animalSpawnTimer <= 0 && this.animals.length < 6) {
      this._animalSpawnTimer = 0.85;
      const ang = Math.random() * Math.PI * 2;
      const distR = 22 + Math.random() * 75;
      const ax = Math.max(-WORLD_HALF + 50, Math.min(WORLD_HALF - 50, pPos.x + Math.cos(ang) * distR));
      const az = Math.max(-WORLD_HALF + 50, Math.min(WORLD_HALF - 50, pPos.z + Math.sin(ang) * distR));
      if (!world.isWater(ax, az)) {
        const isRural = ax < -420;
        const pool = isRural ? ['ani_deer', 'ani_cow', 'ani_horse'] : ['ani_dog', 'ani_deer'];
        const key = pool[Math.floor(Math.random() * pool.length)];
        if (hasAsset(key)) {
          const h = key === 'ani_dog' ? 0.92 : key === 'ani_horse' ? 1.85 : key === 'ani_cow' ? 1.6 : 1.55;
          const cloned = cloneAnimalAsset(key, h);
          if (cloned) {
            cloned.group.position.set(ax, 0, az);
            this.scene.add(cloned.group);
            this.animals.push({
              mesh: cloned.group,
              model: cloned,
              pos: cloned.group.position,
              yaw: Math.random() * Math.PI * 2,
              speed: key === 'ani_dog' ? 3.2 : 2.1,
              turnTimer: 2 + Math.random() * 3
            });
          }
        }
      }
    }

    // 2. Wanted Police Escalation
    if (this.wantedStars > 0) {
      this._policeSpawnTimer -= dt;
      const maxPolice = Math.min(4, this.wantedStars);
      this.policeVehicles = this.policeVehicles.filter((pv) => !pv.isDead && pv.driver === 'police');

      if (this._policeSpawnTimer <= 0 && this.policeVehicles.length < maxPolice) {
        this._policeSpawnTimer = 3.5;
        const ang = Math.random() * Math.PI * 2;
        const sx = Math.max(-WORLD_HALF + 40, Math.min(WORLD_HALF - 40, pPos.x + Math.cos(ang) * 85));
        const sz = Math.max(-WORLD_HALF + 40, Math.min(WORLD_HALF - 40, pPos.z + Math.sin(ang) * 85));
        if (!world.isWater(sx, sz)) {
          const policeSpec = this.wantedStars >= 4 ? 'swat' : this.wantedStars >= 3 ? 'interceptor' : 'police_sedan';
          const pv = vehicleSystem.spawnVehicle(policeSpec, sx, sz, 0, { driver: 'police' });
          this.policeVehicles.push(pv);
        }
      }

      let anyClose = false;
      for (const pv of this.policeVehicles) {
        const dx = pPos.x - pv.pos.x;
        const dz = pPos.z - pv.pos.z;
        const dist = Math.hypot(dx, dz);
        if (dist < 110) anyClose = true;

        pv.sirenPhase += dt * 12;
        if (pv.mesh.userData.sirens?.length === 2) {
          const b = Math.sin(pv.sirenPhase) > 0;
          pv.mesh.userData.sirens[0].visible = b;
          pv.mesh.userData.sirens[1].visible = !b;
        }

        const desiredYaw = Math.atan2(-dx, -dz);
        pv.yaw = desiredYaw;
        const chaseSpeed = Math.min(pv.spec.maxSpeed * 0.72, 24 + this.wantedStars * 3);
        if (dist > 7) {
          pv.pos.x += (-Math.sin(pv.yaw)) * chaseSpeed * dt;
          pv.pos.z += (-Math.cos(pv.yaw)) * chaseSpeed * dt;
          if (!world.isWater(pv.pos.x, pv.pos.z)) {
            world.resolveCircleCollision(pv.pos, 1.9, pv.pos.y);
          }
          pv.pos.y = world.getGroundHeight(pv.pos.x, pv.pos.z);
        } else {
          pv.fireCooldown = Math.max(0, (pv.fireCooldown || 0) - dt);
          if (pv.fireCooldown <= 0) {
            pv.fireCooldown = 1.4;
            callbacks?.onPlayerHit?.(6 + this.wantedStars * 2);
          }
        }
        pv.mesh.rotation.y = pv.yaw;
      }

      if (!anyClose || (player.vehicle && player.vehicle.pos.y > 18)) {
        this.evadeTimer -= dt;
        if (this.evadeTimer <= 0) {
          this.clearWanted(vehicleSystem);
        }
      } else {
        this.evadeTimer = Math.min(14, this.evadeTimer + dt * 0.4);
      }
    }

    // 3. Gang / Hostile / Mugger NPC AI
    for (let i = this.npcs.length - 1; i >= 0; i--) {
      const npc = this.npcs[i];
      if (npc.dead) {
        this.npcs.splice(i, 1);
        continue;
      }
      const dx = pPos.x - npc.pos.x;
      const dz = pPos.z - npc.pos.z;
      const dist = Math.hypot(dx, dz);
      if (dist > 250 && !npc.missionTag) {
        this.scene.remove(npc.mesh);
        this.npcs.splice(i, 1);
        continue;
      }

      // Ramming hostile NPC or mugger with a speeding car defeats them!
      if (npc.ramCd > 0) npc.ramCd -= dt;
      if (player.vehicle && Math.abs(player.vehicle.speed) > 9 && dist < 3.0) {
        if (npc.role === 'boss') {
          if ((npc.ramCd || 0) <= 0) {
            npc.ramCd = 0.9;
            this.damageNpc(npc, 85, weaponSystem, callbacks);
          }
        } else {
          this.damageNpc(npc, 200, weaponSystem, callbacks);
          continue;
        }
      }

      let shouldWalk = false;
      let moveYaw = Math.atan2(-dx, -dz);
      if (npc.role === 'mugger') {
        moveYaw = Math.atan2(dx, dz); // Flee away from player
        shouldWalk = dist < 120;
        npc.mesh.rotation.y = moveYaw;
        if (shouldWalk) {
          npc.pos.x += (-Math.sin(moveYaw)) * 6.8 * dt;
          npc.pos.z += (-Math.cos(moveYaw)) * 6.8 * dt;
          world.resolveCircleCollision(npc.pos, 0.7, 0);
          npc.pos.y = world.getGroundHeight(npc.pos.x, npc.pos.z);
        }
      } else {
        npc.mesh.rotation.y = moveYaw;
        shouldWalk = dist > 14 && dist < 90;
        if (shouldWalk) {
          npc.pos.x += (-Math.sin(moveYaw)) * 5.2 * dt;
          npc.pos.z += (-Math.cos(moveYaw)) * 5.2 * dt;
          world.resolveCircleCollision(npc.pos, 0.7, 0);
          npc.pos.y = world.getGroundHeight(npc.pos.x, npc.pos.z);
        }
      }

      if (npc.charModel?.mixer) {
        if (shouldWalk !== npc.walking && npc.charModel.actions) {
          const next = shouldWalk
            ? (npc.role === 'mugger' ? (npc.charModel.actions.sprint || npc.charModel.actions.walk) : (npc.charModel.actions.walk || npc.charModel.actions.idle))
            : npc.charModel.actions.idle;
          const prev = shouldWalk ? npc.charModel.actions.idle : (npc.charModel.actions.sprint || npc.charModel.actions.walk);
          if (next && prev && next !== prev) {
            next.reset().play();
            prev.crossFadeTo(next, 0.2, true);
          }
          npc.walking = shouldWalk;
        }
        npc.charModel.mixer.update(dt);
      }

      if (npc.role !== 'mugger') {
        npc.shootTimer -= dt;
        if (npc.shootTimer <= 0 && dist < 52) {
          npc.shootTimer = 1.45 + Math.random() * 0.7;
          const len = Math.max(1, Math.hypot(dx, dz));
          weaponSystem.spawnProjectile(
            npc.pos.x,
            npc.pos.y + 1.4,
            npc.pos.z,
            dx / len,
            0,
            dz / len,
            'enemy_bolt',
            7,
            0xff3b30,
            0,
            true
          );
        }
      }
    }
  }
}
