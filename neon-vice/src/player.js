import * as THREE from '../vendor/three.module.min.js';
import { SKINS_CATALOG } from './catalog.js';
import { createContactShadowTexture } from './gfx-materials.js';
import { cloneCharacterAsset, hasAsset } from './asset-loader.js';

const SKIN_TO_CHAR = {
  vice_classic: { key: 'char_casual', tint: 0 },
  sunset_jacket: { key: 'char_casual', tint: 0.35 },
  miami_suit: { key: 'char_suit', tint: 0 },
  beach_surfer: { key: 'char_beach', tint: 0 },
  cyber_racer: { key: 'char_cyber', tint: 0 },
  swat_tactical: { key: 'char_swat', tint: 0 },
  club_star: { key: 'char_suit', tint: 0.35 },
  cyber_phantom: { key: 'char_cyber', tint: 0.38 }
};

export class PlayerController {
  constructor(scene, camera) {
    this.scene = scene;
    this.camera = camera;
    this.pos = new THREE.Vector3(-126, 0, 34);
    this.yaw = 0.08;
    this.camYaw = 0.08;
    this.camPitch = 0.28;
    this._camTargetVec = new THREE.Vector3();
    this.hp = 100;
    this.maxHp = 100;
    this.vehicle = null;
    this.walkPhase = 0;
    this.weaponId = 'pistol';
    this.skinId = 'vice_classic';
    this._shake = 0;
    this._charModel = null;
    this._activeActionName = 'idle';
    this.mesh = this._createHeroRoot();
    this.scene.add(this.mesh);
    this.mesh.position.copy(this.pos);
    this.applySkin(this.skinId);
  }

  _createHeroRoot() {
    const g = new THREE.Group();
    const shadow = new THREE.Mesh(
      new THREE.PlaneGeometry(1.55, 1.55),
      new THREE.MeshBasicMaterial({ map: createContactShadowTexture(), transparent: true, depthWrite: false })
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.03;
    g.add(shadow);

    g.userData = {};
    return g;
  }

  _mountFallbackMesh(spec) {
    const fallback = new THREE.Group();
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xebb687, roughness: 0.65, flatShading: true });
    const shirtMat = new THREE.MeshStandardMaterial({ color: spec.shirt, roughness: 0.45, flatShading: true });
    const pantsMat = new THREE.MeshStandardMaterial({ color: spec.pants, roughness: 0.55, flatShading: true });

