import { getTowerDef, drawTowerSprite, MAX_TOWER_TIER } from './towers.js';
import { t, getTierName } from './i18n.js';

export const GRID_COLS = 5;
export const GRID_ROWS = 4;
export const GRID_SIZE = GRID_COLS * GRID_ROWS;

export const UPGRADE_DEFS = [
  { key: 'damage', maxLevel: 50, baseCost: 10, stepCost: 8, icon: '⚔️' },
  { key: 'crit', maxLevel: 20, baseCost: 12, stepCost: 10, icon: '🎯' },
  { key: 'wallHp', maxLevel: 40, baseCost: 10, stepCost: 7, icon: '🛡️' },
  { key: 'goldBonus', maxLevel: 30, baseCost: 12, stepCost: 9, icon: '🪙' }
];

export const DAILY_REWARDS = [
  { day: 1, gold: 100, gems: 15 },
  { day: 2, gold: 180, gems: 25 },
  { day: 3, gold: 300, gems: 40 },
  { day: 4, gold: 450, gems: 60 },
  { day: 5, gold: 650, gems: 85 },
  { day: 6, gold: 900, gems: 120 },
  { day: 7, gold: 1500, gems: 200 }
];

export function getLocalDateKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function diffDateDays(olderKey, newerKey) {
  if (!olderKey || !newerKey) return Infinity;
  const [y1, m1, d1] = olderKey.split('-').map(Number);
  const [y2, m2, d2] = newerKey.split('-').map(Number);
  const t1 = Date.UTC(y1, (m1 || 1) - 1, d1 || 1);
  const t2 = Date.UTC(y2, (m2 || 1) - 1, d2 || 1);
  return Math.round((t2 - t1) / 86400000);
}

function lerpAngle(current, target, factor) {
  let diff = target - current;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  return current + diff * factor;
}

function formatCompact(n) {
  const num = Math.floor(n);
  if (num >= 1_000_000) return `${(num / 1_000_000).toFixed(1)}M`;
  if (num >= 10_000) return `${(num / 1_000).toFixed(1)}K`;
  return String(num);
}

export class Game {
  constructor({ canvas, sdk, audio, savedData, onStateChange, onToast }) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.sdk = sdk;
    this.audio = audio;
    this.onStateChange = onStateChange;
    this.onToast = onToast;

    // Persistent profile state
    this.bestScore = Number(savedData.bestScore) || 0;
    this.bestWave = Math.max(1, Number(savedData.bestWave) || 1);
    this.gems = Math.max(0, Number(savedData.gems) || 0);
    this.bonusStartGold = Math.max(0, Number(savedData.bonusStartGold) || 0);
    this.upgrades = {
      damage: savedData.upgrades?.damage || 0,
      crit: savedData.upgrades?.crit || 0,
      wallHp: savedData.upgrades?.wallHp || 0,
      goldBonus: savedData.upgrades?.goldBonus || 0
    };
    this.noAds = Boolean(savedData.noAds);
    this.x2SpeedForever = Boolean(savedData.x2SpeedForever);
    this.x2ForeverEnabled = this.x2SpeedForever;
    this.onboardingDone = Boolean(savedData.onboardingDone);
    this.dailyLastClaimDate = typeof savedData.dailyLastClaimDate === 'string' ? savedData.dailyLastClaimDate : null;
    this.dailyStreak = Math.max(0, Math.min(6, Number(savedData.dailyStreak) || 0));
    this.reviewPrompted = Boolean(savedData.reviewPrompted);
    this.shortcutPrompted = Boolean(savedData.shortcutPrompted);
    this.playTimeSeconds = 0;

    // Run state
    this.playState = 'PLAYING'; // PLAYING | PAUSED | GAME_OVER
    this.overlayPaused = false;
    this.grid = new Array(GRID_SIZE).fill(null);
    this.enemies = [];
    this.projectiles = [];
    this.beams = [];
    this.particles = [];
    this.floatingTexts = [];
    this.orbitalBeams = [];

    this.wave = 1;
    this.kills = 0;
    this.score = 0;
    this.newRecordReached = false;
    this.gold = 60;
    this.towersBought = 0;
    this.hasUsedRevive = false;

    this.bastionHp = this.getBastionMaxHp();
    this.bastionHitFlash = 0;

    // Wave spawning
    this.waveQueue = [];
    this.waveTotalEnemies = 0;
    this.waveEnemiesDefeated = 0;
    this.spawnTimer = 0;
    this.waveClearTimer = 0;
    this.waveBannerTimer = 0;
    this.waveBannerText = '';
    this.waveBannerBoss = false;

    // Boosters & timers
    this.x2AdRemaining = 0; // seconds
    this.x2AdSpeedToggle = true;
    this.shakeTime = 0;
    this.shakeIntensity = 0;
    this.elapsedTime = 0;

    // Layout metrics
    this.width = 360;
    this.height = 480;
    this.dpr = 1;
    this.layout = null;

    // Pointer / Drag state
    this.dragState = null; // { index, tower, startX, startY, curX, curY, active, pointerType }
    this.selectedCell = -1;
    this.selectedTimer = 0;

    // Loop & persistence throttle
    this._rafId = 0;
    this._lastFrameTs = 0;
    this._uiSyncAccum = 0;
    this._persistPending = false;

