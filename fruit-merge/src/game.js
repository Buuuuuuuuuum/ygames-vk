import { FRUITS, SPAWN_MAX_TIER, pickRandomSpawnTier } from './fruits.js';
import { PhysicsWorld, CANVAS_W, CANVAS_H, DROP_Y } from './physics.js';
import { GameRenderer, drawFruitGraphic } from './renderer.js';
import { t, getFruitName } from './i18n.js';

const DROP_COOLDOWN = 0.45;
const COMBO_WINDOW = 1.6;

export class Game {
  constructor({ canvas, nextCanvas, sdk, audio, onStateChange, savedData }) {
    this.canvas = canvas;
    this.nextCanvas = nextCanvas;
    this.sdk = sdk;
    this.audio = audio;
    this.onStateChange = onStateChange;

    this.world = new PhysicsWorld();
    this.renderer = new GameRenderer(canvas);

    this.mode = 'PLAYING'; // PLAYING | HAMMER | GAME_OVER | PAUSED
    this.prevModeBeforePause = 'PLAYING';
    this.score = 0;
    this.bestScore = savedData?.bestScore || 0;
    this.highestTier = Math.max(SPAWN_MAX_TIER, savedData?.highestTier || SPAWN_MAX_TIER);
    this.newRecordReached = false;

    this.currentTier = pickRandomSpawnTier();
    this.nextTier = pickRandomSpawnTier();
    this.aimX = CANVAS_W * 0.5;
    this.dropCooldown = 0;
    this.isDragging = false;
    this.hoveredFruit = null;

    this.comboCount = 0;
    this.comboTimer = 0;

    this.boosters = {
      hammer: 1,
      shake: 1,
      upgrade: 1
    };
    this.hasUsedRevive = false;

    this._rafId = null;
    this._lastTime = 0;
    this._saveTimer = 0;

    this._bindCanvasInput();
    this._drawNextPreview();
  }

