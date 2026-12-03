import * as THREE from '../vendor/three.module.min.js';
import { createGlowTexture } from './gfx-materials.js';

export class ParticleFX {
  constructor(scene) {
    this.scene = scene;
    this.particles = [];
    this.skids = [];
    this._glowTex = createGlowTexture();
    this._sparkGeo = new THREE.BoxGeometry(0.28, 0.28, 0.28);
    this._skidGeo = new THREE.PlaneGeometry(0.48, 1.65);
    this._skidMat = new THREE.MeshBasicMaterial({
      color: 0x09080f,
      transparent: true,
      opacity: 0.55,
      depthWrite: false
    });
  }

  emit({ x, y, z, vx = 0, vy = 2, vz = 0, color = 0xffffff, size = 0.9, life = 0.48, grow = 2.0, sprite = true, opacity = 0.72 }) {
    if (this.particles.length >= 165) return;
    let mesh;
    if (sprite) {
      const mat = new THREE.SpriteMaterial({
        map: this._glowTex,
        color,
        transparent: true,
        opacity,
        depthWrite: false
      });
      mesh = new THREE.Sprite(mat);
    } else {
      const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity });
      mesh = new THREE.Mesh(this._sparkGeo, mat);
    }
    mesh.position.set(x, y, z);
    mesh.scale.setScalar(size);
    this.scene.add(mesh);
    this.particles.push({ mesh, vx, vy, vz, size, grow, life, maxLife: life, baseOpacity: opacity });
  }

  emitDriftSmoke(x, y, z) {
    this.emit({
      x: x + (Math.random() - 0.5) * 0.55,
      y: y + 0.35,
      z: z + (Math.random() - 0.5) * 0.55,
      vx: (Math.random() - 0.5) * 2.4,
      vy: 1.6 + Math.random() * 1.6,
      vz: (Math.random() - 0.5) * 2.4,
      color: 0xe2e8f0,
      size: 1.1,
      grow: 2.8,
      life: 0.55,
      opacity: 0.56
    });
  }

  emitNitroFlame(x, y, z, backX, backZ) {
    this.emit({
      x,
      y,
      z,
      vx: backX * 7.5 + (Math.random() - 0.5) * 1.4,
      vy: 0.45 + Math.random() * 0.9,
      vz: backZ * 7.5 + (Math.random() - 0.5) * 1.4,
      color: Math.random() > 0.38 ? 0x00ffff : 0xff2a85,
      size: 1.05,
      grow: 0.45,
      life: 0.24,
      opacity: 0.9
    });
  }

  emitWaterSpray(x, y, z) {
    this.emit({
      x: x + (Math.random() - 0.5) * 1.4,
      y: Math.max(0.15, y + 0.4),
      z: z + (Math.random() - 0.5) * 1.4,
      vx: (Math.random() - 0.5) * 4.5,
      vy: 3.2 + Math.random() * 2.8,
      vz: (Math.random() - 0.5) * 4.5,
      color: 0xbae6fd,
      size: 1.05,
      grow: 2.1,
      life: 0.4,
      opacity: 0.68
    });
  }

  emitWaterGeyser(x, z) {
    this.emit({
      x: x + (Math.random() - 0.5) * 0.6,
      y: 0.6,
      z: z + (Math.random() - 0.5) * 0.6,
      vx: (Math.random() - 0.5) * 2.6,
      vy: 11 + Math.random() * 5.5,
      vz: (Math.random() - 0.5) * 2.6,
      color: Math.random() > 0.35 ? 0x7dd3fc : 0xffffff,
      size: 1.45,
      grow: 2.2,
      life: 0.58,
      opacity: 0.72
    });
  }

  emitBurst(x, y, z, color = 0x00f0ff, count = 14) {
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + Math.random() * 0.3;
      const spd = 4 + Math.random() * 9;
      this.emit({
        x,
        y,
        z,
        vx: Math.cos(ang) * spd,
        vy: 3 + Math.random() * 8,
        vz: Math.sin(ang) * spd,
        color,
        size: i % 3 === 0 ? 1.5 : 0.9,
        grow: 0.6,
        life: 0.42 + Math.random() * 0.25,
        sprite: i % 2 === 0,
        opacity: 0.9
      });
    }
  }

  emitSkidmark(x, y, z, yaw) {
    if (this.skids.length >= 140) {
      const oldest = this.skids.shift();
      this.scene.remove(oldest.mesh);
    }
    const mesh = new THREE.Mesh(this._skidGeo, this._skidMat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.rotation.z = yaw;
    mesh.position.set(x, y + 0.11, z);
    this.scene.add(mesh);
    this.skids.push({ mesh, life: 6.0 });
  }

  update(dt) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.scene.remove(p.mesh);
        p.mesh.material.dispose();
        this.particles.splice(i, 1);
        continue;
      }
      const prog = 1 - p.life / p.maxLife;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += p.vz * dt;
      const s = THREE.MathUtils.lerp(p.size, p.size * p.grow, prog);
      p.mesh.scale.setScalar(s);
      p.mesh.material.opacity = p.baseOpacity * (1 - prog);
    }

    for (let i = this.skids.length - 1; i >= 0; i--) {
      const s = this.skids[i];
      s.life -= dt;
      if (s.life <= 0) {
        this.scene.remove(s.mesh);
        this.skids.splice(i, 1);
      }
    }
  }
}