    this._bindCanvasEvents();
    this.resize();
  }

  getBastionMaxHp() {
    return 200 + (this.upgrades.wallHp || 0) * 50;
  }

  getTowerBuyCost() {
    return 20 + this.towersBought * 6;
  }

  getDamageMultiplier() {
    return 1 + (this.upgrades.damage || 0) * 0.1;
  }

  getCritChance() {
    return Math.min(0.65, 0.05 + (this.upgrades.crit || 0) * 0.03);
  }

  getGoldMultiplier() {
    const metaMult = 1 + (this.upgrades.goldBonus || 0) * 0.1;
    let boostMult = 1;
    if (this.x2AdRemaining > 0) {
      boostMult = 2;
    } else if (this.x2SpeedForever) {
      boostMult = 1.5;
    }
    return metaMult * boostMult;
  }

  getBattleSpeedMultiplier() {
    if (this.x2SpeedForever) {
      return this.x2ForeverEnabled ? 2 : 1;
    }
    if (this.x2AdRemaining > 0) {
      return this.x2AdSpeedToggle ? 2 : 1;
    }
    return 1;
  }

  getUpgradeCost(key) {
    const def = UPGRADE_DEFS.find((d) => d.key === key);
    if (!def) return 999999;
    const lvl = this.upgrades[key] || 0;
    if (lvl >= def.maxLevel) return Infinity;
    return def.baseCost + lvl * def.stepCost;
  }

  getTotalDps() {
    const dmgMult = this.getDamageMultiplier();
    const critMult = 1 + this.getCritChance();
    let total = 0;
    for (const cell of this.grid) {
      if (!cell) continue;
      const def = getTowerDef(cell.tier);
      total += def.damage * def.fireRate * dmgMult * critMult;
    }
    return Math.round(total);
  }

  getHighestTowerTier() {
    let maxTier = 1;
    for (const cell of this.grid) {
      if (cell && cell.tier > maxTier) maxTier = cell.tier;
    }
    return maxTier;
  }

  hasEmptyCell() {
    return this.grid.some((c) => c === null);
  }

  canAffordAnyUpgrade() {
    return UPGRADE_DEFS.some((d) => {
      const lvl = this.upgrades[d.key] || 0;
      return lvl < d.maxLevel && this.gems >= this.getUpgradeCost(d.key);
    });
  }

  canClaimDaily() {
    return this.dailyLastClaimDate !== getLocalDateKey();
  }

  getEffectiveDailyIndex() {
    const today = getLocalDateKey();
    if (!this.dailyLastClaimDate) return 0;
    if (this.dailyLastClaimDate === today) return this.dailyStreak;
    const gap = diffDateDays(this.dailyLastClaimDate, today);
    if (gap === 1) return this.dailyStreak;
    return 0;
  }

  claimDailyReward(multiplier = 1) {
    if (!this.canClaimDaily()) return false;
    const dayIdx = this.getEffectiveDailyIndex();
    const reward = DAILY_REWARDS[dayIdx] || DAILY_REWARDS[0];
    const mult = Math.max(1, Math.floor(multiplier));
    const goldGain = reward.gold * mult;
    const gemsGain = reward.gems * mult;

    this.gems += gemsGain;
    if (this.playState === 'GAME_OVER') {
      this.bonusStartGold += goldGain;
    } else {
      this.gold += goldGain;
    }

    this.dailyLastClaimDate = getLocalDateKey();
    this.dailyStreak = (dayIdx + 1) % DAILY_REWARDS.length;

    this.audio.playPurchase();
    this.onToast?.(t('toastDailyClaimed', { gold: goldGain, gems: gemsGain }), 'success');
    this._persist();
    this._emitState();
    return true;
  }

  async claimDailyWithAd() {
    if (!this.canClaimDaily()) return false;
    let rewarded = false;
    await this.sdk.showRewarded({
      onOpen: () => {
        this.overlayPaused = true;
        this.audio.setPaused(true);
        this.sdk.gameplayStop();
      },
      onRewarded: () => {
        rewarded = true;
      },
      onClose: () => {
        this.overlayPaused = false;
        this.audio.setPaused(false);
        if (rewarded) {
          this.claimDailyReward(2);
        }
        this._emitState();
      }
    });
    return rewarded;
  }

  maybePromptShortcut() {
    if (
      this.shortcutPrompted
      || this.playTimeSeconds < 120
      || this.dragState?.active
      || this.sdk._adBusy
      || this.sdk._iapBusy
    ) {
      return false;
    }
    this.shortcutPrompted = true;
    this._persist();
    this.sdk.tryShowShortcut();
    return true;
  }

  start() {
    this._startNewRun();
    this._lastFrameTs = performance.now();
    const loop = (ts) => {
      const rawDt = Math.min(0.05, Math.max(0.001, (ts - this._lastFrameTs) / 1000));
      this._lastFrameTs = ts;
      this.update(rawDt);
      this.render();
      this._rafId = requestAnimationFrame(loop);
    };
    this._rafId = requestAnimationFrame(loop);
  }

  _startNewRun() {
    this.playState = 'PLAYING';
    this.overlayPaused = false;
    this.grid.fill(null);
    this.enemies = [];
    this.projectiles = [];
    this.beams = [];
    this.particles = [];
    this.floatingTexts = [];
    this.orbitalBeams = [];

    this.wave = 1;
    this.kills = 0;
    this.score = 0;
    this.newRecordReached = false;
    this.towersBought = 0;
    this.hasUsedRevive = false;
    this.gold = 60 + this.bonusStartGold;
    if (this.bonusStartGold > 0) {
      this.bonusStartGold = 0;
      this._persist();
    }

    this.bastionHp = this.getBastionMaxHp();
    this.bastionHitFlash = 0;
    this.selectedCell = -1;
    this.dragState = null;

    // Guarantee 2 adjacent Tier-1 starter towers (slots 0 & 1 for fresh onboarding)
    if (!this.onboardingDone) {
      this.grid[0] = this._createTower(1);
      this.grid[1] = this._createTower(1);
    } else {
      this.grid[1] = this._createTower(1);
      this.grid[2] = this._createTower(1);
    }

    this._beginWave(1);
    this.sdk.gameplayStart();
    this._emitState();
  }

  _createTower(tier) {
    return {
      tier,
      cooldown: Math.random() * 0.25,
      angle: -Math.PI * 0.25,
      recoil: 0,
      muzzleFlash: 0,
      spawnPop: 1
    };
  }

  _beginWave(waveNum) {
    this.wave = waveNum;
    if (waveNum > this.bestWave) {
      this.bestWave = waveNum;
    }

    const isBossWave = waveNum % 5 === 0;
    const count = isBossWave ? 6 + Math.min(12, Math.floor(waveNum * 0.6)) : 7 + Math.min(20, Math.floor(waveNum * 1.15));
    const queue = [];

    for (let i = 0; i < count; i++) {
      let type = 'grunt';
      const roll = Math.random();
      if (waveNum >= 4 && roll < 0.16) {
        type = 'wraith';
      } else if (waveNum >= 3 && roll < 0.34) {
        type = 'tank';
      } else if (waveNum >= 2 && roll < 0.56) {
        type = 'runner';
      } else if (roll < 0.72 && waveNum >= 2) {
        type = 'swarm';
      }
      queue.push(type);
    }

    if (isBossWave) {
      queue.push('boss');
    }

    this.waveQueue = queue;
    this.waveTotalEnemies = queue.length;
    this.waveEnemiesDefeated = 0;
    this.spawnTimer = 0.55;
    this.waveClearTimer = 0;

    this.waveBannerBoss = isBossWave;
    this.waveBannerText = isBossWave
      ? t('canvasBossWave', { n: waveNum })
      : t('canvasWave', { n: waveNum });
    this.waveBannerTimer = 2.4;

    this.audio.playWaveStart(isBossWave);
    this._updateScoreAndSubmit();
    this._emitState();
  }

  _spawnEnemy(type) {
    const l = this.layout;
    if (!l) return;

    const w = this.wave;
    const baseHp = Math.round(28 * Math.pow(1.26, w - 1) + (w - 1) * 14);
    const laneIdx = Math.floor(Math.random() * 3);
    const y = l.laneYs[laneIdx];
    const startX = this.width + 24;

    let hpMult = 1;
    let shieldRatio = 0;
    let speed = 36 + Math.min(28, w * 0.8);
    let radius = Math.max(10, Math.min(14, l.arenaHeight * 0.065));
    let goldMult = 1;
    let attackDmg = 10 + w * 2.2;
    let color = '#ef4444';
    let accent = '#fca5a5';
    let isBoss = false;

    if (type === 'runner') {
      hpMult = 0.68;
      speed *= 1.55;
      radius *= 0.85;
      goldMult = 0.9;
      attackDmg *= 0.75;
      color = '#10b981';
      accent = '#6ee7b7';
    } else if (type === 'tank') {
      hpMult = 2.05;
      shieldRatio = 0.42;
      speed *= 0.62;
      radius *= 1.28;
      goldMult = 1.9;
      attackDmg *= 1.65;
      color = '#6366f1';
      accent = '#c7d2fe';
    } else if (type === 'swarm') {
      hpMult = 0.52;
      speed *= 1.32;
      radius *= 0.74;
      goldMult = 0.75;
      attackDmg *= 0.6;
      color = '#f59e0b';
      accent = '#fde68a';
    } else if (type === 'wraith') {
      hpMult = 1.05;
      shieldRatio = 0.38;
      speed *= 1.15;
      radius *= 1.0;
      goldMult = 1.4;
      attackDmg *= 1.25;
      color = '#a855f7';
      accent = '#e9d5ff';
    } else if (type === 'boss') {
      isBoss = true;
      hpMult = 9.5 + Math.floor(w / 5) * 1.2;
      shieldRatio = 0.34;
      speed *= 0.52;
      radius *= 1.85;
      goldMult = 9;
      attackDmg = 28 + w * 4.5;
      color = '#dc2626';
      accent = '#fbbf24';
    }

    const maxHp = Math.max(12, Math.round(baseHp * hpMult));
    const maxShield = shieldRatio > 0 ? Math.max(8, Math.round(maxHp * shieldRatio)) : 0;
    const goldReward = Math.max(2, Math.round((5 + w * 1.4) * goldMult));

    this.enemies.push({
      id: Math.random(),
      type,
      isBoss,
      x: startX,
      y: type === 'boss' ? l.laneYs[1] : y,
      laneY: type === 'boss' ? l.laneYs[1] : y,
      hp: maxHp,
      maxHp,
      shield: maxShield,
      maxShield,
      shieldFlash: 0,
      speed,
      radius,
      goldReward,
      attackDmg,
      attackCd: 0.4,
      slowTimer: 0,
      slowFactor: 1,
      hitFlash: 0,
      walkPhase: Math.random() * Math.PI * 2,
      color,
      accent
    });
  }

  resize() {
    const parent = this.canvas.parentElement;
    if (!parent) return;
    const rect = parent.getBoundingClientRect();
    const w = Math.max(260, Math.floor(rect.width));
    const h = Math.max(300, Math.floor(rect.height));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    this.width = w;
    this.height = h;
    this.dpr = dpr;
    this.canvas.width = Math.floor(w * dpr);
    this.canvas.height = Math.floor(h * dpr);
    this.canvas.style.width = `${w}px`;
    this.canvas.style.height = `${h}px`;

    this._computeLayout();
  }

  _computeLayout() {
    const w = this.width;
    const h = this.height;

    const arenaTop = 0;
    const arenaBottom = Math.round(h * 0.455);
    const arenaHeight = arenaBottom - arenaTop;
    const wallRightX = Math.max(46, Math.min(64, Math.round(w * 0.145)));

    const laneTop = arenaTop + 34;
    const laneBottom = arenaBottom - 12;
    const laneSpan = Math.max(40, laneBottom - laneTop);
    const laneYs = [
      laneTop + laneSpan * 0.2,
      laneTop + laneSpan * 0.5,
      laneTop + laneSpan * 0.8
    ];

    const dividerH = 26;
    const dividerY = arenaBottom;
    const gridAreaTop = dividerY + dividerH + 6;
    const gridAreaBottom = h - 8;
    const availW = w - 18;
    const availH = Math.max(120, gridAreaBottom - gridAreaTop);

    const gap = Math.max(5, Math.min(8, Math.round(w * 0.018)));
    const cellW = Math.floor((availW - gap * (GRID_COLS - 1)) / GRID_COLS);
    const cellH = Math.floor((availH - gap * (GRID_ROWS - 1)) / GRID_ROWS);
    const cellSize = Math.max(34, Math.min(cellW, cellH, 74));

    const totalGridW = cellSize * GRID_COLS + gap * (GRID_COLS - 1);
    const totalGridH = cellSize * GRID_ROWS + gap * (GRID_ROWS - 1);
    const gridLeft = Math.round((w - totalGridW) / 2);
    const gridTop = Math.round(gridAreaTop + (availH - totalGridH) / 2);

    this.layout = {
      arenaTop,
      arenaBottom,
      arenaHeight,
      wallRightX,
      laneTop,
      laneBottom,
      laneYs,
      dividerY,
      dividerH,
      gridLeft,
      gridTop,
      cellSize,
      gap,
      totalGridW,
      totalGridH
    };

    // Keep existing enemies aligned proportionally if resized
    for (const e of this.enemies) {
      e.y = Math.max(laneTop + 8, Math.min(laneBottom - 8, e.y));
    }
  }

  getCellCenter(idx) {
    const l = this.layout;
    const col = idx % GRID_COLS;
    const row = Math.floor(idx / GRID_COLS);
    return {
      x: l.gridLeft + col * (l.cellSize + l.gap) + l.cellSize / 2,
      y: l.gridTop + row * (l.cellSize + l.gap) + l.cellSize / 2
    };
  }

  getCellAtPoint(px, py) {
    const l = this.layout;
    if (!l) return -1;
    for (let idx = 0; idx < GRID_SIZE; idx++) {
      const col = idx % GRID_COLS;
      const row = Math.floor(idx / GRID_COLS);
      const x = l.gridLeft + col * (l.cellSize + l.gap);
      const y = l.gridTop + row * (l.cellSize + l.gap);
      if (px >= x - 3 && px <= x + l.cellSize + 3 && py >= y - 3 && py <= y + l.cellSize + 3) {
        return idx;
      }
    }
    return -1;
  }

  getTowerRangePx(tier) {
    const def = getTowerDef(tier);
    const diag = Math.hypot(this.width, this.height);
    return diag * (def.rangeFactor * 0.92);
  }

  buyTower() {
    if (this.playState !== 'PLAYING' || this.overlayPaused) return;
    const cost = this.getTowerBuyCost();
    if (this.gold < cost) {
      this.onToast?.(t('toastNotEnoughGold'), 'warn');
      return;
    }

    const emptyIndices = [];
    for (let i = 0; i < GRID_SIZE; i++) {
      if (!this.grid[i]) emptyIndices.push(i);
    }
    if (emptyIndices.length === 0) {
      this.onToast?.(t('toastGridFull'), 'warn');
      return;
    }

    this.gold -= cost;
    this.towersBought += 1;
    const targetIdx = emptyIndices[Math.floor(Math.random() * emptyIndices.length)];
    this.grid[targetIdx] = this._createTower(1);

    const c = this.getCellCenter(targetIdx);
    this._spawnBurst(c.x, c.y, '#38bdf8', 10);
    this.audio.playBuy();
    this._emitState();
  }

  buyMetaUpgrade(key) {
    const def = UPGRADE_DEFS.find((d) => d.key === key);
    if (!def) return false;
    const lvl = this.upgrades[key] || 0;
    if (lvl >= def.maxLevel) return false;

    const cost = this.getUpgradeCost(key);
    if (this.gems < cost) {
      this.onToast?.(t('toastNotEnoughGems'), 'warn');
      return false;
    }

    this.gems -= cost;
    this.upgrades[key] = lvl + 1;

    if (key === 'wallHp') {
      this.bastionHp = Math.min(this.getBastionMaxHp(), this.bastionHp + 50);
    }

    this.audio.playUpgrade();
    this._persist();
    this._emitState();
    return true;
  }

  async triggerSupplyCrateAd() {
    if (this.playState !== 'PLAYING' || this.overlayPaused) return;
    const emptyIndices = [];
    for (let i = 0; i < GRID_SIZE; i++) {
      if (!this.grid[i]) emptyIndices.push(i);
    }
    if (emptyIndices.length === 0) {
      this.onToast?.(t('toastGridFull'), 'warn');
      return;
    }

    await this.sdk.showRewarded({
      onOpen: () => {
        this.overlayPaused = true;
        this.audio.setPaused(true);
        this.sdk.gameplayStop();
      },
      onRewarded: () => {
        const currentEmpty = [];
        for (let i = 0; i < GRID_SIZE; i++) {
          if (!this.grid[i]) currentEmpty.push(i);
        }
        if (currentEmpty.length > 0) {
          const highest = this.getHighestTowerTier();
          const dropTier = Math.max(2, Math.min(MAX_TOWER_TIER - 1, highest >= 3 ? highest - 1 : 3));
          const idx = currentEmpty[Math.floor(Math.random() * currentEmpty.length)];
          this.grid[idx] = this._createTower(dropTier);
          const pos = this.getCellCenter(idx);
          const def = getTowerDef(dropTier);
          this._spawnBurst(pos.x, pos.y, def.color, 20);
          this._addFloatingText(pos.x, pos.y - 16, `T${dropTier}!`, def.accent, 15);
          this.audio.playMerge(dropTier);
          this.onToast?.(t('toastCrateDrop', { tier: dropTier }), 'success');
        }
      },
      onClose: () => {
        this.overlayPaused = false;
        this.audio.setPaused(false);
        if (this.playState === 'PLAYING') {
          this.sdk.gameplayStart();
        }
        this._emitState();
      }
    });
  }

  async triggerX2BoostOrToggle() {
    if (this.playState !== 'PLAYING' || this.overlayPaused) return;

    if (this.x2SpeedForever) {
      this.x2ForeverEnabled = !this.x2ForeverEnabled;
      this.audio.playClick();
      this._emitState();
      return;
    }

    if (this.x2AdRemaining > 0) {
      this.x2AdSpeedToggle = !this.x2AdSpeedToggle;
      this.audio.playClick();
      this._emitState();
      return;
    }

    await this.sdk.showRewarded({
      onOpen: () => {
        this.overlayPaused = true;
        this.audio.setPaused(true);
        this.sdk.gameplayStop();
      },
      onRewarded: () => {
        this.x2AdRemaining = 180;
        this.x2AdSpeedToggle = true;
        this.audio.playUpgrade();
        this.onToast?.(t('toastX2Active'), 'success');
      },
      onClose: () => {
        this.overlayPaused = false;
        this.audio.setPaused(false);
        if (this.playState === 'PLAYING') {
          this.sdk.gameplayStart();
        }
        this._emitState();
      }
    });
  }

  async triggerOrbitalStrikeAd() {
    if (this.playState !== 'PLAYING' || this.overlayPaused) return;

    await this.sdk.showRewarded({
      onOpen: () => {
        this.overlayPaused = true;
        this.audio.setPaused(true);
        this.sdk.gameplayStop();
      },
      onRewarded: () => {
        this._executeOrbitalStrike();
      },
      onClose: () => {
        this.overlayPaused = false;
        this.audio.setPaused(false);
        if (this.playState === 'PLAYING') {
          this.sdk.gameplayStart();
        }
        this._emitState();
      }
    });
  }

  _executeOrbitalStrike() {
    const l = this.layout;
    if (l) {
      const startX = l.wallRightX + 20;
      const span = Math.max(80, this.width - startX - 18);
      for (let i = 0; i < 6; i++) {
        const bx = startX + (span * (i + 0.5)) / 6;
        this.orbitalBeams.push({
          x: bx,
          life: 0.65,
          maxLife: 0.65
        });
        this._spawnBurst(bx, l.laneYs[i % 3], '#38bdf8', 16);
      }
    }

    this.shakeTime = 0.45;
    this.shakeIntensity = 9;
    this.audio.playOrbitalStrike();

    // Blast all current enemies on screen
    const targets = [...this.enemies];
    for (const enemy of targets) {
      this._damageEnemy(enemy, enemy.hp + 999999, true);
    }

    this.onToast?.(t('toastOrbitalStrike'), 'success');
  }

  async reviveWithAd() {
    if (this.playState !== 'GAME_OVER' || this.hasUsedRevive) return;

    let rewarded = false;
    await this.sdk.showRewarded({
      onOpen: () => {
        this.audio.setPaused(true);
        this.sdk.gameplayStop();
      },
      onRewarded: () => {
        rewarded = true;
      },
      onClose: () => {
        this.audio.setPaused(false);
        if (rewarded) {
          this.hasUsedRevive = true;
          this.bastionHp = this.getBastionMaxHp();
          this.bastionHitFlash = 0.4;
          this.playState = 'PLAYING';
          this.overlayPaused = false;

          // Wipe all current enemies cleanly with golden shockwave
          const targets = [...this.enemies];
          for (const enemy of targets) {
            this._damageEnemy(enemy, enemy.hp + 999999, true);
          }

          if (this.layout) {
            this._spawnBurst(this.layout.wallRightX + 24, (this.layout.arenaTop + this.layout.arenaBottom) * 0.5, '#fbbf24', 28);
          }
          this.shakeTime = 0.35;
          this.shakeIntensity = 7;
          this.audio.playRevive();
          this.onToast?.(t('toastRevived'), 'success');
          this.sdk.gameplayStart();
        }
        this._emitState();
      }
    });
  }

  async restart({ showAd = false } = {}) {
    if (showAd && this.wave >= 3 && !this.sdk.noAds) {
      await this.sdk.showInterstitial({
        onOpen: () => {
          this.overlayPaused = true;
          this.audio.setPaused(true);
          this.sdk.gameplayStop();
        },
        onClose: () => {
          this.overlayPaused = false;
          this.audio.setPaused(false);
        }
      });
    }

    this._startNewRun();
  }

  grantIapReward(productId) {
    if (productId === 'no_ads') {
      this.noAds = true;
      this.sdk.noAds = true;
    } else if (productId === 'x2_speed_forever') {
      this.x2SpeedForever = true;
      this.x2ForeverEnabled = true;
    } else if (productId === 'gems_pack') {
      this.gems += 500;
      if (this.playState === 'GAME_OVER') {
        this.bonusStartGold += 2000;
      } else {
        this.gold += 2000;
      }
    }
    this._persist();
    this._emitState();
  }

  pauseForOverlay() {
    this.overlayPaused = true;
  }

  resumeFromOverlay() {
    this.overlayPaused = false;
  }

  update(rawDt) {
    this.elapsedTime += rawDt;

    if (this.selectedTimer > 0) {
      this.selectedTimer -= rawDt;
      if (this.selectedTimer <= 0) {
        this.selectedCell = -1;
      }
    }

    if (this.shakeTime > 0) {
      this.shakeTime = Math.max(0, this.shakeTime - rawDt);
    }

    if (this.playState !== 'PLAYING' || this.overlayPaused) {
      return;
    }

    this.playTimeSeconds += rawDt;

    // Countdown 3-minute AD x2 booster using real time
    if (this.x2AdRemaining > 0) {
      this.x2AdRemaining = Math.max(0, this.x2AdRemaining - rawDt);
    }

    const speedMult = this.getBattleSpeedMultiplier();
    const dt = rawDt * speedMult;

    if (this.bastionHitFlash > 0) {
      this.bastionHitFlash = Math.max(0, this.bastionHitFlash - rawDt * 2.5);
    }
    if (this.waveBannerTimer > 0) {
      this.waveBannerTimer = Math.max(0, this.waveBannerTimer - rawDt);
    }

    // Wave enemy spawning
    if (this.waveQueue.length > 0) {
      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0) {
        const nextType = this.waveQueue.shift();
        this._spawnEnemy(nextType);
        const baseInterval = Math.max(0.45, 1.35 - this.wave * 0.03);
        this.spawnTimer = nextType === 'swarm' ? 0.35 : baseInterval;
      }
    } else if (this.enemies.length === 0) {
      if (this.waveClearTimer <= 0) {
        this._onWaveCleared();
      } else {
        this.waveClearTimer -= dt;
        if (this.waveClearTimer <= 0) {
          this._beginWave(this.wave + 1);
        }
      }
    }

    // Update towers
    this._updateTowers(dt);

    // Update projectiles
    this._updateProjectiles(dt);

    // Update enemies
    this._updateEnemies(dt);

    // Update beams, orbital beams, particles, floating texts
    for (let i = this.beams.length - 1; i >= 0; i--) {
      this.beams[i].life -= rawDt;
      if (this.beams[i].life <= 0) this.beams.splice(i, 1);
    }
    for (let i = this.orbitalBeams.length - 1; i >= 0; i--) {
      this.orbitalBeams[i].life -= rawDt;
      if (this.orbitalBeams[i].life <= 0) this.orbitalBeams.splice(i, 1);
    }
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx * rawDt;
      p.y += p.vy * rawDt;
      p.vx *= 0.94;
      p.vy *= 0.94;
      p.life -= rawDt;
      if (p.life <= 0) this.particles.splice(i, 1);
    }
    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const f = this.floatingTexts[i];
      f.y -= 28 * rawDt;
      f.life -= rawDt;
      if (f.life <= 0) this.floatingTexts.splice(i, 1);
    }

    // Periodic UI sync for timers & gold counters
    this._uiSyncAccum += rawDt;
    if (this._uiSyncAccum >= 0.12) {
      this._uiSyncAccum = 0;
      this._emitState();
    }
  }

  _onWaveCleared() {
    const isBoss = this.wave % 5 === 0;
    const goldBonus = Math.round((16 + this.wave * 4.5) * this.getGoldMultiplier());
    const gemReward = 1 + Math.floor(this.wave / 4) + (isBoss ? 5 : 0);

    this.gold += goldBonus;
    this.gems += gemReward;

    this.waveClearTimer = 2.0;
    this.waveBannerText = t('canvasWaveClear');
    this.waveBannerBoss = false;
    this.waveBannerTimer = 1.9;

    const l = this.layout;
    if (l) {
      const cx = this.width * 0.56;
      const cy = (l.arenaTop + l.arenaBottom) * 0.52;
      this._addFloatingText(cx, cy - 10, `+${goldBonus} 🪙  +${gemReward} 💎`, '#fbbf24', 14);
    }

    this._updateScoreAndSubmit();

    let reviewTriggered = false;
    if (
      !this.reviewPrompted
      && (this.wave >= 3 || isBoss)
      && !this.dragState?.active
      && !this.sdk._adBusy
      && !this.sdk._iapBusy
    ) {
      this.reviewPrompted = true;
      reviewTriggered = true;
      this.sdk.tryRequestReview();
    }

    if (!reviewTriggered) {
      this.maybePromptShortcut();
    }

    this._persist();
    this._emitState();
  }

  _updateTowers(dt) {
    if (!this.layout) return;

    for (let idx = 0; idx < GRID_SIZE; idx++) {
      const tower = this.grid[idx];
      if (!tower) continue;

      if (tower.recoil > 0) tower.recoil = Math.max(0, tower.recoil - dt * 6);
      if (tower.muzzleFlash > 0) tower.muzzleFlash = Math.max(0, tower.muzzleFlash - dt * 9);
      if (tower.spawnPop > 0) tower.spawnPop = Math.max(0, tower.spawnPop - dt * 5);

      tower.cooldown -= dt;
      if (this.enemies.length === 0) continue;

      // Skip firing while actively dragged
      if (this.dragState && this.dragState.active && this.dragState.index === idx) continue;

      const pos = this.getCellCenter(idx);
      const range = this.getTowerRangePx(tower.tier);

      // Target enemy closest to Bastion wall within range
      let bestTarget = null;
      let bestX = Infinity;
      for (const e of this.enemies) {
        if (e.hp <= 0) continue;
        const d = Math.hypot(e.x - pos.x, e.y - pos.y);
        if (d <= range && e.x < bestX) {
          bestX = e.x;
          bestTarget = e;
        }
      }

      if (!bestTarget) continue;

      const targetAngle = Math.atan2(bestTarget.y - pos.y, bestTarget.x - pos.x);
      tower.angle = lerpAngle(tower.angle, targetAngle, Math.min(1, dt * 16));

      if (tower.cooldown > 0) continue;

      const def = getTowerDef(tower.tier);
      tower.cooldown = 1 / def.fireRate;
      tower.angle = targetAngle;
      tower.recoil = 1;
      tower.muzzleFlash = 1;

      this._fireTower(pos, tower.tier, def, bestTarget);
    }
  }

  _fireTower(pos, tier, def, target) {
    const rawDmg = def.damage * this.getDamageMultiplier();
    const isCrit = Math.random() < this.getCritChance();
    const dmg = Math.round(isCrit ? rawDmg * 2 : rawDmg);

    this.audio.playShoot(def.style);
    if (isCrit) this.audio.playCrit();

    if (def.style === 'laser' || def.style === 'chain' || def.style === 'archon') {
      // Instant beam / chain lightning
      const hitList = [target];
      if (def.chain > 0) {
        let last = target;
        for (let c = 0; c < def.chain; c++) {
          let nextBest = null;
          let nextDist = 140;
          for (const e of this.enemies) {
            if (e.hp <= 0 || hitList.includes(e)) continue;
            const d = Math.hypot(e.x - last.x, e.y - last.y);
            if (d < nextDist) {
              nextDist = d;
              nextBest = e;
            }
          }
          if (!nextBest) break;
          hitList.push(nextBest);
          last = nextBest;
        }
      }

      const points = [{ x: pos.x, y: pos.y }, ...hitList.map((e) => ({ x: e.x, y: e.y }))];
      this.beams.push({
        points,
        color: def.color,
        accent: def.accent,
        jagged: def.chain > 0,
        width: def.style === 'archon' ? 4 : 2.6,
        life: 0.16,
        maxLife: 0.16
      });

      hitList.forEach((enemy, i) => {
        const mult = i === 0 ? 1 : 0.72;
        if (def.slow > 0) {
          enemy.slowTimer = 1.1;
          enemy.slowFactor = 1 - def.slow;
        }
        this._damageEnemy(enemy, Math.round(dmg * mult), isCrit && i === 0);
        if (def.splash > 0 && i === 0) {
          this._applySplash(enemy.x, enemy.y, def.splash, Math.round(dmg * 0.55), def.color, enemy);
        }
      });
      return;
    }

    // Physical or energy projectile
    const angle = Math.atan2(target.y - pos.y, target.x - pos.x);
    const muzzleDist = (this.layout?.cellSize || 50) * 0.36;
    const startX = pos.x + Math.cos(angle) * muzzleDist;
    const startY = pos.y + Math.sin(angle) * muzzleDist;

    this.projectiles.push({
      x: startX,
      y: startY,
      vx: Math.cos(angle) * def.projSpeed,
      vy: Math.sin(angle) * def.projSpeed,
      speed: def.projSpeed,
      targetId: target.id,
      dmg,
      isCrit,
      color: def.color,
      accent: def.accent,
      style: def.style,
      splash: def.splash,
      pierceLeft: def.pierce,
      chain: def.chain,
      slow: def.slow,
      hitIds: new Set(),
      trail: [{ x: startX, y: startY }],
      radius: def.splash > 0 ? 5.5 : 4,
      life: 2.2
    });
  }

  _updateProjectiles(dt) {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.projectiles.splice(i, 1);
        continue;
      }

      p.trail.push({ x: p.x, y: p.y });
      if (p.trail.length > 6) p.trail.shift();

      // Slight homing onto target if still alive and non-piercing
      if (p.pierceLeft === 1) {
        const tgt = this.enemies.find((e) => e.id === p.targetId && e.hp > 0);
        if (tgt) {
          const dx = tgt.x - p.x;
          const dy = tgt.y - p.y;
          const dist = Math.hypot(dx, dy);
          if (dist > 1) {
            p.vx = (dx / dist) * p.speed;
            p.vy = (dy / dist) * p.speed;
          }
        }
      }

      p.x += p.vx * dt;
      p.y += p.vy * dt;

      if (p.x < -30 || p.x > this.width + 60 || p.y < -30 || p.y > this.height + 30) {
        this.projectiles.splice(i, 1);
        continue;
      }

      // Collision check against enemies
      for (let j = 0; j < this.enemies.length; j++) {
        const e = this.enemies[j];
        if (e.hp <= 0 || p.hitIds.has(e.id)) continue;
        const d = Math.hypot(e.x - p.x, e.y - p.y);
        if (d <= e.radius + p.radius + 4) {
          p.hitIds.add(e.id);
          if (p.slow > 0) {
            e.slowTimer = 1.15;
            e.slowFactor = 1 - p.slow;
          }
          this._damageEnemy(e, p.dmg, p.isCrit);

          if (p.splash > 0) {
            this._applySplash(p.x, p.y, p.splash, Math.round(p.dmg * 0.6), p.color, e);
          }

          p.pierceLeft -= 1;
          if (p.pierceLeft <= 0) {
            this.projectiles.splice(i, 1);
            break;
          }
        }
      }
    }
  }

  _applySplash(cx, cy, radius, splashDmg, color, excludeEnemy) {
    this.particles.push({
      ring: true,
      x: cx,
      y: cy,
      vx: 0,
      vy: 0,
      radius,
      color,
      life: 0.24,
      maxLife: 0.24
    });

    for (const e of [...this.enemies]) {
      if (e === excludeEnemy || e.hp <= 0) continue;
      if (Math.hypot(e.x - cx, e.y - cy) <= radius + e.radius) {
        this._damageEnemy(e, splashDmg, false);
      }
    }
  }

  _damageEnemy(enemy, dmg, isCrit) {
    if (!enemy || enemy.hp <= 0) return;

    let remaining = dmg;
    if (enemy.shield > 0) {
      const absorbed = Math.min(enemy.shield, remaining);
      enemy.shield -= absorbed;
      enemy.shieldFlash = 0.16;
      remaining -= absorbed;
      if (enemy.shield <= 0) {
        this._spawnBurst(enemy.x, enemy.y, '#38bdf8', 10);
      }
    }

    if (remaining > 0) {
      enemy.hp -= remaining;
      enemy.hitFlash = 0.14;
    }

    if (this.floatingTexts.length < 35) {
      this._addFloatingText(
        enemy.x + (Math.random() - 0.5) * 14,
        enemy.y - enemy.radius - 4,
        isCrit ? `${formatCompact(dmg)}!` : formatCompact(dmg),
        isCrit ? '#fbbf24' : remaining <= 0 ? '#67e8f9' : '#f8fafc',
        isCrit ? 13 : 11
      );
    }

    if (enemy.hp <= 0) {
      const idx = this.enemies.indexOf(enemy);
      if (idx !== -1) this.enemies.splice(idx, 1);

      this.kills += 1;
      this.waveEnemiesDefeated += 1;

      const goldGain = Math.max(1, Math.round(enemy.goldReward * this.getGoldMultiplier()));
      this.gold += goldGain;

      if (enemy.isBoss) {
        this.gems += 3;
        this.shakeTime = 0.25;
        this.shakeIntensity = 6;
        this._addFloatingText(enemy.x, enemy.y - 18, `+${goldGain} 🪙  +3 💎`, '#fbbf24', 13);
      } else if (Math.random() < 0.35) {
        this._addFloatingText(enemy.x, enemy.y - 10, `+${goldGain}🪙`, '#fde047', 11);
      }

      this._spawnBurst(enemy.x, enemy.y, enemy.color, enemy.isBoss ? 22 : 9);
      this.audio.playEnemyDie(enemy.isBoss);
      this._updateScoreAndSubmit();
    }
  }

  _updateEnemies(dt) {
    if (!this.layout) return;
    const stopX = this.layout.wallRightX;

    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      if (e.hitFlash > 0) e.hitFlash = Math.max(0, e.hitFlash - dt);
      if (e.shieldFlash > 0) e.shieldFlash = Math.max(0, e.shieldFlash - dt);
      if (e.slowTimer > 0) {
        e.slowTimer -= dt;
        if (e.slowTimer <= 0) e.slowFactor = 1;
      }

      e.walkPhase += dt * (e.isBoss ? 4.5 : 8);

      const targetX = stopX + e.radius + 4;
      if (e.x > targetX) {
        e.x = Math.max(targetX, e.x - e.speed * e.slowFactor * dt);
      } else {
        // Enemy strikes Bastion wall periodically
        e.attackCd -= dt;
        if (e.attackCd <= 0) {
          e.attackCd = e.isBoss ? 1.15 : 0.95;
          const hitDmg = Math.round(e.attackDmg);
          this.bastionHp = Math.max(0, this.bastionHp - hitDmg);
          this.bastionHitFlash = 0.3;
          this.shakeTime = 0.14;
          this.shakeIntensity = e.isBoss ? 6 : 3;
          this.audio.playBastionHit();
          this._addFloatingText(stopX - 4, e.y - 12, `-${hitDmg}`, '#f87171', 12);
          this._spawnBurst(stopX + 2, e.y, '#ef4444', 6);

          if (this.bastionHp <= 0) {
            this._triggerGameOver();
            return;
          }
        }
      }
    }
  }

  _triggerGameOver() {
    this.playState = 'GAME_OVER';
    this.dragState = null;
    this.audio.playGameOver();
    this.sdk.gameplayStop();
    this._updateScoreAndSubmit();
    this._persist();
    this._emitState();
    this.maybePromptShortcut();
  }

  _updateScoreAndSubmit() {
    this.score = this.wave * 100 + this.kills;
    if (this.score > this.bestScore) {
      this.bestScore = this.score;
      this.newRecordReached = true;
      this.sdk.submitScore(this.bestScore);
    }
  }

  _spawnBurst(x, y, color, count) {
    for (let i = 0; i < count; i++) {
      if (this.particles.length > 180) break;
      const angle = Math.random() * Math.PI * 2;
      const speed = 35 + Math.random() * 115;
      this.particles.push({
        ring: false,
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        radius: 2 + Math.random() * 3,
        color,
        life: 0.25 + Math.random() * 0.25,
        maxLife: 0.5
      });
    }
  }

  _addFloatingText(x, y, text, color, size = 12) {
    this.floatingTexts.push({
      x,
      y,
      text,
      color,
      size,
      life: 0.72,
      maxLife: 0.72
    });
  }

  _bindCanvasEvents() {
    const getLocalPos = (e) => {
      const rect = this.canvas.getBoundingClientRect();
      return {
        x: e.clientX - rect.left,
        y: e.clientY - rect.top
      };
    };

    this.canvas.addEventListener('pointerdown', (e) => {
      this.audio.unlock();
      if (this.playState !== 'PLAYING' || this.overlayPaused) return;
      const pos = getLocalPos(e);
      const cellIdx = this.getCellAtPoint(pos.x, pos.y);
      if (cellIdx !== -1 && this.grid[cellIdx]) {
        this.canvas.setPointerCapture?.(e.pointerId);
        this.dragState = {
          pointerId: e.pointerId,
          index: cellIdx,
          tower: this.grid[cellIdx],
          startX: pos.x,
          startY: pos.y,
          curX: pos.x,
          curY: pos.y,
          active: false,
          pointerType: e.pointerType
        };
      } else {
        this.selectedCell = -1;
      }
    });

    this.canvas.addEventListener('pointermove', (e) => {
      if (!this.dragState || e.pointerId !== this.dragState.pointerId) return;
      const pos = getLocalPos(e);
      this.dragState.curX = pos.x;
      this.dragState.curY = pos.y;
      if (!this.dragState.active && Math.hypot(pos.x - this.dragState.startX, pos.y - this.dragState.startY) > 7) {
        this.dragState.active = true;
        this.selectedCell = -1;
      }
    });

    const finishDrag = (e) => {
      if (!this.dragState || e.pointerId !== this.dragState.pointerId) return;
      const drag = this.dragState;
      this.dragState = null;

      if (!drag.active) {
        // Simple tap: toggle tower inspector ring/badge
        this.selectedCell = this.selectedCell === drag.index ? -1 : drag.index;
        this.selectedTimer = 2.6;
        this.audio.playClick();
        return;
      }

      const dropY = drag.pointerType === 'touch' ? drag.curY - 14 : drag.curY;
      const targetIdx = this.getCellAtPoint(drag.curX, dropY);
      if (targetIdx === -1 || targetIdx === drag.index) return;

      const sourceTower = this.grid[drag.index];
      const targetTower = this.grid[targetIdx];
      if (!sourceTower) return;

      if (!targetTower) {
        // Move to empty cell
        this.grid[targetIdx] = sourceTower;
        this.grid[drag.index] = null;
        this.audio.playClick();
      } else if (targetTower.tier === sourceTower.tier && sourceTower.tier < MAX_TOWER_TIER) {
        // Merge!
        const nextTier = sourceTower.tier + 1;
        this.grid[targetIdx] = this._createTower(nextTier);
        this.grid[drag.index] = null;

        if (!this.onboardingDone) {
          this.onboardingDone = true;
          this._persist();
        }

        const c = this.getCellCenter(targetIdx);
        const def = getTowerDef(nextTier);
        this._spawnBurst(c.x, c.y, def.color, 22);
        this._spawnBurst(c.x, c.y, '#fbbf24', 10);
        this._addFloatingText(c.x, c.y - 16, t('canvasTierUp', { tier: nextTier }), def.accent, 15);

        const mergeGold = Math.round(nextTier * 4 * this.getGoldMultiplier());
        this.gold += mergeGold;
        this.audio.playMerge(nextTier);
      } else {
        // Swap distinct tiers
        this.grid[targetIdx] = sourceTower;
        this.grid[drag.index] = targetTower;
        this.audio.playClick();
      }

      this._emitState();
    };

    this.canvas.addEventListener('pointerup', finishDrag);
    this.canvas.addEventListener('pointercancel', finishDrag);
  }

  render() {
    const l = this.layout;
    if (!l) return;

    const ctx = this.ctx;
    ctx.save();
    ctx.scale(this.dpr, this.dpr);

    // Camera shake offset
    if (this.shakeTime > 0) {
      const mag = this.shakeIntensity * (this.shakeTime / 0.4);
      ctx.translate((Math.random() - 0.5) * mag * 2, (Math.random() - 0.5) * mag * 2);
    }

    this._renderArena(ctx, l);
    this._renderBastion(ctx, l);
    this._renderDivider(ctx, l);
    this._renderGrid(ctx, l);
    this._renderEntities(ctx, l);
    this._renderOnboardingHint(ctx, l);
    this._renderSelectedOverlay(ctx, l);
    this._renderDraggedTower(ctx, l);

    ctx.restore();
  }

  _renderArena(ctx, l) {
    // Dark-slate cyber battlefield background
    const bgGrad = ctx.createLinearGradient(0, l.arenaTop, 0, l.arenaBottom);
    bgGrad.addColorStop(0, '#0a0f1e');
    bgGrad.addColorStop(1, '#111a2e');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, l.arenaTop, this.width, l.arenaHeight);

    // Subtle tactical grid lines
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.06)';
    ctx.lineWidth = 1;
    const step = 32;
    for (let x = l.wallRightX; x < this.width; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, l.arenaTop + 26);
      ctx.lineTo(x, l.arenaBottom);
      ctx.stroke();
    }

    // 3 Battle Lane tracks
    for (const ly of l.laneYs) {
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.08)';
      ctx.lineWidth = 12;
      ctx.beginPath();
      ctx.moveTo(l.wallRightX + 2, ly);
      ctx.lineTo(this.width, ly);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(251, 191, 36, 0.22)';
      ctx.lineWidth = 1;
      ctx.setLineDash([8, 10]);
      ctx.beginPath();
      ctx.moveTo(l.wallRightX + 4, ly);
      ctx.lineTo(this.width, ly);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Top Wave Status Strip inside arena
    const prog = this.waveTotalEnemies > 0
      ? Math.min(1, this.waveEnemiesDefeated / this.waveTotalEnemies)
      : 0;
    const barW = Math.min(160, Math.round(this.width * 0.4));
    const barX = Math.round((this.width - barW) / 2);
    const barY = 8;

    ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
    ctx.strokeStyle = this.wave % 5 === 0 ? 'rgba(239, 68, 68, 0.7)' : 'rgba(251, 191, 36, 0.4)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(barX, barY, barW, 18, 9);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = this.wave % 5 === 0 ? '#ef4444' : '#f59e0b';
    ctx.beginPath();
    ctx.roundRect(barX + 2, barY + 2, Math.max(0, (barW - 4) * prog), 14, 7);
    ctx.fill();

    ctx.fillStyle = '#f8fafc';
    ctx.font = '800 10px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const label = this.waveBannerTimer > 0
      ? this.waveBannerText
      : `${t('wave').toUpperCase()} ${this.wave}`;
    ctx.fillText(label, barX + barW / 2, barY + 9.5);
  }

  _renderBastion(ctx, l) {
    const w = l.wallRightX;
    const h = l.arenaHeight;

    // Armored wall body
    const wallGrad = ctx.createLinearGradient(0, 0, w, 0);
    wallGrad.addColorStop(0, '#1e293b');
    wallGrad.addColorStop(0.75, '#334155');
    wallGrad.addColorStop(1, '#475569');
    ctx.fillStyle = wallGrad;
    ctx.fillRect(0, l.arenaTop, w - 4, h);

    // Battlements / Gold trim
    ctx.fillStyle = this.bastionHitFlash > 0 ? '#ef4444' : '#f59e0b';
    ctx.fillRect(w - 7, l.arenaTop, 4, h);

    // Glowing energy shield arc in front of Bastion
    const hpRatio = Math.max(0, Math.min(1, this.bastionHp / this.getBastionMaxHp()));
    ctx.strokeStyle = this.bastionHitFlash > 0
      ? 'rgba(248, 113, 113, 0.9)'
      : `rgba(56, 189, 248, ${0.35 + hpRatio * 0.45})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(w - 1, l.arenaTop + 8);
    ctx.quadraticCurveTo(w + 10, l.arenaTop + h * 0.5, w - 1, l.arenaBottom - 8);
    ctx.stroke();

    // Bastion emblem & HP readout
    const cx = (w - 6) / 2;
    const cy = l.arenaTop + h * 0.44;
    ctx.fillStyle = '#0f172a';
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(cx, cy, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#fbbf24';
    ctx.font = '800 13px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('🏰', cx, cy + 1);

    // HP bar inside wall footer
    const hpBarW = w - 12;
    const hpBarX = 4;
    const hpBarY = l.arenaBottom - 26;
    ctx.fillStyle = '#090d16';
    ctx.beginPath();
    ctx.roundRect(hpBarX, hpBarY, hpBarW, 9, 4);
    ctx.fill();

    ctx.fillStyle = hpRatio > 0.4 ? '#22c55e' : hpRatio > 0.2 ? '#f59e0b' : '#ef4444';
    ctx.beginPath();
    ctx.roundRect(hpBarX + 1, hpBarY + 1, Math.max(0, (hpBarW - 2) * hpRatio), 7, 3);
    ctx.fill();

    ctx.fillStyle = '#f8fafc';
    ctx.font = '800 9px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(`${Math.ceil(this.bastionHp)}`, cx, hpBarY + 15);
  }

  _renderDivider(ctx, l) {
    const grad = ctx.createLinearGradient(0, l.dividerY, this.width, l.dividerY);
    grad.addColorStop(0, '#1e293b');
    grad.addColorStop(0.5, '#0f172a');
    grad.addColorStop(1, '#1e293b');
    ctx.fillStyle = grad;
    ctx.fillRect(0, l.dividerY, this.width, l.dividerH);

    ctx.strokeStyle = 'rgba(251, 191, 36, 0.45)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, l.dividerY);
    ctx.lineTo(this.width, l.dividerY);
    ctx.moveTo(0, l.dividerY + l.dividerH);
    ctx.lineTo(this.width, l.dividerY + l.dividerH);
    ctx.stroke();

    const midY = l.dividerY + l.dividerH / 2;
    ctx.font = '800 10px "Segoe UI", system-ui, sans-serif';
    ctx.textBaseline = 'middle';

    ctx.fillStyle = '#94a3b8';
    ctx.textAlign = 'left';
    ctx.fillText(t('canvasGridLabel'), 12, midY);

    ctx.fillStyle = '#fbbf24';
    ctx.textAlign = 'center';
    ctx.fillText(t('canvasMergeHint'), this.width * 0.52, midY);

    ctx.fillStyle = '#38bdf8';
    ctx.textAlign = 'right';
    ctx.fillText(`${t('canvasDpsLabel')}: ${formatCompact(this.getTotalDps())}`, this.width - 10, midY);
  }

  _renderGrid(ctx, l) {
    // Grid background
    ctx.fillStyle = '#090e1a';
    ctx.fillRect(0, l.dividerY + l.dividerH, this.width, this.height - (l.dividerY + l.dividerH));

    const draggingTier = this.dragState?.active ? this.dragState.tower.tier : null;
    const dropHoverIdx = this.dragState?.active
      ? this.getCellAtPoint(
          this.dragState.curX,
          this.dragState.pointerType === 'touch' ? this.dragState.curY - 14 : this.dragState.curY
        )
      : -1;

    for (let idx = 0; idx < GRID_SIZE; idx++) {
      const col = idx % GRID_COLS;
      const row = Math.floor(idx / GRID_COLS);
      const x = l.gridLeft + col * (l.cellSize + l.gap);
      const y = l.gridTop + row * (l.cellSize + l.gap);
      const tower = this.grid[idx];

      const isMergeMatch = draggingTier !== null
        && idx !== this.dragState.index
        && tower
        && tower.tier === draggingTier
        && draggingTier < MAX_TOWER_TIER;

      const isHovered = dropHoverIdx === idx && idx !== this.dragState?.index;

      // Cell socket
      ctx.fillStyle = isHovered ? 'rgba(56, 189, 248, 0.16)' : '#141c2f';
      ctx.strokeStyle = isMergeMatch
        ? '#fbbf24'
        : isHovered
          ? '#38bdf8'
          : this.selectedCell === idx
            ? '#38bdf8'
            : 'rgba(148, 163, 184, 0.22)';
      ctx.lineWidth = isMergeMatch || isHovered ? 2.2 : 1.2;

      ctx.beginPath();
      ctx.roundRect(x, y, l.cellSize, l.cellSize, 10);
      ctx.fill();
      ctx.stroke();

      if (tower) {
        const isBeingDragged = this.dragState?.active && this.dragState.index === idx;
        if (isBeingDragged) {
          ctx.save();
          ctx.globalAlpha = 0.28;
          drawTowerSprite(ctx, x + l.cellSize / 2, y + l.cellSize / 2, l.cellSize, tower.tier, tower.angle, 0, this.elapsedTime, false);
          ctx.restore();
        } else {
          const popScale = 1 + tower.spawnPop * 0.22;
          ctx.save();
          const cx = x + l.cellSize / 2;
          const cy = y + l.cellSize / 2;
          ctx.translate(cx, cy);
          ctx.scale(popScale, popScale);
          drawTowerSprite(ctx, 0, 0, l.cellSize, tower.tier, tower.angle, tower.recoil, this.elapsedTime, true, tower.muzzleFlash);
          ctx.restore();
        }
      }
    }
  }

  _drawEnemyUnit(ctx, e) {
    const bob = Math.sin(e.walkPhase) * 1.8;
    const ex = e.x;
    const ey = e.y + bob;
    const r = e.radius;
    const bodyFill = e.hitFlash > 0 ? '#ffffff' : e.slowTimer > 0 ? '#38bdf8' : e.color;

    ctx.save();
    // Ground shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.38)';
    ctx.beginPath();
    ctx.ellipse(ex, e.y + r * 0.88, r * 0.82, r * 0.3, 0, 0, Math.PI * 2);
    ctx.fill();

    // Boss rotating tactical aura
    if (e.isBoss) {
      ctx.save();
      ctx.translate(ex, ey);
      ctx.rotate(this.elapsedTime * 1.4);
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.72)';
      ctx.lineWidth = 2.2;
      ctx.setLineDash([7, 5]);
      ctx.beginPath();
      ctx.arc(0, 0, r + 6, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    ctx.fillStyle = bodyFill;
    ctx.strokeStyle = e.accent;
    ctx.lineWidth = e.isBoss ? 2.4 : 1.6;

    if (e.type === 'runner') {
      // Sleek fast scout interceptor with speed fins + exhaust glow
      ctx.fillStyle = 'rgba(16, 185, 129, 0.35)';
      ctx.beginPath();
      ctx.moveTo(ex + r * 0.65, ey - r * 0.25);
      ctx.lineTo(ex + r * 1.45, ey);
      ctx.lineTo(ex + r * 0.65, ey + r * 0.25);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = bodyFill;
      ctx.beginPath();
      ctx.moveTo(ex - r * 1.25, ey);
      ctx.lineTo(ex + r * 0.25, ey - r * 0.85);
      ctx.lineTo(ex + r * 1.05, ey - r * 0.92);
      ctx.lineTo(ex + r * 0.55, ey);
      ctx.lineTo(ex + r * 1.05, ey + r * 0.92);
      ctx.lineTo(ex + r * 0.25, ey + r * 0.85);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Cockpit slit
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.moveTo(ex - r * 0.65, ey);
      ctx.lineTo(ex - r * 0.15, ey - r * 0.24);
      ctx.lineTo(ex - r * 0.15, ey + r * 0.24);
      ctx.closePath();
      ctx.fill();
    } else if (e.type === 'tank') {
      // Heavy armored juggernaut with beveled octagonal hull + shoulder armor plates
      ctx.beginPath();
      ctx.moveTo(ex - r * 0.95, ey - r * 0.55);
      ctx.lineTo(ex - r * 0.45, ey - r * 1.02);
      ctx.lineTo(ex + r * 0.72, ey - r * 0.95);
      ctx.lineTo(ex + r * 1.02, ey - r * 0.45);
      ctx.lineTo(ex + r * 1.02, ey + r * 0.45);
      ctx.lineTo(ex + r * 0.72, ey + r * 0.95);
      ctx.lineTo(ex - r * 0.45, ey + r * 1.02);
      ctx.lineTo(ex - r * 0.95, ey + r * 0.55);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Shoulder armor plates
      ctx.fillStyle = '#312e81';
      ctx.fillRect(ex - r * 0.35, ey - r * 0.95, r * 0.85, r * 0.32);
      ctx.fillRect(ex - r * 0.35, ey + r * 0.63, r * 0.85, r * 0.32);

      // Glowing visor slit
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(ex - r * 0.78, ey - r * 0.22, r * 0.46, r * 0.44);
      ctx.fillStyle = '#a5b4fc';
      ctx.fillRect(ex - r * 0.72, ey - r * 0.12, r * 0.24, r * 0.24);
    } else if (e.type === 'wraith') {
      // Arcane wraith diamond silhouette with floating side crystals
      ctx.beginPath();
      ctx.moveTo(ex - r * 1.15, ey);
      ctx.lineTo(ex, ey - r * 0.98);
      ctx.lineTo(ex + r * 1.05, ey);
      ctx.lineTo(ex, ey + r * 0.98);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#e9d5ff';
      ctx.beginPath();
      ctx.arc(ex - r * 0.22, ey, r * 0.28, 0, Math.PI * 2);
      ctx.fill();
    } else if (e.type === 'swarm') {
      // Tri-blade mini-drone
      ctx.beginPath();
      ctx.moveTo(ex - r * 1.15, ey);
      ctx.lineTo(ex + r * 0.8, ey - r * 0.92);
      ctx.lineTo(ex + r * 0.38, ey);
      ctx.lineTo(ex + r * 0.8, ey + r * 0.92);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (e.isBoss) {
      // Towering Dreadnought Boss with shoulder pauldrons & golden crown
      ctx.beginPath();
      ctx.roundRect(ex - r * 0.95, ey - r * 0.92, r * 1.9, r * 1.84, 7);
      ctx.fill();
      ctx.stroke();

      // Armored pauldrons
      ctx.fillStyle = '#7f1d1d';
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.roundRect(ex - r * 0.55, ey - r * 1.14, r * 1.15, r * 0.34, 4);
      ctx.roundRect(ex - r * 0.55, ey + r * 0.8, r * 1.15, r * 0.34, 4);
      ctx.fill();
      ctx.stroke();

      // Glowing boss visor & core
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.roundRect(ex - r * 0.78, ey - r * 0.36, r * 0.62, r * 0.72, 3);
      ctx.fill();
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath();
      ctx.arc(ex - r * 0.54, ey - r * 0.14, r * 0.13, 0, Math.PI * 2);
      ctx.arc(ex - r * 0.54, ey + r * 0.14, r * 0.13, 0, Math.PI * 2);
      ctx.fill();

      // Golden Boss Crown above head
      const crownY = ey - r * 1.08;
      ctx.fillStyle = '#fbbf24';
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(ex - r * 0.45, crownY + 2);
      ctx.lineTo(ex - r * 0.52, crownY - 7);
      ctx.lineTo(ex - r * 0.2, crownY - 2);
      ctx.lineTo(ex, crownY - 9);
      ctx.lineTo(ex + r * 0.2, crownY - 2);
      ctx.lineTo(ex + r * 0.52, crownY - 7);
      ctx.lineTo(ex + r * 0.45, crownY + 2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else {
      // Grunt cyber-raider: angular armored hex with visor & horn fins
      ctx.beginPath();
      ctx.moveTo(ex - r * 0.98, ey - r * 0.36);
      ctx.lineTo(ex - r * 0.3, ey - r * 0.96);
      ctx.lineTo(ex + r * 0.82, ey - r * 0.76);
      ctx.lineTo(ex + r * 0.95, ey);
      ctx.lineTo(ex + r * 0.82, ey + r * 0.76);
      ctx.lineTo(ex - r * 0.3, ey + r * 0.96);
      ctx.lineTo(ex - r * 0.98, ey + r * 0.36);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#0f172a';
      ctx.fillRect(ex - r * 0.72, ey - r * 0.26, r * 0.45, r * 0.52);
      ctx.fillStyle = '#fde047';
      ctx.fillRect(ex - r * 0.65, ey - r * 0.14, r * 0.18, r * 0.28);
    }

    // Front energy shield arc for shielded enemies
    if (e.shield > 0) {
      ctx.strokeStyle = e.shieldFlash > 0 ? '#ffffff' : '#38bdf8';
      ctx.lineWidth = e.isBoss ? 3.2 : 2.3;
      ctx.beginPath();
      ctx.arc(ex - r * 0.15, ey, r * 1.18, Math.PI * 0.68, Math.PI * 1.32);
      ctx.stroke();
    }

    // Crisp rounded HP + Shield bars above enemy
    const showBars = e.hp < e.maxHp || e.shield > 0 || e.isBoss;
    if (showBars) {
      const bw = e.isBoss ? r * 2.7 : r * 2.25;
      const bh = e.isBoss ? 5.5 : 4;
      const bx = ex - bw / 2;
      const hpY = ey - r - (e.isBoss ? 19 : 9);

      // HP bar track + fill
      ctx.fillStyle = 'rgba(11, 17, 32, 0.92)';
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.4)';
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.roundRect(bx, hpY, bw, bh, bh / 2);
      ctx.fill();
      ctx.stroke();

      const hpPct = Math.max(0, Math.min(1, e.hp / e.maxHp));
      if (hpPct > 0) {
        ctx.fillStyle = e.isBoss ? '#fbbf24' : '#ef4444';
        ctx.beginPath();
        ctx.roundRect(bx + 0.6, hpY + 0.6, Math.max(2, (bw - 1.2) * hpPct), bh - 1.2, (bh - 1.2) / 2);
        ctx.fill();
      }

      // Shield bar above HP bar when unit has shield
      if (e.maxShield > 0 && e.shield > 0) {
        const sh = e.isBoss ? 4.5 : 3.2;
        const sy = hpY - sh - 2;
        ctx.fillStyle = 'rgba(11, 17, 32, 0.92)';
        ctx.beginPath();
        ctx.roundRect(bx, sy, bw, sh, sh / 2);
        ctx.fill();

        const shPct = Math.max(0, Math.min(1, e.shield / e.maxShield));
        ctx.fillStyle = e.shieldFlash > 0 ? '#ffffff' : '#38bdf8';
        ctx.beginPath();
        ctx.roundRect(bx + 0.6, sy + 0.5, Math.max(2, (bw - 1.2) * shPct), sh - 1, (sh - 1) / 2);
        ctx.fill();
      }

      if (e.isBoss) {
        const tagY = e.shield > 0 ? hpY - 13 : hpY - 7;
        ctx.fillStyle = '#fbbf24';
        ctx.font = '800 9px "Segoe UI", system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(t('canvasBossTag'), ex, tagY);
      }
    }

    ctx.restore();
  }

  _renderEntities(ctx, l) {
    // Beams (laser / chain)
    for (const b of this.beams) {
      const alpha = Math.max(0, b.life / b.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = b.color;
      ctx.lineWidth = b.width;
      ctx.lineCap = 'round';
      ctx.beginPath();
      for (let i = 0; i < b.points.length; i++) {
        const pt = b.points[i];
        if (i === 0) {
          ctx.moveTo(pt.x, pt.y);
        } else if (b.jagged) {
          const prev = b.points[i - 1];
          const mx = (prev.x + pt.x) * 0.5 + (Math.random() - 0.5) * 14;
          const my = (prev.y + pt.y) * 0.5 + (Math.random() - 0.5) * 14;
          ctx.lineTo(mx, my);
          ctx.lineTo(pt.x, pt.y);
        } else {
          ctx.lineTo(pt.x, pt.y);
        }
      }
      ctx.stroke();

      ctx.strokeStyle = b.accent;
      ctx.lineWidth = Math.max(1, b.width * 0.45);
      ctx.stroke();
      ctx.restore();
    }

    // Enemies
    for (const e of this.enemies) {
      this._drawEnemyUnit(ctx, e);
    }

    // Projectiles + glowing trails
    for (const p of this.projectiles) {
      ctx.save();
      if (p.trail && p.trail.length >= 2) {
        for (let i = 1; i < p.trail.length; i++) {
          const a = p.trail[i - 1];
          const b = p.trail[i];
          const frac = i / p.trail.length;
          ctx.strokeStyle = p.color;
          ctx.globalAlpha = frac * 0.55;
          ctx.lineWidth = Math.max(1.2, p.radius * 1.15 * frac);
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }
      }

      ctx.globalAlpha = 1;
      ctx.fillStyle = p.accent;
      ctx.shadowColor = p.color;
      ctx.shadowBlur = 9;

      const ang = Math.atan2(p.vy, p.vx);
      ctx.translate(p.x, p.y);
      ctx.rotate(ang);

      if (p.style === 'arrow' || p.style === 'bolt' || p.style === 'pierce' || p.style === 'void') {
        ctx.beginPath();
        ctx.moveTo(p.radius * 1.7, 0);
        ctx.lineTo(-p.radius * 1.1, -p.radius * 0.72);
        ctx.lineTo(-p.radius * 0.5, 0);
        ctx.lineTo(-p.radius * 1.1, p.radius * 0.72);
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.arc(0, 0, p.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(0, 0, p.radius * 0.56, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Orbital Strike beams
    for (const ob of this.orbitalBeams) {
      const alpha = Math.max(0, ob.life / ob.maxLife);
      const beamW = 26 * alpha;
      ctx.save();
      ctx.globalAlpha = alpha * 0.9;
      const grad = ctx.createLinearGradient(ob.x - beamW, 0, ob.x + beamW, 0);
      grad.addColorStop(0, 'rgba(56, 189, 248, 0)');
      grad.addColorStop(0.5, '#e0f2fe');
      grad.addColorStop(1, 'rgba(56, 189, 248, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(ob.x - beamW, l.arenaTop, beamW * 2, l.arenaHeight);
      ctx.restore();
    }

    // Particles & splash rings
    for (const pt of this.particles) {
      const alpha = Math.max(0, pt.life / pt.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      if (pt.ring) {
        const prog = 1 - alpha;
        ctx.strokeStyle = pt.color;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.radius * (0.35 + prog * 0.65), 0, Math.PI * 2);
        ctx.stroke();
      } else {
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.radius * alpha, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Floating damage & gold texts
    for (const f of this.floatingTexts) {
      const alpha = Math.max(0, f.life / f.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = f.color;
      ctx.font = `800 ${f.size}px "Segoe UI", system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.strokeStyle = 'rgba(0,0,0,0.65)';
      ctx.lineWidth = 2.5;
      ctx.strokeText(f.text, f.x, f.y);
      ctx.fillText(f.text, f.x, f.y);
      ctx.restore();
    }
  }

  _renderOnboardingHint(ctx, l) {
    if (this.playState !== 'PLAYING' || this.onboardingDone || this.dragState?.active) return;

    const t1Slots = [];
    for (let i = 0; i < GRID_SIZE; i++) {
      if (this.grid[i]?.tier === 1) {
        t1Slots.push(i);
        if (t1Slots.length >= 2) break;
      }
    }
    if (t1Slots.length < 2) return;

    const a = this.getCellCenter(t1Slots[0]);
    const b = this.getCellCenter(t1Slots[1]);
    const ctrlX = (a.x + b.x) * 0.5;
    const ctrlY = Math.min(a.y, b.y) - Math.max(26, l.cellSize * 0.58);

    ctx.save();

    // Pulsing highlight frames around both T1 starter cells
    const pulseAlpha = 0.5 + 0.45 * Math.sin(this.elapsedTime * 5);
    ctx.strokeStyle = `rgba(251, 191, 36, ${pulseAlpha})`;
    ctx.lineWidth = 2.5;
    for (const slot of t1Slots) {
      const col = slot % GRID_COLS;
      const row = Math.floor(slot / GRID_COLS);
      const sx = l.gridLeft + col * (l.cellSize + l.gap);
      const sy = l.gridTop + row * (l.cellSize + l.gap);
      ctx.beginPath();
      ctx.roundRect(sx - 1.5, sy - 1.5, l.cellSize + 3, l.cellSize + 3, 11);
      ctx.stroke();
    }

    // Animated glowing dashed arc between the two Tier-1 towers
    ctx.strokeStyle = '#fbbf24';
    ctx.shadowColor = 'rgba(251, 191, 36, 0.85)';
    ctx.shadowBlur = 10;
    ctx.lineWidth = 3;
    ctx.setLineDash([7, 5]);
    ctx.lineDashOffset = -this.elapsedTime * 28;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y - 4);
    ctx.quadraticCurveTo(ctrlX, ctrlY, b.x, b.y - 4);
    ctx.stroke();
    ctx.setLineDash([]);

    // Arrowhead at target tower B
    const tipX = b.x;
    const tipY = b.y - 4;
    const tangentAng = Math.atan2(tipY - ctrlY, tipX - ctrlX);
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.moveTo(tipX, tipY);
    ctx.lineTo(tipX - Math.cos(tangentAng - 0.5) * 9, tipY - Math.sin(tangentAng - 0.5) * 9);
    ctx.lineTo(tipX - Math.cos(tangentAng + 0.5) * 9, tipY - Math.sin(tangentAng + 0.5) * 9);
    ctx.closePath();
    ctx.fill();

    // Animated hand gliding along the Bezier curve
    const u = (this.elapsedTime * 0.78) % 1;
    const inv = 1 - u;
    const handX = inv * inv * a.x + 2 * inv * u * ctrlX + u * u * b.x;
    const handY = inv * inv * (a.y - 4) + 2 * inv * u * ctrlY + u * u * (b.y - 4);
    ctx.shadowBlur = 6;
    ctx.font = '20px "Segoe UI Emoji", "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('👆', handX + 2, handY + 10);

    // Localized hint pill below or above the pair
    const hintText = t('onboardingHint');
    ctx.shadowBlur = 0;
    ctx.font = '800 11.5px "Segoe UI", system-ui, sans-serif';
    const textW = ctx.measureText(hintText).width;
    const pillW = Math.min(this.width - 20, Math.max(150, textW + 22));
    const pillH = 24;
    const pillX = Math.max(10, Math.min(this.width - pillW - 10, ctrlX - pillW / 2));
    const pillY = Math.max(l.arenaBottom + l.dividerH + 4, Math.min(l.gridTop + l.cellSize + 8, Math.max(a.y, b.y) + l.cellSize * 0.55));

    ctx.fillStyle = 'rgba(11, 17, 32, 0.94)';
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(pillX, pillY, pillW, pillH, 12);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#fef08a';
    ctx.fillText(hintText, pillX + pillW / 2, pillY + pillH / 2 + 0.5);

    ctx.restore();
  }

  _renderSelectedOverlay(ctx, l) {
    if (this.selectedCell < 0 || !this.grid[this.selectedCell]) return;
    const tower = this.grid[this.selectedCell];
    const pos = this.getCellCenter(this.selectedCell);
    const range = this.getTowerRangePx(tower.tier);
    const def = getTowerDef(tower.tier);
    const dps = Math.round(def.damage * def.fireRate * this.getDamageMultiplier());

    ctx.save();
    ctx.strokeStyle = def.color;
    ctx.globalAlpha = 0.28;
    ctx.lineWidth = 1.5;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.arc(pos.x, pos.y, range, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    // Floating compact info pill
    const pillW = Math.min(200, this.width - 24);
    const pillX = Math.max(12, Math.min(this.width - pillW - 12, pos.x - pillW / 2));
    const pillY = Math.max(l.arenaBottom + 4, pos.y - l.cellSize * 0.9);
    ctx.save();
    ctx.fillStyle = 'rgba(15, 23, 42, 0.94)';
    ctx.strokeStyle = def.color;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(pillX, pillY, pillW, 24, 8);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#f8fafc';
    ctx.font = '800 11px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`T${tower.tier} ${getTierName(tower.tier)} • ${formatCompact(dps)} ${t('canvasDpsLabel')}`, pillX + pillW / 2, pillY + 12);
    ctx.restore();
  }

  _renderDraggedTower(ctx, l) {
    if (!this.dragState?.active) return;
    const { tower, curX, curY, pointerType } = this.dragState;
    const drawY = pointerType === 'touch' ? curY - 14 : curY;
    const range = this.getTowerRangePx(tower.tier);
    const def = getTowerDef(tower.tier);

    ctx.save();
    ctx.strokeStyle = def.color;
    ctx.globalAlpha = 0.22;
    ctx.lineWidth = 1.5;
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.arc(curX, drawY, range, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    ctx.save();
    ctx.translate(curX, drawY);
    ctx.scale(1.16, 1.16);
    drawTowerSprite(ctx, 0, 0, l.cellSize, tower.tier, tower.angle, 0, this.elapsedTime, true);
    ctx.restore();
  }

  _persist() {
    if (this._persistPending) return;
    this._persistPending = true;
    queueMicrotask(() => {
      this._persistPending = false;
      this.sdk.saveData({
        bestScore: this.bestScore,
        bestWave: this.bestWave,
        gems: this.gems,
        bonusStartGold: this.bonusStartGold,
        upgrades: this.upgrades,
        noAds: this.noAds,
        x2SpeedForever: this.x2SpeedForever,
        onboardingDone: this.onboardingDone,
        dailyLastClaimDate: this.dailyLastClaimDate,
        dailyStreak: this.dailyStreak,
        reviewPrompted: this.reviewPrompted,
        shortcutPrompted: this.shortcutPrompted,
        lang: document.documentElement.lang || 'ru',
        muted: this.audio.muted
      });
    });
  }

  _emitState() {
    this.onStateChange?.({
      playState: this.playState,
      gold: this.gold,
      gems: this.gems,
      wave: this.wave,
      kills: this.kills,
      score: this.score,
      bestScore: this.bestScore,
      newRecordReached: this.newRecordReached,
      buyCost: this.getTowerBuyCost(),
      hasEmptyCell: this.hasEmptyCell(),
      hasUsedRevive: this.hasUsedRevive,
      upgrades: { ...this.upgrades },
      canAffordUpgrade: this.canAffordAnyUpgrade(),
      noAds: this.noAds,
      x2SpeedForever: this.x2SpeedForever,
      x2ForeverEnabled: this.x2ForeverEnabled,
      x2AdRemaining: this.x2AdRemaining,
      x2AdSpeedToggle: this.x2AdSpeedToggle,
      onboardingDone: this.onboardingDone,
      canClaimDaily: this.canClaimDaily(),
      dailyLastClaimDate: this.dailyLastClaimDate,
      dailyStreak: this.dailyStreak,
      dailyDayIndex: this.getEffectiveDailyIndex()
    });
  }
}
