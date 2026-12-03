import { FRUITS } from './fruits.js';

export const CANVAS_W = 420;
export const CANVAS_H = 620;

export const JAR_LEFT = 24;
export const JAR_RIGHT = 396;
export const JAR_TOP = 95;
export const JAR_BOTTOM = 596;
export const DANGER_Y = 148;
export const DROP_Y = 58;

const FIXED_DT = 1 / 60;
const SUB_STEPS = 8;
const GRAVITY = 1550;
const RESTITUTION = 0.22;
const FRICTION = 0.16;
const LINEAR_DAMPING = 0.996;
const ANGULAR_DAMPING = 0.965;
const DANGER_LIMIT = 2.5;

export class PhysicsWorld {
  constructor() {
    this.fruits = [];
    this.nextId = 1;
    this.accumulator = 0;
    this.dangerTimer = 0;
    this.shakeTimer = 0;
  }

  reset() {
    this.fruits = [];
    this.accumulator = 0;
    this.dangerTimer = 0;
    this.shakeTimer = 0;
  }

  clampDropX(x, tier) {
    const r = FRUITS[tier].radius;
    const minX = JAR_LEFT + r + 3;
    const maxX = JAR_RIGHT - r - 3;
    return Math.max(minX, Math.min(maxX, x));
  }

  spawnFruit(tier, x, y, options = {}) {
    const def = FRUITS[tier];
    const r = def.radius;
    const clampedX = Math.max(JAR_LEFT + r + 1, Math.min(JAR_RIGHT - r - 1, x));
    const clampedY = Math.min(JAR_BOTTOM - r - 1, y);

    const body = {
      id: this.nextId++,
      tier,
      x: clampedX,
      y: clampedY,
      vx: options.vx ?? 0,
      vy: options.vy ?? 0,
      radius: r,
      mass: r * r,
      angle: options.angle ?? 0,
      vAngle: options.vAngle ?? 0,
      graceTimer: options.graceTimer ?? 1.1,
      scaleAnim: options.scaleAnim ?? 1.0,
      merged: false,
      blinkTimer: 1.5 + Math.random() * 3.5
    };

    this.fruits.push(body);
    return body;
  }

  step(dt) {
    const clampedDt = Math.min(dt, 0.05);
    this.accumulator += clampedDt;

    const merges = [];
    let maxBounce = 0;

    while (this.accumulator >= FIXED_DT) {
      this.accumulator -= FIXED_DT;
      const subRes = this._stepFixed(FIXED_DT);
      if (subRes.merges.length > 0) {
        merges.push(...subRes.merges);
      }
      if (subRes.maxBounce > maxBounce) {
        maxBounce = subRes.maxBounce;
      }
    }

    // Update non-physics timers once per visual frame
    if (this.shakeTimer > 0) {
      this.shakeTimer = Math.max(0, this.shakeTimer - clampedDt);
    }

    let inDanger = false;
    for (let i = 0; i < this.fruits.length; i++) {
      const f = this.fruits[i];
      if (f.graceTimer > 0) {
        f.graceTimer = Math.max(0, f.graceTimer - clampedDt);
      }
      if (f.scaleAnim > 1) {
        f.scaleAnim = Math.max(1, f.scaleAnim - clampedDt * 2.8);
      }
      f.blinkTimer -= clampedDt;
      if (f.blinkTimer < -0.14) {
        f.blinkTimer = 2.0 + Math.random() * 3.5;
      }

      if (f.graceTimer <= 0 && f.y - f.radius < DANGER_Y) {
        inDanger = true;
      }
    }

    if (inDanger) {
      this.dangerTimer = Math.min(DANGER_LIMIT, this.dangerTimer + clampedDt);
    } else {
      this.dangerTimer = Math.max(0, this.dangerTimer - clampedDt * 1.8);
    }

    const dangerProgress = Math.min(1, this.dangerTimer / DANGER_LIMIT);
    const isGameOver = this.dangerTimer >= DANGER_LIMIT;

    return {
      merges,
      bounceIntensity: maxBounce,
      dangerProgress,
      isGameOver
    };
  }

