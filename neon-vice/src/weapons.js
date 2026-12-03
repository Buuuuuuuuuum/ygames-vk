import * as THREE from '../vendor/three.module.min.js';
import { WEAPONS_CATALOG } from './catalog.js';

export class WeaponSystem {
  constructor(scene) {
    this.scene = scene;
    this.projectiles = [];
    this.sparks = [];
    this.cooldown = 0;
  }

  spawnSparks(x, y, z, color = 0x00f0ff, count = 8) {
    const mat = new THREE.MeshBasicMaterial({ color });
    const geo = new THREE.BoxGeometry(0.24, 0.24, 0.24);
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(x, y, z);
      this.scene.add(m);
      this.sparks.push({
        mesh: m,
        vx: (Math.random() - 0.5) * 18,
        vy: 3 + Math.random() * 12,
        vz: (Math.random() - 0.5) * 18,
        life: 0.25 + Math.random() * 0.2
      });
    }
  }

  firePlayerWeapon(player, weaponId, state, aiSystem, vehicleSystem, audio) {
    if (this.cooldown > 0) return false;
    const spec = WEAPONS_CATALOG.find((w) => w.id === weaponId) || WEAPONS_CATALOG[0];

    if (Number.isFinite(spec.ammo)) {
      const curAmmo = state.ammo[spec.id] ?? 0;
      if (curAmmo <= 0) return false;
      state.ammo[spec.id] = curAmmo - 1;
    }

    this.cooldown = spec.rate;
    audio?.playShot(spec.id);

    // Base forward vector from hero facing
    let dirX = -Math.sin(player.yaw);
    let dirZ = -Math.cos(player.yaw);
    let dirY = 0;

    // Smart auto-aim toward closest hostile NPC or police vehicle in cone
    const originX = player.pos.x + dirX * 0.8;
    const originY = player.pos.y + 1.45;
    const originZ = player.pos.z + dirZ * 0.8;

    let bestTarget = null;
    let bestScore = spec.range;
    for (const npc of aiSystem.npcs) {
      if (npc.dead) continue;
      const dx = npc.pos.x - originX;
      const dz = npc.pos.z - originZ;
      const dist = Math.hypot(dx, dz);
      if (dist > spec.range || dist < 0.5) continue;
      const dot = (dx * dirX + dz * dirZ) / dist;
      if (dot > 0.65 && dist < bestScore) {
        bestScore = dist;
        bestTarget = { x: npc.pos.x, y: npc.pos.y + 1.2, z: npc.pos.z };
      }
    }
    if (bestTarget) {
      const d = Math.hypot(bestTarget.x - originX, bestTarget.y - originY, bestTarget.z - originZ);
      dirX = (bestTarget.x - originX) / d;
      dirY = (bestTarget.y - originY) / d;
      dirZ = (bestTarget.z - originZ) / d;
      player.yaw = Math.atan2(-dirX, -dirZ);
    }

    for (let i = 0; i < spec.pellets; i++) {
      const sx = dirX + (Math.random() - 0.5) * spec.spread;
      const sy = dirY + (Math.random() - 0.5) * spec.spread * 0.3;
      const sz = dirZ + (Math.random() - 0.5) * spec.spread;
      const len = Math.hypot(sx, sy, sz) || 1;
      this.spawnProjectile(
        originX,
        originY,
        originZ,
        sx / len,
        sy / len,
        sz / len,
        spec.id === 'rpg' ? 'rpg' : spec.id,
        spec.dmg,
        spec.color,
        spec.explosive || 0
      );
    }
    return true;
  }

  spawnProjectile(x, y, z, dx, dy, dz, kind, dmg, color, explosiveRadius = 0, fromEnemy = false) {
    const isBig = kind === 'rpg' || kind === 'cannon' || kind === 'rocket';
    const mesh = new THREE.Mesh(
      isBig ? new THREE.SphereGeometry(0.45, 8, 8) : new THREE.BoxGeometry(0.18, 0.18, 1.4),
      new THREE.MeshBasicMaterial({ color })
    );
    mesh.position.set(x, y, z);
    mesh.rotation.y = Math.atan2(-dx, -dz);
    this.scene.add(mesh);

    const speed = kind === 'railgun' ? 160 : isBig ? 72 : 110;
    this.projectiles.push({
      mesh,
      vx: dx * speed,
      vy: dy * speed,
      vz: dz * speed,
      dmg: kind === 'cannon' ? 240 : kind === 'rocket' ? 160 : dmg,
      explosive: kind === 'cannon' ? 14 : kind === 'rocket' ? 10 : explosiveRadius,
      color,
      fromEnemy,
      life: 1.4
    });
  }

  update(dt, world, player, vehicleSystem, aiSystem, audio, callbacks) {
    this.cooldown = Math.max(0, this.cooldown - dt);

    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.life -= dt;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += p.vz * dt;

      let hit = false;
      const px = p.mesh.position.x;
      const py = p.mesh.position.y;
      const pz = p.mesh.position.z;

      if (py <= world.getGroundHeight(px, pz) || world.resolveCircleCollision(new THREE.Vector3(px, py, pz), 0.2, py)) {
        hit = true;
      }

      if (!hit && p.fromEnemy) {
        const targetPos = player.vehicle ? player.vehicle.pos : player.pos;
        if (Math.hypot(px - targetPos.x, py - (targetPos.y + 1.1), pz - targetPos.z) < (player.vehicle ? 2.6 : 1.0)) {
          hit = true;
          callbacks?.onPlayerHit?.(p.dmg);
        }
      } else if (!hit) {
        for (const npc of aiSystem.npcs) {
          if (npc.dead) continue;
          if (Math.hypot(px - npc.pos.x, py - (npc.pos.y + 1.1), pz - npc.pos.z) < 1.35) {
            hit = true;
            aiSystem.damageNpc(npc, p.dmg, this, callbacks);
            break;
          }
        }
        if (!hit) {
          for (const v of vehicleSystem.vehicles) {
            if (v.isDead || v === player.vehicle) continue;
            if (Math.hypot(px - v.pos.x, py - (v.pos.y + 1.0), pz - v.pos.z) < 2.6) {
              hit = true;
              callbacks?.onCrime?.(v.spec.siren ? 45 : 22);
              vehicleSystem.damageVehicle(v, p.dmg, world, audio, () => callbacks?.onVehicleDestroyed?.(v));
              break;
            }
          }
        }
      }

      if (hit || p.life <= 0) {
        if (hit && p.explosive > 0) {
          vehicleSystem.spawnExplosion(px, Math.max(0.6, py), pz);
          audio?.playExplosion();
          player.addShake(0.7);
          for (const npc of aiSystem.npcs) {
            if (!npc.dead && Math.hypot(npc.pos.x - px, npc.pos.z - pz) <= p.explosive) {
              aiSystem.damageNpc(npc, p.dmg, this, callbacks);
            }
          }
          for (const v of vehicleSystem.vehicles) {
            if (!v.isDead && v !== player.vehicle && Math.hypot(v.pos.x - px, v.pos.z - pz) <= p.explosive) {
              callbacks?.onCrime?.(30);
              vehicleSystem.damageVehicle(v, p.dmg, world, audio, () => callbacks?.onVehicleDestroyed?.(v));
            }
          }
        } else if (hit) {
          this.spawnSparks(px, py, pz, p.color, 6);
        }
        this.scene.remove(p.mesh);
        this.projectiles.splice(i, 1);
      }
    }

    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const s = this.sparks[i];
      s.life -= dt;
      if (s.life <= 0) {
        this.scene.remove(s.mesh);
        this.sparks.splice(i, 1);
        continue;
      }
      s.vy -= 28 * dt;
      s.mesh.position.x += s.vx * dt;
      s.mesh.position.y = Math.max(0.1, s.mesh.position.y + s.vy * dt);
      s.mesh.position.z += s.vz * dt;
      s.mesh.scale.setScalar(Math.max(0.2, s.life * 3));
    }
  }
}