    const leftLeg = new THREE.Group();
    leftLeg.position.set(-0.2, 0.85, 0);
    const llMesh = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.82, 0.3), pantsMat);
    llMesh.position.y = -0.41;
    leftLeg.add(llMesh);

    const rightLeg = new THREE.Group();
    rightLeg.position.set(0.2, 0.85, 0);
    const rlMesh = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.82, 0.3), pantsMat);
    rlMesh.position.y = -0.41;
    rightLeg.add(rlMesh);

    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.88, 0.42), shirtMat);
    torso.position.set(0, 1.3, 0);
    torso.castShadow = true;

    const head = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.48, 0.48), skinMat);
    head.position.set(0, 1.98, 0);
    head.castShadow = true;

    fallback.add(leftLeg, rightLeg, torso, head);
    fallback.userData = { leftLeg, rightLeg };
    return fallback;
  }

  applySkin(skinId) {
    this.skinId = skinId;
    const spec = SKINS_CATALOG.find((s) => s.id === skinId) || SKINS_CATALOG[0];

    if (this._charModel?.group) {
      this.mesh.remove(this._charModel.group);
      this._charModel = null;
    }
    if (this._fallbackMesh) {
      this.mesh.remove(this._fallbackMesh);
      this._fallbackMesh = null;
    }

    const cfg = SKIN_TO_CHAR[skinId] || SKIN_TO_CHAR.vice_classic;
    if (hasAsset(cfg.key)) {
      const cloned = cloneCharacterAsset(cfg.key, 1.85, spec.shirt, cfg.tint);
      if (cloned) {
        this._charModel = cloned;
        this._activeActionName = 'idle';
        this.mesh.add(cloned.group);
      }
    }

    if (!this._charModel) {
      this._fallbackMesh = this._mountFallbackMesh(spec);
      this.mesh.add(this._fallbackMesh);
    }
  }

  _switchAnim(target) {
    const acts = this._charModel?.actions;
    if (!acts || this._activeActionName === target) return;
    const next = acts[target] || acts.walk || acts.idle;
    const prev = acts[this._activeActionName];
    if (!next || next === prev) return;
    next.reset().setEffectiveTimeScale(1).setEffectiveWeight(1).play();
    if (prev) prev.crossFadeTo(next, 0.16, true);
    this._activeActionName = target;
  }

  addShake(amount = 0.6) {
    this._shake = Math.max(this._shake, amount);
  }

  enterVehicle(v) {
    if (!v || v.isDead) return false;
    this.vehicle = v;
    v.driver = 'player';
    this.mesh.visible = false;
    this.camYaw = v.yaw;
    return true;
  }

  exitVehicle(world) {
    if (!this.vehicle) return false;
    const v = this.vehicle;
    v.driver = null;
    this.vehicle = null;
    this.pos.set(
      v.pos.x + Math.cos(v.yaw) * 3.4,
      world.getGroundHeight(v.pos.x, v.pos.z),
      v.pos.z - Math.sin(v.yaw) * 3.4
    );
    world.resolveCircleCollision(this.pos, 0.85, this.pos.y);
    if (world.isWater(this.pos.x, this.pos.z)) {
      this.pos.set(640, 0, v.pos.z);
    }
    this.yaw = v.yaw;
    this.mesh.position.copy(this.pos);
    this.mesh.visible = true;
    return true;
  }

  updateFoot(input, dt, world, audio) {
    audio?.updateEngine(false, 0, false);
    const moveF = (input.forward ? 1 : 0) - (input.backward ? 1 : 0);
    const moveR = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    const sprinting = Boolean(input.nitro);
    const sprint = sprinting ? 1.48 : 1.0;

    const isMoving = moveF !== 0 || moveR !== 0;
    if (isMoving) {
      const ang = this.camYaw - Math.atan2(moveR, moveF);
      this.yaw = ang;
      const speed = 13.5 * sprint;
      const nx = this.pos.x - Math.sin(ang) * speed * dt;
      const nz = this.pos.z - Math.cos(ang) * speed * dt;
      if (!world.isWater(nx, nz)) {
        this.pos.x = nx;
        this.pos.z = nz;
      }
      world.resolveCircleCollision(this.pos, 0.75, this.pos.y);
      this.walkPhase += dt * 11 * sprint;
      this._switchAnim(sprinting ? 'sprint' : 'walk');
    } else {
      this.walkPhase = 0;
      this._switchAnim('idle');
    }

    if (this._charModel?.mixer) {
      this._charModel.mixer.update(dt);
    } else if (this._fallbackMesh?.userData) {
      const swing = Math.sin(this.walkPhase) * 0.6;
      this._fallbackMesh.userData.leftLeg.rotation.x = swing;
      this._fallbackMesh.userData.rightLeg.rotation.x = -swing;
    }

    this.pos.y = world.getGroundHeight(this.pos.x, this.pos.z);
    this.mesh.position.copy(this.pos);
    this.mesh.rotation.y = this.yaw;
  }

  updateCamera(dt, world) {
    this._shake = Math.max(0, this._shake - dt * 2.5);
    let targetPos = this.pos;
    let dist = 9.0;
    let targetFov = 62;

    if (this.vehicle) {
      targetPos = this.vehicle.pos;
      const kind = this.vehicle.spec.kind;
      dist = kind === 'jet' ? 16.5 : kind === 'heli' ? 14.5 : kind === 'tank' || kind === 'apc' ? 12.5 : 9.4;
      const ratio = Math.min(1, Math.abs(this.vehicle.speed) / Math.max(1, this.vehicle.spec.maxSpeed));
      targetFov = 62 + ratio * 15;
      // Blend car yaw with velocity vector when drifting so camera frames the drift angle
      let targetCamYaw = this.vehicle.yaw;
      const spdSq = (this.vehicle.vx || 0) ** 2 + (this.vehicle.vz || 0) ** 2;
      if (kind !== 'heli' && kind !== 'jet' && spdSq > 144) {
        const velYaw = Math.atan2(-this.vehicle.vx, -this.vehicle.vz);
        let vDiff = velYaw - targetCamYaw;
        while (vDiff > Math.PI) vDiff -= Math.PI * 2;
        while (vDiff < -Math.PI) vDiff += Math.PI * 2;
        if (Math.abs(vDiff) < Math.PI * 0.45) {
          targetCamYaw += vDiff * 0.45;
        }
      }
      let diff = targetCamYaw - this.camYaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.camYaw += diff * Math.min(1, dt * 4.4);
    }

    this.camera.fov = THREE.MathUtils.lerp(this.camera.fov, targetFov, Math.min(1, dt * 6));
    this.camera.updateProjectionMatrix();

    const dirX = Math.sin(this.camYaw) * Math.cos(this.camPitch);
    const dirY = Math.sin(this.camPitch);
    const dirZ = Math.cos(this.camYaw) * Math.cos(this.camPitch);

    const lookAtY = targetPos.y + 1.55;
    const safeDist = Math.max(3.5, world.raycastBuildings(targetPos.x, lookAtY, targetPos.z, dirX, dirY, dirZ, dist) - 0.8);

    const camX = targetPos.x + dirX * safeDist + (Math.random() - 0.5) * this._shake;
    const camY = Math.max(world.getGroundHeight(targetPos.x, targetPos.z) + 1.2, lookAtY + dirY * safeDist + (Math.random() - 0.5) * this._shake);
    const camZ = targetPos.z + dirZ * safeDist;

    this._camTargetVec.set(camX, camY, camZ);
    this.camera.position.lerp(this._camTargetVec, Math.min(1, dt * 12));
    this.camera.lookAt(targetPos.x, lookAtY, targetPos.z);
  }
}