  _stepFixed(dt) {
    const subDt = dt / SUB_STEPS;
    const merges = [];
    let maxBounce = 0;

    for (let s = 0; s < SUB_STEPS; s++) {
      // Integrate velocities and positions
      for (let i = 0; i < this.fruits.length; i++) {
        const b = this.fruits[i];
        if (b.merged) continue;

        b.vy += GRAVITY * subDt;
        b.x += b.vx * subDt;
        b.y += b.vy * subDt;
        b.angle += b.vAngle * subDt;

        b.vx *= LINEAR_DAMPING;
        b.vy *= LINEAR_DAMPING;
        b.vAngle *= ANGULAR_DAMPING;

        // Sleep threshold for micro-jitter
        if (Math.abs(b.vx) < 0.6 && Math.abs(b.vy) < 0.6 && b.y + b.radius >= JAR_BOTTOM - 0.5) {
          b.vx = 0;
          b.vAngle *= 0.85;
        }

        // Wall constraints
        const minX = JAR_LEFT + b.radius;
        const maxX = JAR_RIGHT - b.radius;
        const maxY = JAR_BOTTOM - b.radius;

        if (b.x < minX) {
          b.x = minX;
          if (b.vx < 0) {
            const impact = Math.abs(b.vx);
            if (impact > 150) maxBounce = Math.max(maxBounce, Math.min(1, impact / 650));
            b.vx = -b.vx * RESTITUTION;
            b.vAngle -= (b.vy * 0.015);
          }
        } else if (b.x > maxX) {
          b.x = maxX;
          if (b.vx > 0) {
            const impact = Math.abs(b.vx);
            if (impact > 150) maxBounce = Math.max(maxBounce, Math.min(1, impact / 650));
            b.vx = -b.vx * RESTITUTION;
            b.vAngle += (b.vy * 0.015);
          }
        }

        if (b.y > maxY) {
          b.y = maxY;
          if (b.vy > 0) {
            const impact = Math.abs(b.vy);
            if (impact > 150) maxBounce = Math.max(maxBounce, Math.min(1, impact / 700));
            b.vy = -b.vy * RESTITUTION;
            b.vx *= (1 - FRICTION * 0.35);
            b.vAngle = b.vx / b.radius;
          }
        }
      }

      // Circle-circle collisions & merge detection
      const len = this.fruits.length;
      for (let i = 0; i < len; i++) {
        const a = this.fruits[i];
        if (a.merged) continue;

        for (let j = i + 1; j < len; j++) {
          const b = this.fruits[j];
          if (b.merged) continue;

          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const minDist = a.radius + b.radius;
          const distSq = dx * dx + dy * dy;

          if (distSq >= minDist * minDist) continue;

          if (a.tier === b.tier) {
            a.merged = true;
            b.merged = true;
            const mx = (a.x + b.x) * 0.5;
            const my = (a.y + b.y) * 0.5;
            if (a.tier < FRUITS.length - 1) {
              merges.push({
                tier: a.tier + 1,
                x: mx,
                y: my,
                isMaxCombo: false
              });
            } else {
              // Two Watermelons colliding -> massive bonus burst
              merges.push({
                tier: a.tier,
                x: mx,
                y: my,
                isMaxCombo: true
              });
            }
            continue;
          }

          let dist = Math.sqrt(distSq);
          let nx = 1;
          let ny = 0;
          if (dist > 0.0001) {
            nx = dx / dist;
            ny = dy / dist;
          } else {
            dist = 0.0001;
          }

          const invMassA = 1 / a.mass;
          const invMassB = 1 / b.mass;
          const invMassSum = invMassA + invMassB;

          // Positional correction
          const penetration = minDist - dist;
          const correction = Math.max(penetration - 0.05, 0) * 0.85 / invMassSum;
          a.x -= nx * correction * invMassA;
          a.y -= ny * correction * invMassA;
          b.x += nx * correction * invMassB;
          b.y += ny * correction * invMassB;

          // Relative velocity along normal
          const rvx = b.vx - a.vx;
          const rvy = b.vy - a.vy;
          const velAlongNormal = rvx * nx + rvy * ny;

          if (velAlongNormal > 0) continue;

          if (velAlongNormal < -160) {
            maxBounce = Math.max(maxBounce, Math.min(1, Math.abs(velAlongNormal) / 700));
          }

          const jImpulse = (-(1 + RESTITUTION) * velAlongNormal) / invMassSum;
          const impX = jImpulse * nx;
          const impY = jImpulse * ny;

          a.vx -= impX * invMassA;
          a.vy -= impY * invMassA;
          b.vx += impX * invMassB;
          b.vy += impY * invMassB;

          // Tangential friction for natural rolling
          const tx = -ny;
          const ty = nx;
          const velAlongTangent = rvx * tx + rvy * ty;
          const jt = (-velAlongTangent * FRICTION) / invMassSum;

          a.vx -= tx * jt * invMassA;
          a.vy -= ty * jt * invMassA;
          b.vx += tx * jt * invMassB;
          b.vy += ty * jt * invMassB;

          a.vAngle -= (jt / a.mass) * 1.4;
          b.vAngle += (jt / b.mass) * 1.4;
        }
      }
    }

    if (merges.length > 0) {
      this.fruits = this.fruits.filter((f) => !f.merged);
      for (let i = 0; i < merges.length; i++) {
        const m = merges[i];
        if (!m.isMaxCombo) {
          const spawned = this.spawnFruit(m.tier, m.x, m.y, {
            vy: -75,
            vx: (Math.random() - 0.5) * 30,
            graceTimer: 0.65,
            scaleAnim: 1.38
          });
          m.spawned = spawned;
        }
      }
    }

    return { merges, maxBounce };
  }