  start() {
    this._lastTime = performance.now();
    this.sdk.gameplayStart();
    this._emitUI();

    const loop = (now) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - this._lastTime) / 1000));
      this._lastTime = now;
      this.update(dt);
      this.render();
      this._rafId = requestAnimationFrame(loop);
    };
    this._rafId = requestAnimationFrame(loop);
  }

  resize() {
    this.renderer.resize();
    this._drawNextPreview();
  }

  update(dt) {
    this.renderer.updateEffects(dt);

    if (this.mode === 'PAUSED' || this.mode === 'GAME_OVER') {
      return;
    }

    if (this.dropCooldown > 0) {
      this.dropCooldown = Math.max(0, this.dropCooldown - dt);
    }

    if (this.comboTimer > 0) {
      this.comboTimer = Math.max(0, this.comboTimer - dt);
      if (this.comboTimer === 0) {
        this.comboCount = 0;
      }
    }

    const res = this.world.step(dt);

    if (res.bounceIntensity > 0) {
      this.audio.playBounce(res.bounceIntensity);
    }

    if (res.merges.length > 0) {
      this._handleMerges(res.merges);
    }

    this._dangerProgress = res.dangerProgress;

    if (res.isGameOver) {
      this._triggerGameOver();
    }

    if (this._saveTimer > 0) {
      this._saveTimer -= dt;
      if (this._saveTimer <= 0) {
        this._persist();
      }
    }
  }

  render() {
    const dropTargetY = this.world.getHighestDropY(this.aimX, this.currentTier);
    this.renderer.render({
      fruits: this.world.fruits,
      mode: this.mode,
      aimX: this.aimX,
      currentTier: this.currentTier,
      dropTargetY,
      canDrop: this.dropCooldown <= 0,
      dangerProgress: this._dangerProgress || 0,
      shakeTimer: this.world.shakeTimer,
      hoveredFruit: this.hoveredFruit
    });
  }

  _handleMerges(merges) {
    let anyNewHigh = false;

    for (const m of merges) {
      this.comboCount = this.comboTimer > 0 ? this.comboCount + 1 : 1;
      this.comboTimer = COMBO_WINDOW;

      const def = FRUITS[m.tier];
      const comboMult = 1 + Math.min(this.comboCount - 1, 5) * 0.2;
      const gained = Math.round(def.score * comboMult * (m.isMaxCombo ? 2 : 1));

      this._addScore(gained);

      if (m.tier > this.highestTier) {
        this.highestTier = m.tier;
        anyNewHigh = true;
      }

      this.audio.playMerge(m.tier, this.comboCount);
      this.renderer.spawnBurst(m.x, m.y, def.innerColor, m.isMaxCombo ? 26 : 14, m.tier >= 7);

      if (m.isMaxCombo) {
        this.renderer.spawnPopup(m.x, m.y - 12, `${t('watermelonBoom')} +${gained}`, '#fde047', true);
      } else if (this.comboCount >= 2) {
        this.renderer.spawnPopup(
          m.x,
          m.y - 10,
          `${t('combo')} x${this.comboCount}! +${gained}`,
          '#fde047',
          true
        );
      } else {
        this.renderer.spawnPopup(m.x, m.y - 6, `+${gained}`, '#ffffff', false);
      }
    }

    if (anyNewHigh) {
      this._persist();
    }
    this._emitUI();
  }

  _addScore(points) {
    this.score += points;
    if (this.score > this.bestScore) {
      this.bestScore = this.score;
      this.newRecordReached = true;
    }
    if (this._saveTimer <= 0) {
      this._saveTimer = 2.0;
    }
  }

  _triggerGameOver() {
    if (this.mode === 'GAME_OVER') return;
    this.mode = 'GAME_OVER';
    this.isDragging = false;
    this.hoveredFruit = null;
    this.audio.playGameOver();
    this.sdk.gameplayStop();
    this._persist();
    this.sdk.submitScore(this.bestScore);
    this._emitUI();
  }

  async restart({ showAd = true } = {}) {
    if (showAd && this.score > 40) {
      this.pauseForOverlay();
      this.sdk.gameplayStop();
      await this.sdk.showInterstitial({
        onOpen: () => {
          this.audio.setPaused(true);
          this.sdk.gameplayStop();
        },
        onClose: () => this.audio.setPaused(false)
      });
    }

    this.world.reset();
    this.renderer.resetEffects();
    this.score = 0;
    this.newRecordReached = false;
    this.comboCount = 0;
    this.comboTimer = 0;
    this.dropCooldown = 0.15;
    this.hasUsedRevive = false;
    this._dangerProgress = 0;
    this.hoveredFruit = null;

    this.currentTier = pickRandomSpawnTier();
    this.nextTier = pickRandomSpawnTier();
    this.aimX = this.world.clampDropX(CANVAS_W * 0.5, this.currentTier);
    this.mode = 'PLAYING';

    this._drawNextPreview();
    this.sdk.gameplayStart();
    this._emitUI();
  }

  async reviveWithAd() {
    if (this.mode !== 'GAME_OVER' || this.hasUsedRevive) return;
    this.pauseForOverlay();

    const rewarded = await this.sdk.showRewarded({
      onOpen: () => {
        this.audio.setPaused(true);
        this.sdk.gameplayStop();
      },
      onRewarded: () => {},
      onClose: () => this.audio.setPaused(false)
    });

    if (!rewarded) {
      this.mode = 'GAME_OVER';
      this._emitUI();
      return;
    }

    this.hasUsedRevive = true;
    const removed = this.world.clearTopFruits(0.35);
    for (const f of removed) {
      const def = FRUITS[f.tier];
      this.renderer.spawnBurst(f.x, f.y, def.innerColor, 10, false);
    }
    this.audio.playUpgrade();
    this._dangerProgress = 0;
    this.dropCooldown = 0.35;
    this.mode = 'PLAYING';
    this.sdk.gameplayStart();
    this._emitUI();
  }

  async activateHammer() {
    if (this.mode === 'HAMMER') {
      this.cancelHammer();
      return;
    }
    if (this.mode !== 'PLAYING' || this.world.fruits.length === 0) return;

    if (this.boosters.hammer <= 0) {
      const ok = await this._watchBoosterAd();
      if (!ok) return;
      this.boosters.hammer += 1;
    }

    this.mode = 'HAMMER';
    this.hoveredFruit = null;
    this.audio.playClick();
    this._emitUI();
  }

  cancelHammer() {
    if (this.mode !== 'HAMMER') return;
    this.mode = 'PLAYING';
    this.hoveredFruit = null;
    this.audio.playClick();
    this._emitUI();
  }

  async activateShake() {
    if (this.mode !== 'PLAYING' || this.world.fruits.length === 0) return;

    if (this.boosters.shake <= 0) {
      const ok = await this._watchBoosterAd();
      if (!ok) return;
      this.boosters.shake += 1;
    }

    this.boosters.shake -= 1;
    this.world.shakeJar();
    this.audio.playShake();
    this._emitUI();
  }

  async activateUpgrade() {
    if (this.mode !== 'PLAYING') return;

    if (this.boosters.upgrade <= 0) {
      const ok = await this._watchBoosterAd();
      if (!ok) return;
      this.boosters.upgrade += 1;
    }

    const upgraded = this.world.upgradeLowestFruit();
    if (upgraded) {
      this.boosters.upgrade -= 1;
      const def = FRUITS[upgraded.tier];
      this.audio.playUpgrade();
      this.renderer.spawnBurst(upgraded.x, upgraded.y, def.innerColor, 16, true);
      this.renderer.spawnPopup(upgraded.x, upgraded.y - 12, getFruitName(upgraded.tier), '#fde047', true);
      this._addScore(def.score);
      if (upgraded.tier > this.highestTier) {
        this.highestTier = upgraded.tier;
        this._persist();
      }
      this._emitUI();
      return;
    }

    // Fallback when jar has no upgradable fruit: bump held fruit tier
    this.boosters.upgrade -= 1;
    this.currentTier = Math.min(SPAWN_MAX_TIER, this.currentTier + 1);
    this.aimX = this.world.clampDropX(this.aimX, this.currentTier);
    this.audio.playUpgrade();
    this._emitUI();
  }

  async _watchBoosterAd() {
    this.pauseForOverlay();
    this.sdk.gameplayStop();
    let granted = false;

    const ok = await this.sdk.showRewarded({
      onOpen: () => {
        this.audio.setPaused(true);
        this.sdk.gameplayStop();
      },
      onRewarded: () => {
        granted = true;
      },
      onClose: () => this.audio.setPaused(false)
    });

    this.resumeFromOverlay();
    if (this.mode === 'PLAYING' || this.mode === 'HAMMER') {
      this.sdk.gameplayStart();
    }
    return Boolean(ok || granted);
  }

  pauseForOverlay() {
    if (this.mode !== 'PAUSED') {
      this.prevModeBeforePause = this.mode;
      this.mode = 'PAUSED';
    }
    this.isDragging = false;
  }

  resumeFromOverlay() {
    if (this.mode === 'PAUSED') {
      this.mode = this.prevModeBeforePause === 'PAUSED' ? 'PLAYING' : this.prevModeBeforePause;
    }
  }

  _dropCurrentFruit() {
    if (this.mode !== 'PLAYING' || this.dropCooldown > 0) return;

    const x = this.world.clampDropX(this.aimX, this.currentTier);
    this.world.spawnFruit(this.currentTier, x, DROP_Y, {
      vy: 45,
      graceTimer: 1.15,
      scaleAnim: 1.1
    });
    this.audio.playDrop();

    this.currentTier = this.nextTier;
    this.nextTier = pickRandomSpawnTier();
    this.aimX = this.world.clampDropX(this.aimX, this.currentTier);
    this.dropCooldown = DROP_COOLDOWN;

    this._drawNextPreview();
  }

  _drawNextPreview() {
    if (!this.nextCanvas) return;
    const ctx = this.nextCanvas.getContext('2d');
    const size = 52;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.nextCanvas.width = size * dpr;
    this.nextCanvas.height = size * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, size, size);

    const previewRadius = Math.min(18, Math.max(11, FRUITS[this.nextTier].radius * 0.55));
    drawFruitGraphic(ctx, this.nextTier, size * 0.5, size * 0.55, previewRadius, 0, 1, false);
  }

  _toCanvasCoords(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * CANVAS_W;
    const y = ((clientY - rect.top) / rect.height) * CANVAS_H;
    return { x, y };
  }

  _bindCanvasInput() {
    this.canvas.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      this.audio.unlock();

      const { x, y } = this._toCanvasCoords(e.clientX, e.clientY);

      if (this.mode === 'HAMMER') {
        const hit = this.world.findFruitAt(x, y);
        if (hit) {
          this._smashFruit(hit);
        }
        return;
      }

      if (this.mode !== 'PLAYING') return;

      this.isDragging = true;
      this.aimX = this.world.clampDropX(x, this.currentTier);
      try {
        this.canvas.setPointerCapture(e.pointerId);
      } catch {
        // Ignore if unsupported
      }
    });

    this.canvas.addEventListener('pointermove', (e) => {
      const { x, y } = this._toCanvasCoords(e.clientX, e.clientY);

      if (this.mode === 'HAMMER') {
        this.hoveredFruit = this.world.findFruitAt(x, y);
        return;
      }

      if (this.mode !== 'PLAYING') return;
      if (this.isDragging || e.pointerType === 'mouse') {
        this.aimX = this.world.clampDropX(x, this.currentTier);
      }
    });

    const endPointer = (e) => {
      if (this.mode !== 'PLAYING' || !this.isDragging) return;
      this.isDragging = false;
      const { x } = this._toCanvasCoords(e.clientX, e.clientY);
      this.aimX = this.world.clampDropX(x, this.currentTier);
      this._dropCurrentFruit();
    };

    this.canvas.addEventListener('pointerup', endPointer);
    this.canvas.addEventListener('pointercancel', () => {
      this.isDragging = false;
    });
  }

  _smashFruit(fruit) {
    if (!this.world.removeFruit(fruit)) return;
    this.boosters.hammer = Math.max(0, this.boosters.hammer - 1);
    const def = FRUITS[fruit.tier];
    this.audio.playHammer();
    this.renderer.spawnBurst(fruit.x, fruit.y, def.innerColor, 20, true);
    this.mode = 'PLAYING';
    this.hoveredFruit = null;
    this._emitUI();
  }

  _persist() {
    this.sdk.saveData({
      bestScore: this.bestScore,
      highestTier: this.highestTier,
      lang: document.documentElement.lang || 'ru',
      muted: this.audio.muted
    });
  }

  _emitUI() {
    this.onStateChange?.({
      score: this.score,
      bestScore: this.bestScore,
      highestTier: this.highestTier,
      mode: this.mode,
      boosters: { ...this.boosters },
      hasUsedRevive: this.hasUsedRevive,
      newRecordReached: this.newRecordReached
    });
  }
}
