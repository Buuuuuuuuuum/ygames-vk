import { HERO_MAP, MAP_BY_ID, SKILL_MAP, SKILLS } from './data.js';
import { t } from './i18n.js';

const MAX_ENEMIES = 115;
const MAX_PARTICLES = 180;
const MAX_FLOATERS = 28;
const BOSS_INTERVAL_SEC = 45;
const PHASE_INTERVAL_SEC = 60;

function clamp(v, min, max) {
  return v < min ? min : v > max ? max : v;
}

function distSq(ax, ay, bx, by) {
  const dx = ax - bx;
  const dy = ay - by;
  return dx * dx + dy * dy;
}

function drawRoundRect(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w * 0.5, h * 0.5);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

export class NeonSurvivorGame {
  constructor(canvas, { audio, onHudUpdate, onLevelUp, onGameOver, onBossAlert, onPhaseShift, onFirstMove }) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: false });
    this.audio = audio;
    this.onHudUpdate = onHudUpdate;
    this.onLevelUp = onLevelUp;
    this.onGameOver = onGameOver;
    this.onBossAlert = onBossAlert;
    this.onPhaseShift = onPhaseShift;
    this.onFirstMove = onFirstMove;

    this.width = 400;
    this.height = 600;
    this.dpr = 1;

    this.state = 'menu'; // 'menu' | 'playing' | 'paused' | 'levelup' | 'gameover'
    this.rafId = null;
    this.lastTime = 0;

    // Input state
    this.keys = new Set();
    this.joyActive = false;
    this.joyPointerId = null;
    this.joyOriginX = 0;
    this.joyOriginY = 0;
    this.joyCurrX = 0;
    this.joyCurrY = 0;

    // Persistent config injected at run start / menu preview
    this.metaConfig = {
      heroId: 'runner',
      mapId: 'cyber_grid',
      metaUpgrades: { attack: 0, maxHp: 0, speed: 0, greed: 0 },
      cyberGoldBonus: false
    };

    // Menu idle camera pan
    this.menuTime = 0;
    this.ambientMotes = Array.from({ length: 28 }, (_, i) => ({
      x: (i * 137.5) % 800 - 400,
      y: (i * 211.3) % 800 - 400,
      size: 1.5 + (i % 3) * 0.9,
      speed: 14 + (i % 5) * 6,
      alpha: 0.16 + (i % 4) * 0.08
    }));

    // Run state
    this._resetRunState();

    this._bindInputs();
    this.resize();
  }

  _resetRunState() {
    const hero = HERO_MAP[this.metaConfig.heroId] || HERO_MAP.runner;
    const map = MAP_BY_ID[this.metaConfig.mapId] || MAP_BY_ID.cyber_grid;
    const meta = this.metaConfig.metaUpgrades;

    this.skills = {
      orbital_blades: hero.starterSkill === 'orbital_blades' ? 1 : 0,
      chain_lightning: 0,
      plasma_pulse: 0,
      combat_drone: 0,
      turbo_boots: 0,
      magnet_field: 0
    };
    this.overchargeStacks = 0;

    const initialMaxHp = hero.baseHp + meta.maxHp * 20 + (map.hpBonus || 0);

    this.player = {
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      radius: 15,
      angle: -Math.PI / 2,
      hero,
      map,
      hp: initialMaxHp,
      maxHp: initialMaxHp,
      invulnTimer: 0,
      flashTimer: 0,
      fireCooldown: 0,
      bladeAngle: 0,
      lightningCooldown: 1.0,
      pulseCooldown: 1.8,
      droneAngle: 0,
      droneFireCooldown: 0.4,
      drone2FireCooldown: 0.25,
      regenAccum: 0
    };

    this.elapsed = 0;
    this.kills = 0;
    this.runGold = 0;
    this.level = 1;
    this.xp = 0;
    this.xpToNext = this._calcXpNeeded(1);
    this.reviveUsed = false;
    this.doubleGoldClaimed = false;
    this.firstMoveTriggered = false;
    this.bossesDefeated = 0;
    this.nextBossAt = BOSS_INTERVAL_SEC;
    this.bossCount = 0;
    this.phase = 1;
    this.nextPhaseAt = PHASE_INTERVAL_SEC;
    this.phaseFlashTimer = 0;
    this.spawnTimer = 0.2;
    this.hudSyncTimer = 0;
    this.screenShake = 0;
    this.pulseWaves = [];

    this.enemies = [];
    this.bullets = [];
    this.gems = [];
    this.coins = [];
    this.particles = [];
    this.lightnings = [];
    this.floaters = [];
  }

  _calcXpNeeded(lvl) {
    if (lvl <= 1) return 6;
    return Math.floor(6 + (lvl - 1) * 6 + Math.pow(lvl - 1, 1.35) * 2.5);
  }

  setMetaConfig({ heroId, mapId, metaUpgrades, cyberGoldBonus }) {
    this.metaConfig = {
      heroId: heroId || 'runner',
      mapId: MAP_BY_ID[mapId] ? mapId : 'cyber_grid',
      metaUpgrades: {
        attack: Number(metaUpgrades?.attack) || 0,
        maxHp: Number(metaUpgrades?.maxHp) || 0,
        speed: Number(metaUpgrades?.speed) || 0,
        greed: Number(metaUpgrades?.greed) || 0
      },
      cyberGoldBonus: Boolean(cyberGoldBonus)
    };
    if (this.state === 'menu') {
      this.player.hero = HERO_MAP[this.metaConfig.heroId] || HERO_MAP.runner;
      this.player.map = MAP_BY_ID[this.metaConfig.mapId] || MAP_BY_ID.cyber_grid;
    }
  }

  resize() {
    const parent = this.canvas.parentElement;
    if (!parent) return;
    const rect = parent.getBoundingClientRect();
    if (rect.width < 10 || rect.height < 10) return;

    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = rect.width;
    this.height = rect.height;
    this.canvas.width = Math.round(this.width * this.dpr);
    this.canvas.height = Math.round(this.height * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  }

  startLoop() {
    if (this.rafId !== null) return;
    this.lastTime = performance.now();
    const tick = (now) => {
      const rawDt = (now - this.lastTime) / 1000;
      this.lastTime = now;
      const dt = Math.min(0.05, Math.max(0.001, rawDt));

      this._update(dt);
      this._render();

      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  startRun() {
    this._resetRunState();
    this.state = 'playing';
    this.joyActive = false;
    this.keys.clear();
    this._spawnInitialWave();
    this._emitHud(true);
  }

  setState(nextState) {
    this.state = nextState;
    if (nextState !== 'playing') {
      this.joyActive = false;
      this.keys.clear();
    }
  }

  getStats() {
    const hero = this.player.hero;
    const map = this.player.map || MAP_BY_ID.cyber_grid;
    const meta = this.metaConfig.metaUpgrades;
    const turboLv = this.skills.turbo_boots;
    const magnetLv = this.skills.magnet_field;

    const maxHp = hero.baseHp + meta.maxHp * 20 + (map.hpBonus || 0);
    const damageMult =
      (1 + meta.attack * 0.1 + (map.damageBonus || 0)) *
      (1 + turboLv * 0.18) *
      (1 + this.overchargeStacks * 0.15);
    const speed =
      hero.baseSpeed *
      (1 + meta.speed * 0.05 + (map.speedBonus || 0)) *
      (1 + turboLv * 0.12);
    const pickupRadius = 90 * (1 + magnetLv * 0.35 + (map.pickupBonus || 0));
    const hpRegen = magnetLv * 1.5;
    const hasCyberGold = this.metaConfig.cyberGoldBonus || hero.id === 'samurai';
    const goldMult = 1 + meta.greed * 0.12 + (hasCyberGold ? 0.25 : 0);

    return { maxHp, damageMult, speed, pickupRadius, hpRegen, goldMult };
  }

  getAvailableSkillDraft() {
    const available = SKILLS.filter((s) => (this.skills[s.id] || 0) < s.maxLevel);
    if (available.length === 0) {
      return [];
    }
    const pool = [...available];
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    return pool.slice(0, 3).map((s) => ({
      ...s,
      currentLevel: this.skills[s.id] || 0,
      nextLevel: (this.skills[s.id] || 0) + 1
    }));
  }

  applySkill(skillId) {
    if (skillId === 'overcharge') {
      this.overchargeStacks += 1;
      this.player.hp = Math.min(this.player.maxHp, this.player.hp + this.player.maxHp * 0.3);
      this.runGold += 40;
      this._emitHud(true);
      return;
    }

    const def = SKILL_MAP[skillId];
    if (!def) return;
    const curr = this.skills[skillId] || 0;
    if (curr < def.maxLevel) {
      this.skills[skillId] = curr + 1;
      if (skillId === 'plasma_pulse' && curr === 0) {
        this.player.pulseCooldown = 0.2;
      }
      if (skillId === 'chain_lightning' && curr === 0) {
        this.player.lightningCooldown = 0.2;
      }
    }
    this._emitHud(true);
  }

  applyAllSkills(skillIds) {
    for (const id of skillIds) {
      this.applySkill(id);
    }
  }

  reviveHero() {
    if (this.reviveUsed) return false;
    this.reviveUsed = true;
    const stats = this.getStats();
    this.player.maxHp = stats.maxHp;
    this.player.hp = stats.maxHp;
    this.player.invulnTimer = 2.8;
    this.screenShake = 0.38;

    this.pulseWaves.push({
      x: this.player.x,
      y: this.player.y,
      radius: 10,
      maxRadius: 310,
      life: 0.48,
      maxLife: 0.48,
      color: '#4ade80'
    });

    // Clear nearby non-boss threats and knock back bosses
    const clearSq = 280 * 280;
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      const d2 = distSq(this.player.x, this.player.y, e.x, e.y);
      if (d2 <= clearSq) {
        if (e.isBoss) {
          const d = Math.max(1, Math.sqrt(d2));
          e.x += ((e.x - this.player.x) / d) * 140;
          e.y += ((e.y - this.player.y) / d) * 140;
          e.hp -= 120;
        } else {
          this._spawnParticles(e.x, e.y, e.color, 8);
          this._dropLoot(e);
          this.kills += 1;
          this.enemies.splice(i, 1);
        }
      }
    }

    this.audio.playRevive();
    this.state = 'playing';
    this._emitHud(true);
    return true;
  }

  getRunSummary() {
    const survivalSeconds = Math.floor(this.elapsed);
    const score = this.kills * 10 + survivalSeconds * 5;
    return {
      kills: this.kills,
      survivalSeconds,
      runGold: Math.floor(this.runGold),
      score,
      level: this.level,
      bossesDefeated: this.bossesDefeated,
      phase: this.phase,
      reviveUsed: this.reviveUsed,
      doubleGoldClaimed: this.doubleGoldClaimed
    };
  }

  _bindInputs() {
    window.addEventListener('keydown', (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyW', 'KeyA', 'KeyS', 'KeyD'].includes(e.code)) {
        this.keys.add(e.code);
      }
    });

    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
    });

    window.addEventListener('blur', () => {
      this.keys.clear();
      this.joyActive = false;
      this.joyPointerId = null;
    });

    this.canvas.addEventListener('pointerdown', (e) => {
      this.audio.unlock();
      if (this.state !== 'playing') return;
      const rect = this.canvas.getBoundingClientRect();
      this.joyActive = true;
      this.joyPointerId = e.pointerId;
      this.joyOriginX = e.clientX - rect.left;
      this.joyOriginY = e.clientY - rect.top;
      this.joyCurrX = this.joyOriginX;
      this.joyCurrY = this.joyOriginY;
      try {
        this.canvas.setPointerCapture(e.pointerId);
      } catch {
        // Ignore if unsupported
      }
    });

    this.canvas.addEventListener('pointermove', (e) => {
      if (!this.joyActive || e.pointerId !== this.joyPointerId) return;
      const rect = this.canvas.getBoundingClientRect();
      this.joyCurrX = e.clientX - rect.left;
      this.joyCurrY = e.clientY - rect.top;
    });

    const endPointer = (e) => {
      if (!this.joyActive || e.pointerId !== this.joyPointerId) return;
      this.joyActive = false;
      this.joyPointerId = null;
      try {
        this.canvas.releasePointerCapture(e.pointerId);
      } catch {
        // Ignore
      }
    };

    this.canvas.addEventListener('pointerup', endPointer);
    this.canvas.addEventListener('pointercancel', endPointer);
  }

  _spawnInitialWave() {
    const nearDist = Math.max(135, Math.min(this.width, this.height) * 0.44 + 16);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + (Math.random() - 0.5) * 0.25;
      this._spawnEnemy('chaser', nearDist, a);
    }
  }

  _update(dt) {
    if (this.state === 'menu') {
      this.menuTime += dt;
      return;
    }

    if (this.state !== 'playing') {
      return;
    }

    this.elapsed += dt;
    if (this.screenShake > 0) this.screenShake = Math.max(0, this.screenShake - dt);
    if (this.phaseFlashTimer > 0) this.phaseFlashTimer = Math.max(0, this.phaseFlashTimer - dt);

    // 60-second dynamic phase shift
    if (this.elapsed >= this.nextPhaseAt) {
      this.phase += 1;
      this.nextPhaseAt += PHASE_INTERVAL_SEC;
      this.phaseFlashTimer = 1.8;
      this.audio.playLevelUp();
      this.onPhaseShift?.(this.phase);
    }

    const stats = this.getStats();
    this.player.maxHp = stats.maxHp;

    // HP Regeneration
    if (stats.hpRegen > 0 && this.player.hp < this.player.maxHp) {
      this.player.hp = Math.min(this.player.maxHp, this.player.hp + stats.hpRegen * dt);
    }

    if (this.player.invulnTimer > 0) this.player.invulnTimer = Math.max(0, this.player.invulnTimer - dt);
    if (this.player.flashTimer > 0) this.player.flashTimer = Math.max(0, this.player.flashTimer - dt);

    // 1. Movement (Keyboard + Virtual Joystick)
    this._updateMovement(dt, stats.speed);

    // 2. Spawning & Boss Check
    this._updateSpawning(dt);

    // 3. Player Weapons & Skills
    this._updateWeapons(dt, stats);

    // 4. Bullets
    this._updateBullets(dt);

    // 5. Enemies
    this._updateEnemies(dt);

    // 6. Pickups (XP Gems & Gold Coins)
    this._updatePickups(dt, stats);

    // 7. VFX (Particles, Pulses, Lightnings, Floaters)
    this._updateVfx(dt);

    // 8. Check Level Up or Death
    if (this.player.hp <= 0) {
      this.player.hp = 0;
      this.state = 'gameover';
      this.audio.playGameOver();
      this._emitHud(true);
      this.onGameOver?.(this.getRunSummary());
      return;
    }

    if (this.xp >= this.xpToNext) {
      this.xp -= this.xpToNext;
      this.level += 1;
      this.xpToNext = this._calcXpNeeded(this.level);
      this.state = 'levelup';
      this.audio.playLevelUp();
      this._emitHud(true);
      this.onLevelUp?.(this.level);
      return;
    }

    this.hudSyncTimer += dt;
    if (this.hudSyncTimer >= 0.1) {
      this.hudSyncTimer = 0;
      this._emitHud(false);
    }
  }

  _updateMovement(dt, speed) {
    let mx = 0;
    let my = 0;

    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) mx -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) mx += 1;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) my -= 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) my += 1;

    if (mx !== 0 || my !== 0) {
      const len = Math.hypot(mx, my);
      mx /= len;
      my /= len;
    } else if (this.joyActive) {
      const dx = this.joyCurrX - this.joyOriginX;
      const dy = this.joyCurrY - this.joyOriginY;
      const dist = Math.hypot(dx, dy);
      if (dist > 4) {
        const mag = clamp((dist - 4) / 42, 0.15, 1);
        mx = (dx / dist) * mag;
        my = (dy / dist) * mag;
      }
    }

    this.player.vx = mx * speed;
    this.player.vy = my * speed;
    this.player.x += this.player.vx * dt;
    this.player.y += this.player.vy * dt;

    if (Math.hypot(mx, my) > 0.08) {
      this.player.angle = Math.atan2(my, mx);
      if (!this.firstMoveTriggered) {
        this.firstMoveTriggered = true;
        this.onFirstMove?.();
      }
      if (this.skills.turbo_boots > 0 && Math.random() < 0.35) {
        this._spawnParticles(this.player.x, this.player.y, '#fb923c', 1, 30);
      }
    }
  }

  _updateSpawning(dt) {
    // Boss spawn every 45 seconds
    if (this.elapsed >= this.nextBossAt) {
      this.bossCount += 1;
      this.nextBossAt += BOSS_INTERVAL_SEC;
      this._spawnBoss(this.bossCount);
      this.audio.playBossAlert();
      this.onBossAlert?.();
    }

    this.spawnTimer -= dt;
    if (this.spawnTimer > 0) return;

    const minutes = this.elapsed / 60;
    const isOpening = this.elapsed < 15;
    const interval = isOpening
      ? 0.52
      : clamp(0.8 - minutes * 0.2 - this.level * 0.012, 0.22, 0.8);
    this.spawnTimer = interval;

    if (this.enemies.length >= MAX_ENEMIES) return;

    const batch = this.elapsed >= 75 ? 3 : this.elapsed >= 4 ? 2 : 1;
    for (let i = 0; i < batch; i++) {
      if (this.enemies.length >= MAX_ENEMIES) break;
      const r = Math.random();
      let type = 'chaser';

      if (this.phase >= 4 && r < 0.14) {
        type = 'elite';
      } else if (this.phase >= 3 && r < 0.32) {
        type = 'armored_drone';
      } else if (this.phase >= 2 && r < 0.5) {
        type = Math.random() < 0.55 ? 'swarmer' : 'charger';
      } else if (this.elapsed > 22 && r < 0.18) {
        type = 'tank';
      } else if (this.elapsed > 10 && r < 0.45) {
        type = 'dasher';
      }

      if (type === 'swarmer') {
        const baseA = Math.random() * Math.PI * 2;
        const dist = Math.hypot(this.width * 0.5, this.height * 0.5) + 42;
        for (let k = 0; k < 3; k++) {
          if (this.enemies.length >= MAX_ENEMIES) break;
          this._spawnEnemy('swarmer', dist + k * 14, baseA + (k - 1) * 0.14);
        }
      } else {
        this._spawnEnemy(type);
      }
    }
  }

  _spawnEnemy(type, customDist = null, customAngle = null) {
    const angle = customAngle !== null ? customAngle : Math.random() * Math.PI * 2;
    const spawnDist =
      customDist !== null ? customDist : Math.hypot(this.width * 0.5, this.height * 0.5) + 42;
    const x = this.player.x + Math.cos(angle) * spawnDist;
    const y = this.player.y + Math.sin(angle) * spawnDist;

    const waveScale = 1 + this.elapsed * 0.017 + (this.level - 1) * 0.07;

    if (type === 'swarmer') {
      const hp = Math.round(14 * waveScale);
      this.enemies.push({
        type: 'swarmer',
        isBoss: false,
        x,
        y,
        vx: 0,
        vy: 0,
        radius: 9,
        hp,
        maxHp: hp,
        speed: 152 + Math.min(48, this.elapsed * 0.28),
        damage: 8,
        color: '#2dd4bf',
        xpValue: 1,
        goldChance: 0.18,
        hitCooldown: 0,
        bladeHitCooldown: 0
      });
    } else if (type === 'charger') {
      const hp = Math.round(62 * waveScale);
      this.enemies.push({
        type: 'charger',
        isBoss: false,
        x,
        y,
        vx: 0,
        vy: 0,
        radius: 17,
        hp,
        maxHp: hp,
        speed: 92 + Math.min(35, this.elapsed * 0.2),
        damage: 16,
        color: '#fb923c',
        xpValue: 3,
        goldChance: 0.45,
        hitCooldown: 0,
        bladeHitCooldown: 0,
        dashTimer: 2.2 + Math.random(),
        telegraphTimer: 0,
        dashing: 0,
        dashDirX: 0,
        dashDirY: 0
      });
    } else if (type === 'armored_drone') {
      const hp = Math.round(105 * waveScale);
      this.enemies.push({
        type: 'armored_drone',
        isBoss: false,
        x,
        y,
        vx: 0,
        vy: 0,
        radius: 18,
        hp,
        maxHp: hp,
        speed: 88 + Math.min(30, this.elapsed * 0.18),
        damage: 17,
        color: '#34d399',
        xpValue: 4,
        goldChance: 0.7,
        hitCooldown: 0,
        bladeHitCooldown: 0,
        spinAngle: Math.random() * Math.PI * 2
      });
    } else if (type === 'elite') {
      const hp = Math.round(190 * waveScale);
      this.enemies.push({
        type: 'elite',
        isBoss: false,
        x,
        y,
        vx: 0,
        vy: 0,
        radius: 24,
        hp,
        maxHp: hp,
        speed: 102 + Math.min(36, this.elapsed * 0.2),
        damage: 22,
        color: '#fbbf24',
        xpValue: 6,
        goldChance: 1,
        hitCooldown: 0,
        bladeHitCooldown: 0,
        spinAngle: 0
      });
    } else if (type === 'dasher') {
      const hp = Math.round(20 * waveScale);
      this.enemies.push({
        type: 'dasher',
        isBoss: false,
        x,
        y,
        vx: 0,
        vy: 0,
        radius: 12,
        hp,
        maxHp: hp,
        speed: 145 + Math.min(55, this.elapsed * 0.35),
        damage: 11,
        color: '#facc15',
        xpValue: 2,
        goldChance: 0.28,
        hitCooldown: 0,
        bladeHitCooldown: 0,
        dashTimer: 1.5 + Math.random() * 1.4,
        dashing: 0
      });
    } else if (type === 'tank') {
      const hp = Math.round(86 * waveScale);
      this.enemies.push({
        type: 'tank',
        isBoss: false,
        x,
        y,
        vx: 0,
        vy: 0,
        radius: 21,
        hp,
        maxHp: hp,
        speed: 70 + Math.min(25, this.elapsed * 0.15),
        damage: 18,
        color: '#c084fc',
        xpValue: 4,
        goldChance: 0.85,
        hitCooldown: 0,
        bladeHitCooldown: 0
      });
    } else {
      const isEarly = this.elapsed < 15;
      const hp = Math.round((isEarly ? 22 : 28) * waveScale);
      this.enemies.push({
        type: 'chaser',
        isBoss: false,
        x,
        y,
        vx: 0,
        vy: 0,
        radius: 14,
        hp,
        maxHp: hp,
        speed: (isEarly ? 118 : 100) + Math.min(45, this.elapsed * 0.25),
        damage: 11,
        color: '#f472b6',
        xpValue: 1,
        goldChance: 0.25,
        hitCooldown: 0,
        bladeHitCooldown: 0
      });
    }
  }

  _spawnBoss(tier) {
    const angle = Math.random() * Math.PI * 2;
    const spawnDist = Math.hypot(this.width * 0.5, this.height * 0.5) + 70;
    const x = this.player.x + Math.cos(angle) * spawnDist;
    const y = this.player.y + Math.sin(angle) * spawnDist;
    const hp = Math.round(680 * tier * (1 + (tier - 1) * 0.35));

    this.enemies.push({
      type: 'boss',
      isBoss: true,
      x,
      y,
      vx: 0,
      vy: 0,
      radius: 32,
      hp,
      maxHp: hp,
      speed: 86 + tier * 6,
      damage: 24 + tier * 3,
      color: '#fb7185',
      xpValue: 30,
      goldChance: 1,
      bossTier: tier,
      hitCooldown: 0,
      bladeHitCooldown: 0,
      dashTimer: 3.8,
      telegraphTimer: 0,
      dashing: 0,
      dashDirX: 0,
      dashDirY: 0,
      spinAngle: 0
    });
  }

  _updateWeapons(dt, stats) {
    const p = this.player;
    const hero = p.hero;

    // 1. Primary Auto-Fire Bolts
    p.fireCooldown -= dt;
    if (p.fireCooldown <= 0) {
      const maxRange = Math.max(this.width, this.height) * 0.72;
      const target = this._findNearestEnemy(p.x, p.y, maxRange);
      if (target) {
        p.fireCooldown = 1 / hero.fireRate;
        const baseAngle = Math.atan2(target.y - p.y, target.x - p.x);
        const count = hero.projectiles;
        const spread = 0.14;
        const dmg = hero.baseDamage * stats.damageMult;

        for (let i = 0; i < count; i++) {
          const offset = count === 1 ? 0 : (i - (count - 1) / 2) * spread;
          const a = baseAngle + offset;
          this.bullets.push({
            x: p.x + Math.cos(a) * 14,
            y: p.y + Math.sin(a) * 14,
            vx: Math.cos(a) * 520,
            vy: Math.sin(a) * 520,
            radius: 5,
            damage: dmg,
            pierce: hero.pierce,
            hitSet: new Set(),
            life: 1.25,
            color: hero.color
          });
        }
        this.audio.playShoot();
      } else {
        p.fireCooldown = 0.08;
      }
    }

    // 2. Orbital Blades
    const bladeLv = this.skills.orbital_blades;
    if (bladeLv > 0) {
      const bladeCount = bladeLv + 1;
      const orbitR = 58 + bladeLv * 6;
      p.bladeAngle += (2.8 + bladeLv * 0.35) * dt;
      const bladeDmg = (22 + bladeLv * 10) * stats.damageMult;
      const hitRadiusSq = 28 * 28;

      for (let b = 0; b < bladeCount; b++) {
        const ba = p.bladeAngle + (b * Math.PI * 2) / bladeCount;
        const bx = p.x + Math.cos(ba) * orbitR;
        const by = p.y + Math.sin(ba) * orbitR;

        for (let i = this.enemies.length - 1; i >= 0; i--) {
          const e = this.enemies[i];
          if (e.bladeHitCooldown > 0) continue;
          const rSum = e.radius + 13;
          if (distSq(bx, by, e.x, e.y) <= Math.max(hitRadiusSq, rSum * rSum)) {
            e.bladeHitCooldown = 0.3;
            this._damageEnemy(i, bladeDmg, bx, by, '#22d3ee');
          }
        }
      }
    }

    // 3. Chain Lightning
    const lightLv = this.skills.chain_lightning;
    if (lightLv > 0) {
      p.lightningCooldown -= dt;
      if (p.lightningCooldown <= 0) {
        const first = this._findNearestEnemy(p.x, p.y, 290);
        if (first) {
          p.lightningCooldown = Math.max(0.95, 2.2 - lightLv * 0.24);
          this._triggerChainLightning(first, lightLv, stats.damageMult);
        } else {
          p.lightningCooldown = 0.2;
        }
      }
    }

    // 4. Plasma Pulse
    const pulseLv = this.skills.plasma_pulse;
    if (pulseLv > 0) {
      p.pulseCooldown -= dt;
      if (p.pulseCooldown <= 0) {
        p.pulseCooldown = Math.max(1.55, 3.3 - pulseLv * 0.32);
        const radius = 105 + pulseLv * 24;
        const dmg = (28 + pulseLv * 14) * stats.damageMult;

        this.pulseWaves.push({
          x: p.x,
          y: p.y,
          radius: 12,
          maxRadius: radius,
          life: 0.36,
          maxLife: 0.36,
          color: '#e879f9'
        });

        const rSq = radius * radius;
        for (let i = this.enemies.length - 1; i >= 0; i--) {
          const e = this.enemies[i];
          const d2 = distSq(p.x, p.y, e.x, e.y);
          if (d2 <= rSq) {
            const d = Math.max(1, Math.sqrt(d2));
            const knock = e.isBoss ? 22 : 58;
            e.x += ((e.x - p.x) / d) * knock;
            e.y += ((e.y - p.y) / d) * knock;
            this._damageEnemy(i, dmg, p.x, p.y, '#e879f9');
          }
        }
        this.audio.playPulse();
      }
    }

    // 5. Combat Drone (1 drone at Lv 1-3, 2 drones at Lv 4-5)
    const droneLv = this.skills.combat_drone;
    if (droneLv > 0) {
      p.droneAngle += 1.9 * dt;
      const fireInterval = Math.max(0.24, 0.56 - droneLv * 0.06);
      const droneDmg = (14 + droneLv * 7) * stats.damageMult;
      const droneCount = droneLv >= 4 ? 2 : 1;

      for (let dIdx = 0; dIdx < droneCount; dIdx++) {
        const da = p.droneAngle + dIdx * Math.PI;
        const dx = p.x + Math.cos(da) * 46;
        const dy = p.y + Math.sin(da) * 46;
        const cdKey = dIdx === 0 ? 'droneFireCooldown' : 'drone2FireCooldown';
        p[cdKey] -= dt;
        if (p[cdKey] <= 0) {
          const tgt = this._findNearestEnemy(dx, dy, 330);
          if (tgt) {
            p[cdKey] = fireInterval;
            const a = Math.atan2(tgt.y - dy, tgt.x - dx);
            this.bullets.push({
              x: dx,
              y: dy,
              vx: Math.cos(a) * 560,
              vy: Math.sin(a) * 560,
              radius: 4,
              damage: droneDmg,
              pierce: 1,
              hitSet: new Set(),
              life: 0.9,
              color: '#4ade80'
            });
          } else {
            p[cdKey] = 0.1;
          }
        }
      }
    }
  }

  _triggerChainLightning(firstTarget, lv, damageMult) {
    const jumps = 2 + lv;
    const dmg = (26 + lv * 13) * damageMult;
    const hopRangeSq = 175 * 175;
    const visited = new Set([firstTarget]);
    const chain = [firstTarget];

    let curr = firstTarget;
    for (let j = 1; j < jumps; j++) {
      let best = null;
      let bestD2 = hopRangeSq;
      for (const e of this.enemies) {
        if (visited.has(e)) continue;
        const d2 = distSq(curr.x, curr.y, e.x, e.y);
        if (d2 < bestD2) {
          bestD2 = d2;
          best = e;
        }
      }
      if (!best) break;
      visited.add(best);
      chain.push(best);
      curr = best;
    }

    const points = [{ x: this.player.x, y: this.player.y }];
    for (const target of chain) {
      points.push({ x: target.x, y: target.y });
    }
    this.lightnings.push({ points, life: 0.22, maxLife: 0.22 });

    // Apply damage in reverse index order safely
    for (const target of chain) {
      const idx = this.enemies.indexOf(target);
      if (idx !== -1) {
        this._damageEnemy(idx, dmg, this.player.x, this.player.y, '#facc15');
      }
    }
    this.audio.playLightning();
  }

  _findNearestEnemy(x, y, maxRange) {
    let best = null;
    let bestD2 = maxRange * maxRange;
    for (let i = 0; i < this.enemies.length; i++) {
      const e = this.enemies[i];
      const d2 = distSq(x, y, e.x, e.y);
      if (d2 < bestD2) {
        bestD2 = d2;
        best = e;
      }
    }
    return best;
  }

  _updateBullets(dt) {
    for (let i = this.bullets.length - 1; i >= 0; i--) {
      const b = this.bullets[i];
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.life -= dt;
      if (b.life <= 0) {
        this.bullets.splice(i, 1);
        continue;
      }

      let removed = false;
      for (let j = this.enemies.length - 1; j >= 0; j--) {
        const e = this.enemies[j];
        if (b.hitSet.has(e)) continue;
        const r = e.radius + b.radius;
        if (distSq(b.x, b.y, e.x, e.y) <= r * r) {
          b.hitSet.add(e);
          this._damageEnemy(j, b.damage, b.x - b.vx * 0.02, b.y - b.vy * 0.02, b.color);
          b.pierce -= 1;
          if (b.pierce <= 0) {
            this.bullets.splice(i, 1);
            removed = true;
            break;
          }
        }
      }
      if (removed) continue;
    }
  }

  _damageEnemy(index, amount, hitX, hitY, color) {
    const e = this.enemies[index];
    if (!e) return;
    e.hp -= amount;
    e.hitCooldown = 0.09;

    // Slight knockback
    if (!e.isBoss) {
      const d = Math.max(1, Math.hypot(e.x - hitX, e.y - hitY));
      const kb = e.type === 'tank' ? 4 : 11;
      e.x += ((e.x - hitX) / d) * kb;
      e.y += ((e.y - hitY) / d) * kb;
    }

    if (this.floaters.length < MAX_FLOATERS) {
      this.floaters.push({
        x: e.x + (Math.random() - 0.5) * 14,
        y: e.y - e.radius - 4,
        text: Math.round(amount).toString(),
        color,
        life: 0.45,
        maxLife: 0.45
      });
    }

    if (e.hp <= 0) {
      this._spawnParticles(e.x, e.y, e.color, e.isBoss ? 28 : 7);
      this._dropLoot(e);
      this.kills += 1;
      if (e.isBoss) {
        this.bossesDefeated += 1;
        this.screenShake = 0.35;
        this.player.hp = Math.min(this.player.maxHp, this.player.hp + 25);
        this.audio.playRevive();
      } else {
        this.audio.playKill();
      }
      this.enemies.splice(index, 1);
    } else {
      this._spawnParticles(e.x, e.y, color, 2);
      this.audio.playHit();
    }
  }

  _dropLoot(e) {
    if (e.isBoss) {
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2;
        this.gems.push({
          x: e.x + Math.cos(a) * 24,
          y: e.y + Math.sin(a) * 24,
          value: Math.max(2, Math.round(e.xpValue / 10)),
          tier: 3,
          color: '#fbbf24'
        });
      }
      for (let i = 0; i < 8; i++) {
        const a = Math.random() * Math.PI * 2;
        const r = 14 + Math.random() * 26;
        this.coins.push({
          x: e.x + Math.cos(a) * r,
          y: e.y + Math.sin(a) * r,
          value: 15
        });
      }
      return;
    }

    const tier = e.xpValue >= 4 ? 2 : 1;
    this.gems.push({
      x: e.x,
      y: e.y,
      value: e.xpValue,
      tier,
      color: tier === 2 ? '#c084fc' : '#38bdf8'
    });

    if (Math.random() < e.goldChance) {
      this.coins.push({
        x: e.x + (Math.random() - 0.5) * 14,
        y: e.y + (Math.random() - 0.5) * 14,
        value: e.type === 'elite' ? 18 : e.type === 'tank' || e.type === 'armored_drone' ? 10 : 4
      });
    }
  }

  _updateEnemies(dt) {
    const px = this.player.x;
    const py = this.player.y;
    const pRad = this.player.radius;
    const despawnDistSq = 980 * 980;

    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      if (e.hitCooldown > 0) e.hitCooldown = Math.max(0, e.hitCooldown - dt);
      if (e.bladeHitCooldown > 0) e.bladeHitCooldown = Math.max(0, e.bladeHitCooldown - dt);

      const dx = px - e.x;
      const dy = py - e.y;
      const d2 = dx * dx + dy * dy;

      // Despawn far non-boss enemies and recycle ahead
      if (!e.isBoss && d2 > despawnDistSq) {
        this.enemies.splice(i, 1);
        continue;
      }

      const d = Math.max(1, Math.sqrt(d2));
      let moveSpeed = e.speed;
      let dirX = dx / d;
      let dirY = dy / d;

      if (e.type === 'dasher') {
        if (e.dashing > 0) {
          e.dashing -= dt;
          moveSpeed = e.speed * 2.35;
        } else {
          e.dashTimer -= dt;
          if (e.dashTimer <= 0 && d < 260) {
            e.dashing = 0.42;
            e.dashTimer = 2.4 + Math.random();
          }
        }
      } else if (e.type === 'charger') {
        if (e.dashing > 0) {
          e.dashing -= dt;
          dirX = e.dashDirX;
          dirY = e.dashDirY;
          moveSpeed = e.speed * 2.95;
        } else if (e.telegraphTimer > 0) {
          e.telegraphTimer -= dt;
          moveSpeed = 10;
          if (e.telegraphTimer <= 0) {
            e.dashing = 0.5;
            e.dashDirX = dx / d;
            e.dashDirY = dy / d;
            e.dashTimer = 2.8 + Math.random() * 0.8;
          }
        } else {
          e.dashTimer -= dt;
          if (e.dashTimer <= 0 && d < 270) {
            e.telegraphTimer = 0.48;
          }
        }
      } else if (e.type === 'armored_drone' || e.type === 'elite') {
        e.spinAngle += 2.1 * dt;
      } else if (e.isBoss) {
        e.spinAngle += 2.2 * dt;
        if (e.dashing > 0) {
          e.dashing -= dt;
          dirX = e.dashDirX;
          dirY = e.dashDirY;
          moveSpeed = e.speed * 3.1;
        } else if (e.telegraphTimer > 0) {
          e.telegraphTimer -= dt;
          moveSpeed = 12;
          if (e.telegraphTimer <= 0) {
            e.dashing = 0.6;
            e.dashDirX = dx / d;
            e.dashDirY = dy / d;
            e.dashTimer = 4.2;
          }
        } else {
          e.dashTimer -= dt;
          if (e.dashTimer <= 0 && d < 320) {
            e.telegraphTimer = 0.65;
          }
        }
      }

      e.x += dirX * moveSpeed * dt;
      e.y += dirY * moveSpeed * dt;

      // Soft separation with nearby neighbors (sample stride for speed)
      for (let j = i - 1; j >= Math.max(0, i - 12); j--) {
        const o = this.enemies[j];
        const minD = e.radius + o.radius;
        const sdx = e.x - o.x;
        const sdy = e.y - o.y;
        const sd2 = sdx * sdx + sdy * sdy;
        if (sd2 > 0.01 && sd2 < minD * minD) {
          const sd = Math.sqrt(sd2);
          const push = (minD - sd) * 0.35;
          const nx = sdx / sd;
          const ny = sdy / sd;
          e.x += nx * push;
          e.y += ny * push;
          o.x -= nx * push;
          o.y -= ny * push;
        }
      }

      // Player collision
      const hitDist = pRad + e.radius - 3;
      if (d2 <= hitDist * hitDist && this.player.invulnTimer <= 0) {
        this.player.hp -= e.damage;
        this.player.invulnTimer = 0.42;
        this.player.flashTimer = 0.25;
        this.screenShake = 0.22;
        this.audio.playHurt();
        this._spawnParticles(px, py, '#f43f5e', 10);
      }
    }
  }

  _updatePickups(dt, stats) {
    const px = this.player.x;
    const py = this.player.y;
    const magnetSq = stats.pickupRadius * stats.pickupRadius;
    const collectSq = 20 * 20;

    for (let i = this.gems.length - 1; i >= 0; i--) {
      const g = this.gems[i];
      const dx = px - g.x;
      const dy = py - g.y;
      const d2 = dx * dx + dy * dy;

      if (d2 <= collectSq) {
        this.xp += g.value;
        this.audio.playGem();
        this.gems.splice(i, 1);
      } else if (d2 <= magnetSq) {
        const d = Math.max(1, Math.sqrt(d2));
        const pull = 390 * dt;
        g.x += (dx / d) * pull;
        g.y += (dy / d) * pull;
      }
    }

    for (let i = this.coins.length - 1; i >= 0; i--) {
      const c = this.coins[i];
      const dx = px - c.x;
      const dy = py - c.y;
      const d2 = dx * dx + dy * dy;

      if (d2 <= collectSq) {
        this.runGold += c.value * stats.goldMult;
        this.audio.playGold();
        this.coins.splice(i, 1);
      } else if (d2 <= magnetSq * 1.15) {
        const d = Math.max(1, Math.sqrt(d2));
        const pull = 420 * dt;
        c.x += (dx / d) * pull;
        c.y += (dy / d) * pull;
      }
    }
  }

  _spawnParticles(x, y, color, count, speedScale = 115) {
    for (let i = 0; i < count; i++) {
      if (this.particles.length >= MAX_PARTICLES) {
        this.particles.shift();
      }
      const a = Math.random() * Math.PI * 2;
      const spd = (0.35 + Math.random() * 0.85) * speedScale;
      const life = 0.22 + Math.random() * 0.26;
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        size: 2 + Math.random() * 2.5,
        color,
        life,
        maxLife: life
      });
    }
  }

  _updateVfx(dt) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vx *= 0.92;
      pt.vy *= 0.92;
      pt.life -= dt;
      if (pt.life <= 0) this.particles.splice(i, 1);
    }

    for (let i = this.pulseWaves.length - 1; i >= 0; i--) {
      const w = this.pulseWaves[i];
      w.life -= dt;
      const prog = 1 - w.life / w.maxLife;
      w.radius = 12 + (w.maxRadius - 12) * prog;
      if (w.life <= 0) this.pulseWaves.splice(i, 1);
    }

    for (let i = this.lightnings.length - 1; i >= 0; i--) {
      this.lightnings[i].life -= dt;
      if (this.lightnings[i].life <= 0) this.lightnings.splice(i, 1);
    }

    for (let i = this.floaters.length - 1; i >= 0; i--) {
      const f = this.floaters[i];
      f.y -= 28 * dt;
      f.life -= dt;
      if (f.life <= 0) this.floaters.splice(i, 1);
    }
  }

  _emitHud(force) {
    this.onHudUpdate?.({
      elapsed: this.elapsed,
      kills: this.kills,
      runGold: Math.floor(this.runGold),
      level: this.level,
      xp: this.xp,
      xpToNext: this.xpToNext,
      hp: Math.max(0, Math.ceil(this.player.hp)),
      maxHp: Math.ceil(this.player.maxHp),
      phase: this.phase,
      force
    });
  }

  _render() {
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;
    const map = this.player.map || MAP_BY_ID.cyber_grid;

    const camX = this.state === 'menu' ? Math.sin(this.menuTime * 0.35) * 90 : this.player.x;
    const camY = this.state === 'menu' ? this.menuTime * 42 : this.player.y;

    let shakeX = 0;
    let shakeY = 0;
    if (this.screenShake > 0) {
      const mag = this.screenShake * 18;
      shakeX = (Math.random() - 0.5) * mag;
      shakeY = (Math.random() - 0.5) * mag;
    }

    // Arena Map Background Gradient
    const bg = ctx.createRadialGradient(w * 0.5, h * 0.45, 20, w * 0.5, h * 0.5, Math.max(w, h) * 0.8);
    bg.addColorStop(0, map.bgStops[0]);
    bg.addColorStop(0.6, map.bgStops[1]);
    bg.addColorStop(1, map.bgStops[2]);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Subtle Phase ambient tint & border pulse shift
    if (this.state !== 'menu' && this.phase > 1) {
      const phaseTintColors = ['rgba(168, 85, 247, 0.08)', 'rgba(244, 63, 94, 0.1)', 'rgba(251, 191, 36, 0.11)'];
      ctx.fillStyle = phaseTintColors[Math.min(phaseTintColors.length - 1, this.phase - 2)];
      ctx.fillRect(0, 0, w, h);
    }

    // Infinite Scrolling Neon Grid
    const cell = 56;
    const offsetX = ((-camX + w * 0.5 + shakeX) % cell + cell) % cell;
    const offsetY = ((-camY + h * 0.5 + shakeY) % cell + cell) % cell;

    ctx.strokeStyle = map.gridColor;
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = offsetX; x < w; x += cell) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
    }
    for (let y = offsetY; y < h; y += cell) {
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
    }
    ctx.stroke();

    // Subtle grid intersection nodes
    ctx.fillStyle = map.nodeColor;
    for (let x = offsetX; x < w; x += cell) {
      for (let y = offsetY; y < h; y += cell) {
        if (map.id === 'cryo_void') {
          ctx.fillRect(x - 1.5, y - 1.5, 3, 3);
        } else {
          ctx.fillRect(x - 1, y - 1, 2, 2);
        }
      }
    }

    // Ambient map particles
    const tAnim = this.state === 'menu' ? this.menuTime : this.elapsed;
    ctx.fillStyle = map.ambientColor;
    for (let i = 0; i < this.ambientMotes.length; i++) {
      const m = this.ambientMotes[i];
      const mx = (((m.x - camX * 0.45 + (map.id === 'cryo_void' ? tAnim * m.speed * 0.5 : 0)) % w) + w) % w;
      const my = (((m.y - camY * 0.45 - (map.id === 'magma_core' ? tAnim * m.speed : -tAnim * m.speed * 0.35)) % h) + h) % h;
      ctx.globalAlpha = m.alpha;
      ctx.fillRect(mx, my, m.size, m.size);
    }
    ctx.globalAlpha = 1;

    if (this.state === 'menu') {
      this._renderMenuPreview(ctx, w * 0.5, h * 0.5);
      return;
    }

    ctx.save();
    ctx.translate(w * 0.5 - camX + shakeX, h * 0.5 - camY + shakeY);

    // Magnet field subtle ring
    if (this.skills.magnet_field > 0) {
      const stats = this.getStats();
      ctx.strokeStyle = 'rgba(96, 165, 250, 0.22)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([6, 8]);
      ctx.beginPath();
      ctx.arc(this.player.x, this.player.y, stats.pickupRadius * 0.62, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Pulse Waves
    for (const wave of this.pulseWaves) {
      const alpha = clamp(wave.life / wave.maxLife, 0, 1);
      ctx.save();
      ctx.globalAlpha = alpha * 0.75;
      ctx.strokeStyle = wave.color;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(wave.x, wave.y, wave.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = alpha * 0.15;
      ctx.fillStyle = wave.color;
      ctx.fill();
      ctx.restore();
    }

    // XP Gems
    for (const g of this.gems) {
      const sz = g.tier >= 3 ? 8 : g.tier === 2 ? 6.5 : 5;
      ctx.fillStyle = g.color;
      ctx.beginPath();
      ctx.moveTo(g.x, g.y - sz);
      ctx.lineTo(g.x + sz * 0.85, g.y);
      ctx.lineTo(g.x, g.y + sz);
      ctx.lineTo(g.x - sz * 0.85, g.y);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.globalAlpha = 0.65;
      ctx.fillRect(g.x - 1.2, g.y - 1.2, 2.4, 2.4);
      ctx.globalAlpha = 1;
    }

    // Gold Coins
    for (const c of this.coins) {
      ctx.fillStyle = 'rgba(251, 191, 36, 0.28)';
      ctx.beginPath();
      ctx.arc(c.x, c.y, 9, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#fbbf24';
      ctx.beginPath();
      ctx.arc(c.x, c.y, 5.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#fef3c7';
      ctx.beginPath();
      ctx.arc(c.x - 1.5, c.y - 1.5, 2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Enemies
    let activeBoss = null;
    for (const e of this.enemies) {
      if (e.isBoss) activeBoss = e;
      this._renderEnemy(ctx, e);
    }

    // Bullets
    for (const b of this.bullets) {
      ctx.save();
      ctx.fillStyle = b.color;
      ctx.globalAlpha = 0.35;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.radius * 2.1, 0, Math.PI * 2);
      ctx.fill();

      ctx.globalAlpha = 1;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.radius * 0.48, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Chain Lightnings
    for (const l of this.lightnings) {
      const alpha = clamp(l.life / l.maxLife, 0, 1);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 3;
      ctx.beginPath();
      for (let i = 0; i < l.points.length; i++) {
        const pt = l.points[i];
        if (i === 0) {
          ctx.moveTo(pt.x, pt.y);
        } else {
          const prev = l.points[i - 1];
          const mx = (prev.x + pt.x) * 0.5 + (Math.random() - 0.5) * 18;
          const my = (prev.y + pt.y) * 0.5 + (Math.random() - 0.5) * 18;
          ctx.lineTo(mx, my);
          ctx.lineTo(pt.x, pt.y);
        }
      }
      ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.restore();
    }

    // Combat Drones
    const droneLv = this.skills.combat_drone;
    if (droneLv > 0) {
      const droneCount = droneLv >= 4 ? 2 : 1;
      for (let dIdx = 0; dIdx < droneCount; dIdx++) {
        const da = this.player.droneAngle + dIdx * Math.PI;
        const dx = this.player.x + Math.cos(da) * 46;
        const dy = this.player.y + Math.sin(da) * 46;
        ctx.fillStyle = 'rgba(74, 222, 128, 0.25)';
        ctx.beginPath();
        ctx.arc(dx, dy, 12, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#4ade80';
        ctx.beginPath();
        ctx.moveTo(dx, dy - 7);
        ctx.lineTo(dx + 7, dy + 5);
        ctx.lineTo(dx - 7, dy + 5);
        ctx.closePath();
        ctx.fill();
      }
    }

    // Orbital Blades
    const bladeLv = this.skills.orbital_blades;
    if (bladeLv > 0) {
      const bladeCount = bladeLv + 1;
      const orbitR = 58 + bladeLv * 6;
      for (let b = 0; b < bladeCount; b++) {
        const ba = this.player.bladeAngle + (b * Math.PI * 2) / bladeCount;
        const bx = this.player.x + Math.cos(ba) * orbitR;
        const by = this.player.y + Math.sin(ba) * orbitR;

        ctx.save();
        ctx.translate(bx, by);
        ctx.rotate(ba + Math.PI * 0.5);
        ctx.fillStyle = 'rgba(34, 211, 238, 0.3)';
        ctx.beginPath();
        ctx.ellipse(0, 0, 14, 6, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#22d3ee';
        ctx.beginPath();
        ctx.moveTo(12, 0);
        ctx.lineTo(0, -4.5);
        ctx.lineTo(-12, 0);
        ctx.lineTo(0, 4.5);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = '#ffffff';
        ctx.fillRect(-5, -1, 10, 2);
        ctx.restore();
      }
    }

    // Player Hero
    this._renderPlayer(ctx);

    // Particles
    for (const pt of this.particles) {
      ctx.globalAlpha = clamp(pt.life / pt.maxLife, 0, 1);
      ctx.fillStyle = pt.color;
      ctx.fillRect(pt.x - pt.size * 0.5, pt.y - pt.size * 0.5, pt.size, pt.size);
    }
    ctx.globalAlpha = 1;

    // Floating damage numbers
    ctx.font = '800 12px system-ui, sans-serif';
    ctx.textAlign = 'center';
    for (const f of this.floaters) {
      ctx.globalAlpha = clamp(f.life / f.maxLife, 0, 1);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y);
    }
    ctx.globalAlpha = 1;

    ctx.restore();

    // 60-Second Phase border pulse overlay
    if (this.phaseFlashTimer > 0) {
      const pAlpha = clamp(this.phaseFlashTimer / 1.8, 0, 1) * 0.55;
      ctx.save();
      ctx.strokeStyle = this.phase >= 4 ? '#fbbf24' : this.phase === 3 ? '#34d399' : '#c084fc';
      ctx.globalAlpha = pAlpha;
      ctx.lineWidth = 8;
      ctx.strokeRect(4, 4, w - 8, h - 8);
      ctx.restore();
    }

    // Boss HP Bar Overlay (Top of canvas)
    if (activeBoss) {
      this._renderBossBar(ctx, activeBoss, w);
    }

    // Virtual Joystick Overlay
    if (this.joyActive && this.state === 'playing') {
      this._renderJoystick(ctx);
    }
  }

  _renderMenuPreview(ctx, cx, cy) {
    const hero = HERO_MAP[this.metaConfig.heroId] || HERO_MAP.runner;
    const tNow = this.menuTime;

    // Decorative orbital rings
    ctx.save();
    ctx.translate(cx, cy - 28);

    ctx.strokeStyle = hero.glow;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 46 + Math.sin(tNow * 2) * 4, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255,255,255,0.16)';
    ctx.setLineDash([8, 8]);
    ctx.beginPath();
    ctx.arc(0, 0, 68, tNow, tNow + Math.PI * 1.5);
    ctx.stroke();
    ctx.setLineDash([]);

    this._drawHeroGeometry(ctx, hero, -Math.PI / 2 + Math.sin(tNow * 0.9) * 0.25, 1.45, false);
    ctx.restore();
  }

  _renderPlayer(ctx) {
    const p = this.player;
    ctx.save();
    ctx.translate(p.x, p.y);

    // Invulnerability shield
    if (p.invulnTimer > 0) {
      ctx.strokeStyle = 'rgba(74, 222, 128, 0.75)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, p.radius + 7, 0, Math.PI * 2);
      ctx.stroke();
    }

    this._drawHeroGeometry(ctx, p.hero, p.angle, 1, p.flashTimer > 0);

    // Mini in-world HP bar under hero
    const barW = 34;
    const barH = 4;
    const ratio = clamp(p.hp / Math.max(1, p.maxHp), 0, 1);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
    ctx.fillRect(-barW * 0.5, p.radius + 9, barW, barH);
    ctx.fillStyle = ratio > 0.35 ? '#4ade80' : '#f43f5e';
    ctx.fillRect(-barW * 0.5, p.radius + 9, barW * ratio, barH);

    ctx.restore();
  }

  _drawHeroGeometry(ctx, hero, angle, scale, hitFlash) {
    ctx.save();
    ctx.scale(scale, scale);
    ctx.rotate(angle);

    // Outer neon halo
    ctx.fillStyle = hitFlash ? 'rgba(255, 255, 255, 0.65)' : hero.glow;
    ctx.globalAlpha = 0.38;
    ctx.beginPath();
    ctx.arc(0, 0, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;

    ctx.fillStyle = hitFlash ? '#ffffff' : hero.color;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;

    if (hero.id === 'samurai') {
      // Cyber Samurai swept twin-katana star
      ctx.beginPath();
      ctx.moveTo(19, 0);
      ctx.lineTo(3, 12);
      ctx.lineTo(-14, 15);
      ctx.lineTo(-7, 0);
      ctx.lineTo(-14, -15);
      ctx.lineTo(3, -12);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (hero.id === 'ranger') {
      // Volt Ranger twin-prong interceptor
      ctx.beginPath();
      ctx.moveTo(17, 0);
      ctx.lineTo(-10, 13);
      ctx.lineTo(-4, 0);
      ctx.lineTo(-10, -13);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else {
      // Neon Runner sleek delta core
      ctx.beginPath();
      ctx.moveTo(17, 0);
      ctx.lineTo(-11, 11);
      ctx.lineTo(-6, 0);
      ctx.lineTo(-11, -11);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // Glowing core dot
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(2, 0, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  _renderEnemy(ctx, e) {
    const flash = e.hitCooldown > 0.03;
    ctx.save();
    ctx.translate(e.x, e.y);

    if (e.isBoss) {
      // Boss telegraph warning glow
      if (e.telegraphTimer > 0) {
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 0, e.radius + 12, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.fillStyle = 'rgba(251, 113, 133, 0.25)';
      ctx.beginPath();
      ctx.arc(0, 0, e.radius + 11, 0, Math.PI * 2);
      ctx.fill();

      ctx.rotate(e.spinAngle);
      ctx.fillStyle = flash ? '#ffffff' : e.color;
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        const r = i % 2 === 0 ? e.radius : e.radius * 0.72;
        if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#090919';
      ctx.beginPath();
      ctx.arc(0, 0, e.radius * 0.34, 0, Math.PI * 2);
      ctx.fill();
    } else if (e.type === 'armored_drone') {
      ctx.fillStyle = 'rgba(52, 211, 153, 0.22)';
      ctx.beginPath();
      ctx.arc(0, 0, e.radius + 6, 0, Math.PI * 2);
      ctx.fill();

      ctx.rotate(e.spinAngle);
      ctx.strokeStyle = '#a7f3d0';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, e.radius + 3, 0, Math.PI * 1.4);
      ctx.stroke();

      ctx.fillStyle = flash ? '#ffffff' : e.color;
      ctx.beginPath();
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2;
        if (i === 0) ctx.moveTo(Math.cos(a) * e.radius, Math.sin(a) * e.radius);
        else ctx.lineTo(Math.cos(a) * e.radius, Math.sin(a) * e.radius);
      }
      ctx.closePath();
      ctx.fill();
    } else if (e.type === 'elite') {
      ctx.fillStyle = 'rgba(251, 191, 36, 0.26)';
      ctx.beginPath();
      ctx.arc(0, 0, e.radius + 8, 0, Math.PI * 2);
      ctx.fill();

      ctx.rotate(e.spinAngle);
      ctx.fillStyle = flash ? '#ffffff' : e.color;
      ctx.strokeStyle = '#fef3c7';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        const r = i % 2 === 0 ? e.radius : e.radius * 0.7;
        if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (e.type === 'charger') {
      if (e.telegraphTimer > 0) {
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, e.radius + 6, 0, Math.PI * 2);
        ctx.stroke();
      }
      const a = e.dashing > 0 ? Math.atan2(e.dashDirY, e.dashDirX) : Math.atan2(this.player.y - e.y, this.player.x - e.x);
      ctx.rotate(a);
      ctx.fillStyle = flash ? '#ffffff' : e.color;
      ctx.strokeStyle = '#fed7aa';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(e.radius + 5, 0);
      ctx.lineTo(-e.radius * 0.6, e.radius * 0.9);
      ctx.lineTo(-e.radius, 0);
      ctx.lineTo(-e.radius * 0.6, -e.radius * 0.9);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (e.type === 'swarmer') {
      const a = Math.atan2(this.player.y - e.y, this.player.x - e.x);
      ctx.rotate(a);
      ctx.fillStyle = flash ? '#ffffff' : e.color;
      ctx.beginPath();
      ctx.moveTo(e.radius + 2, 0);
      ctx.lineTo(-e.radius, e.radius * 0.75);
      ctx.lineTo(-e.radius, -e.radius * 0.75);
      ctx.closePath();
      ctx.fill();
    } else if (e.type === 'tank') {
      ctx.fillStyle = 'rgba(192, 132, 252, 0.2)';
      ctx.beginPath();
      ctx.arc(0, 0, e.radius + 5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = flash ? '#ffffff' : e.color;
      ctx.strokeStyle = '#f3e8ff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        if (i === 0) ctx.moveTo(Math.cos(a) * e.radius, Math.sin(a) * e.radius);
        else ctx.lineTo(Math.cos(a) * e.radius, Math.sin(a) * e.radius);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (e.type === 'dasher') {
      const a = Math.atan2(this.player.y - e.y, this.player.x - e.x);
      ctx.rotate(a);
      ctx.fillStyle = flash ? '#ffffff' : e.color;
      ctx.beginPath();
      ctx.moveTo(e.radius + 3, 0);
      ctx.lineTo(-e.radius, e.radius * 0.8);
      ctx.lineTo(-e.radius * 0.4, 0);
      ctx.lineTo(-e.radius, -e.radius * 0.8);
      ctx.closePath();
      ctx.fill();
    } else {
      // Chaser diamond
      ctx.fillStyle = 'rgba(244, 114, 182, 0.18)';
      ctx.beginPath();
      ctx.arc(0, 0, e.radius + 4, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = flash ? '#ffffff' : e.color;
      ctx.beginPath();
      ctx.moveTo(0, -e.radius);
      ctx.lineTo(e.radius, 0);
      ctx.lineTo(0, e.radius);
      ctx.lineTo(-e.radius, 0);
      ctx.closePath();
      ctx.fill();
    }

    ctx.restore();
  }

  _renderBossBar(ctx, boss, w) {
    const barW = Math.min(280, w - 36);
    const x = (w - barW) * 0.5;
    const y = 12;
    const ratio = clamp(boss.hp / Math.max(1, boss.maxHp), 0, 1);

    ctx.save();
    ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
    ctx.strokeStyle = 'rgba(251, 113, 133, 0.7)';
    ctx.lineWidth = 1.5;
    drawRoundRect(ctx, x, y, barW, 20, 10);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#fb7185';
    if (ratio > 0) {
      drawRoundRect(ctx, x + 2, y + 2, Math.max(6, (barW - 4) * ratio), 16, 8);
      ctx.fill();
    }

    ctx.fillStyle = '#ffffff';
    ctx.font = '800 10px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${t('bossLabel')} LV.${boss.bossTier}`, w * 0.5, y + 10.5);
    ctx.restore();
  }

  _renderJoystick(ctx) {
    const dx = this.joyCurrX - this.joyOriginX;
    const dy = this.joyCurrY - this.joyOriginY;
    const dist = Math.hypot(dx, dy);
    const maxR = 46;
    const clampedDist = Math.min(dist, maxR);
    const angle = dist > 0.01 ? Math.atan2(dy, dx) : 0;
    const knobX = this.joyOriginX + Math.cos(angle) * clampedDist;
    const knobY = this.joyOriginY + Math.sin(angle) * clampedDist;

    ctx.save();
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.55)';
    ctx.fillStyle = 'rgba(15, 23, 42, 0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(this.joyOriginX, this.joyOriginY, maxR, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = 'rgba(56, 189, 248, 0.85)';
    ctx.beginPath();
    ctx.arc(knobX, knobY, 19, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.globalAlpha = 0.7;
    ctx.beginPath();
    ctx.arc(knobX, knobY, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}