  shakeJar() {
    this.shakeTimer = 0.55;
    for (let i = 0; i < this.fruits.length; i++) {
      const f = this.fruits[i];
      f.vy -= 280 + Math.random() * 240;
      f.vx += (Math.random() - 0.5) * 440;
      f.vAngle += (Math.random() - 0.5) * 8;
      f.graceTimer = Math.max(f.graceTimer, 0.8);
    }
  }

  findFruitAt(x, y) {
    let best = null;
    let bestDistSq = Infinity;
    for (let i = this.fruits.length - 1; i >= 0; i--) {
      const f = this.fruits[i];
      const dx = x - f.x;
      const dy = y - f.y;
      const hitRadius = f.radius + 10;
      const dSq = dx * dx + dy * dy;
      if (dSq <= hitRadius * hitRadius && dSq < bestDistSq) {
        best = f;
        bestDistSq = dSq;
      }
    }
    return best;
  }

  removeFruit(target) {
    const idx = this.fruits.indexOf(target);
    if (idx === -1) return false;
    this.fruits.splice(idx, 1);
    return true;
  }

  upgradeLowestFruit() {
    const candidates = this.fruits.filter((f) => f.tier < FRUITS.length - 1);
    if (candidates.length === 0) return null;

    candidates.sort((a, b) => {
      if (a.tier !== b.tier) return a.tier - b.tier;
      return b.y - a.y;
    });

    const target = candidates[0];
    const newTier = target.tier + 1;
    const def = FRUITS[newTier];
    target.tier = newTier;
    target.radius = def.radius;
    target.mass = def.radius * def.radius;
    target.x = Math.max(JAR_LEFT + def.radius + 2, Math.min(JAR_RIGHT - def.radius - 2, target.x));
    target.y = Math.min(JAR_BOTTOM - def.radius - 2, target.y);
    target.vy = -120;
    target.scaleAnim = 1.45;
    target.graceTimer = Math.max(target.graceTimer, 0.75);
    return target;
  }

  clearTopFruits(ratio = 0.35) {
    if (this.fruits.length === 0) return [];
    const sorted = [...this.fruits].sort((a, b) => a.y - b.y);
    const count = Math.max(1, Math.ceil(sorted.length * ratio));
    const toRemove = new Set(sorted.slice(0, count));
    const removed = [];

    this.fruits = this.fruits.filter((f) => {
      if (toRemove.has(f) || f.y - f.radius < DANGER_Y + 12) {
        removed.push(f);
        return false;
      }
      return true;
    });

    this.dangerTimer = 0;
    return removed;
  }

  getHighestDropY(x, tier) {
    const r = FRUITS[tier].radius;
    let lowestY = JAR_BOTTOM - r;
    for (let i = 0; i < this.fruits.length; i++) {
      const f = this.fruits[i];
      const dx = Math.abs(f.x - x);
      const sumR = f.radius + r;
      if (dx < sumR) {
        const dy = Math.sqrt(sumR * sumR - dx * dx);
        const contactY = f.y - dy;
        if (contactY < lowestY && contactY > DROP_Y) {
          lowestY = contactY;
        }
      }
    }
    return lowestY;
  }
}
