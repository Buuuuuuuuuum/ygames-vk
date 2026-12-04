import {
  DANGER_ROW,
  GRID_ROWS,
  colsInRow,
  createEmptyGrid,
  findAnchoredCells,
  generateDailyLevel,
  generateLevel,
  getHexNeighbors,
  isValidCell
} from './levels.js';
import { BUBBLE_COLORS, getTheme } from './themes.js';

const SQRT3 = Math.sqrt(3);
const BUCKET_BONUSES = [50, 100, 250, 100, 50];
const MIN_AIM_DEG = 12;
const MAX_AIM_DEG = 168;

function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

function easeOutCubic(x) {
  return 1 - Math.pow(1 - x, 3);
}

export class BubbleShooterGame {
  constructor(canvas, { audio, onHudChange, onBoosterConsumed, onFirstShot, onLevelWin, onGameOver } = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.audio = audio;
    this.onHudChange = onHudChange;
    this.onBoosterConsumed = onBoosterConsumed;
    this.onFirstShot = onFirstShot;
    this.onLevelWin = onLevelWin;
    this.onGameOver = onGameOver;

    this.level = 1;
    this.isDailyMode = false;
    this.dailyDate = '';
    this.numColors = 3;
    this.grid = createEmptyGrid();
    this.shotsLimit = 30;
    this.shotsLeft = 30;
    this.shotsFired = 0;
    this.levelScore = 0;
    this.starThresholds = [200, 600, 1200];
    this.combo = 0;

    this.currentBubble = 0;
    this.nextBubble = 0;
    this.activeBooster = null; // null | 'fireball' | 'rainbow' | 'laser'

    this.themeId = 'cyber';
    this.showOnboarding = false;
    this.paused = false;
    this.levelWon = false;
    this.gameOver = false;
    this.roundEnding = null; // null | 'win' | 'lose'
    this.loseReason = 'shots';
    this.endTimer = 0;
    this.pendingShotsBonus = 0;

    this.aimDeg = 90;
    this.aimValid = true;
    this.isPointerAiming = false;
    this.pointerMode = null; // null | 'aim' | 'swapCandidate'
    this.pointerDownPos = { x: 0, y: 0 };
    this.keysHeld = new Set();

    this.shot = null;
    this.fallingBubbles = [];
    this.popRings = [];
    this.particles = [];
    this.floatTexts = [];
    this.bucketFlash = [0, 0, 0, 0, 0];
    this.cannonRecoil = 0;
    this.swapAnim = 0;
    this.shakeTimer = 0;
    this.shakePower = 0;
    this.ambientMotes = this._createAmbientMotes(26);

    // Layout metrics (updated in resize)
    this.width = 360;
    this.height = 520;
    this.dpr = 1;
    this.R = 16;
    this.boardLeft = 8;
    this.boardRight = 352;
    this.boardTop = 12;
    this.boardW = 344;
    this.bucketH = 38;
    this.dangerY = 340;
    this.cannonX = 180;
    this.cannonY = 450;
    this.nextX = 120;
    this.nextY = 460;

    this._rafId = 0;
    this._lastFrame = performance.now();

    this._bindEvents();
  }

  _createAmbientMotes(count) {
    const out = [];
    for (let i = 0; i < count; i++) {
      out.push({
        x: Math.random(),
        y: Math.random(),
        r: 1.2 + Math.random() * 2.6,
        vy: 0.01 + Math.random() * 0.022,
        vx: (Math.random() - 0.5) * 0.01,
        phase: Math.random() * Math.PI * 2
      });
    }
    return out;
  }

  _bindEvents() {
    this._onPointerDown = (e) => this._handlePointerDown(e);
    this._onPointerMove = (e) => this._handlePointerMove(e);
    this._onPointerUp = (e) => this._handlePointerUp(e);
    this._onPointerCancel = () => this._handlePointerCancel();

    this.canvas.addEventListener('pointerdown', this._onPointerDown);
    window.addEventListener('pointermove', this._onPointerMove);
    window.addEventListener('pointerup', this._onPointerUp);
    window.addEventListener('pointercancel', this._onPointerCancel);
  }

  destroy() {
    if (this._rafId) cancelAnimationFrame(this._rafId);
    this.canvas.removeEventListener('pointerdown', this._onPointerDown);
    window.removeEventListener('pointermove', this._onPointerMove);
    window.removeEventListener('pointerup', this._onPointerUp);
    window.removeEventListener('pointercancel', this._onPointerCancel);
  }

  setTheme(themeId) {
    this.themeId = themeId || 'cyber';
  }

  setShowOnboarding(enabled) {
    this.showOnboarding = Boolean(enabled);
  }

  setPaused(paused) {
    this.paused = Boolean(paused);
    if (this.paused) {
      this.isPointerAiming = false;
      this.pointerMode = null;
      this.keysHeld.clear();
    }
  }

  setActiveBooster(type) {
    if (this.shot || this.roundEnding || this.levelWon || this.gameOver) return false;
    if (this.activeBooster === type) {
      this.activeBooster = null;
    } else {
      this.activeBooster = type;
    }
    this.onHudChange?.();
    return true;
  }

  clearActiveBooster() {
    this.activeBooster = null;
    this.onHudChange?.();
  }

  handleKeyDown(e) {
    if (this.paused || this.roundEnding || this.levelWon || this.gameOver) return;
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'Space', ' ', 'KeyA', 'KeyD', 'KeyW', 'Enter'].includes(e.code || e.key)) {
      e.preventDefault();
    }
    this.keysHeld.add(e.code || e.key);
    if (e.code === 'Space') {
      this.swapBubbles();
    } else if (e.code === 'ArrowUp' || e.code === 'Enter' || e.code === 'KeyW') {
      this.fireShot();
    }
  }

  handleKeyUp(e) {
    this.keysHeld.delete(e.code || e.key);
  }

  start() {
    this.resize();
    if (!this._rafId) {
      this._lastFrame = performance.now();
      const loop = (now) => {
        const dt = Math.min(0.05, Math.max(0.001, (now - this._lastFrame) / 1000));
        this._lastFrame = now;
        this._update(dt, now);
        this._render(now);
        this._rafId = requestAnimationFrame(loop);
      };
      this._rafId = requestAnimationFrame(loop);
    }
  }

  resize() {
    const parent = this.canvas.parentElement;
    const rect = parent ? parent.getBoundingClientRect() : { width: 360, height: 520 };
    const w = Math.max(260, Math.floor(rect.width));
    const h = Math.max(320, Math.floor(rect.height));
    const dpr = Math.min(window.devicePixelRatio || 1, 2.5);

    this.width = w;
    this.height = h;
    this.dpr = dpr;

    this.canvas.width = Math.round(w * dpr);
    this.canvas.height = Math.round(h * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const bucketH = clamp(Math.round(h * 0.078), 30, 44);
    const topPad = 10;
    const maxRByW = (w - 14) / 22;
    const maxRByH = (h - topPad - bucketH - 16) / (DANGER_ROW * SQRT3 + 4.4);
    const R = Math.max(9, Math.min(maxRByW, maxRByH));

    this.R = R;
    this.bucketH = bucketH;
    this.boardW = 22 * R;
    this.boardLeft = (w - this.boardW) / 2;
    this.boardRight = this.boardLeft + this.boardW;
    this.boardTop = topPad;
    this.dangerY = this.boardTop + R + (DANGER_ROW - 0.5) * R * SQRT3;
    this.cannonX = this.boardLeft + this.boardW * 0.5;
    this.cannonY = h - bucketH - R * 1.48;
    this.nextX = this.cannonX - R * 3.15;
    this.nextY = this.cannonY + R * 0.25;
  }

  _initBoard(data) {
    this.numColors = data.numColors;
    this.grid = data.grid.map((row) => row.slice());
    this.shotsLimit = data.shotsLimit;
    this.shotsLeft = data.shotsLimit;
    this.shotsFired = 0;
    this.levelScore = 0;
    this.starThresholds = data.starThresholds.slice();
    this.combo = 0;
    this.activeBooster = null;
    this.aimDeg = 90;
    this.aimValid = true;
    this.isPointerAiming = false;
    this.pointerMode = null;

    this.shot = null;
    this.fallingBubbles = [];
    this.popRings = [];
    this.particles = [];
    this.floatTexts = [];
    this.bucketFlash = [0, 0, 0, 0, 0];
    this.cannonRecoil = 0;
    this.swapAnim = 0;
    this.shakeTimer = 0;

    this.levelWon = false;
    this.gameOver = false;
    this.roundEnding = null;
    this.endTimer = 0;
    this.pendingShotsBonus = 0;

    this.currentBubble = this._pickSmartColor();
    this.nextBubble = this._pickSmartColor(this.currentBubble);
    this.onHudChange?.();
  }

  loadLevel(levelNum) {
    const data = generateLevel(levelNum);
    this.isDailyMode = false;
    this.dailyDate = '';
    this.level = data.level;
    this._initBoard(data);
  }

  loadDailyChallenge(dateKey) {
    const data = generateDailyLevel(dateKey);
    this.isDailyMode = true;
    this.dailyDate = data.date;
    this._initBoard(data);
  }

  restartLevel() {
    if (this.isDailyMode && this.dailyDate) {
      this.loadDailyChallenge(this.dailyDate);
    } else {
      this.loadLevel(this.level);
    }
  }

  getCellCenter(row, col) {
    const x = this.boardLeft + this.R * (1 + (row % 2) + col * 2);
    const y = this.boardTop + this.R + row * this.R * SQRT3;
    return { x, y };
  }

  getBoardColors() {
    const present = new Set();
    for (let r = 0; r < GRID_ROWS; r++) {
      const cols = colsInRow(r);
      for (let c = 0; c < cols; c++) {
        if (this.grid[r][c] >= 0) present.add(this.grid[r][c]);
      }
    }
    return Array.from(present).sort((a, b) => a - b);
  }

  getBubbleCount() {
    let count = 0;
    for (let r = 0; r < GRID_ROWS; r++) {
      const cols = colsInRow(r);
      for (let c = 0; c < cols; c++) {
        if (this.grid[r][c] >= 0) count++;
      }
    }
    return count;
  }

  getStarsCount() {
    const s = this.levelScore + this.pendingShotsBonus;
    if (s >= this.starThresholds[2]) return 3;
    if (s >= this.starThresholds[1]) return 2;
    if (this.levelWon || this.roundEnding === 'win' || s >= this.starThresholds[0]) return 1;
    return 0;
  }

  _pickSmartColor(avoidColor = -1) {
    const colors = this.getBoardColors();
    if (colors.length === 0) return 0;
    if (colors.length === 1) return colors[0];
    // Slight preference for alternating color when 2+ colors exist
    if (avoidColor >= 0 && Math.random() < 0.45) {
      const others = colors.filter((c) => c !== avoidColor);
      if (others.length > 0) return others[Math.floor(Math.random() * others.length)];
    }
    return colors[Math.floor(Math.random() * colors.length)];
  }

  _ensureSmartAmmo() {
    const colors = this.getBoardColors();
    if (colors.length === 0) return;
    if (!colors.includes(this.currentBubble)) {
      this.currentBubble = colors[Math.floor(Math.random() * colors.length)];
    }
    if (!colors.includes(this.nextBubble)) {
      this.nextBubble = colors[Math.floor(Math.random() * colors.length)];
    }
  }

  swapBubbles() {
    if (this.paused || this.shot || this.roundEnding || this.levelWon || this.gameOver) return;
    if (this.activeBooster === 'fireball' || this.activeBooster === 'rainbow') {
      this.activeBooster = null;
    }
    const tmp = this.currentBubble;
    this.currentBubble = this.nextBubble;
    this.nextBubble = tmp;
    this.swapAnim = 1;
    this.audio?.playSwap();
    this.onHudChange?.();
  }

  _getCanvasPoint(e) {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top
    };
  }

  _isInSwapHitbox(x, y) {
    const distCannon = Math.hypot(x - this.cannonX, y - this.cannonY);
    const distNext = Math.hypot(x - this.nextX, y - this.nextY);
    return distCannon <= this.R * 1.75 || distNext <= this.R * 1.45;
  }

  _updateAimFromPoint(x, y) {
    const dy = this.cannonY - y;
    const dx = x - this.cannonX;
    if (y > this.cannonY + this.R * 1.35) {
      this.aimValid = false;
      return;
    }
    this.aimValid = true;
    const rawDeg = (Math.atan2(Math.max(4, dy), dx) * 180) / Math.PI;
    this.aimDeg = clamp(rawDeg, MIN_AIM_DEG, MAX_AIM_DEG);
  }

  _handlePointerDown(e) {
    if (this.paused || this.roundEnding || this.levelWon || this.gameOver) return;
    this.audio?.unlock();

    const pt = this._getCanvasPoint(e);
    this.pointerDownPos = pt;

    if (this._isInSwapHitbox(pt.x, pt.y)) {
      this.pointerMode = 'swapCandidate';
      return;
    }

    if (this.shot) return;

    this.pointerMode = 'aim';
    this.isPointerAiming = true;
    this._updateAimFromPoint(pt.x, pt.y);
  }

  _handlePointerMove(e) {
    if (this.paused || this.roundEnding || this.levelWon || this.gameOver) return;
    const pt = this._getCanvasPoint(e);

    if (this.pointerMode === 'swapCandidate') {
      const moved = Math.hypot(pt.x - this.pointerDownPos.x, pt.y - this.pointerDownPos.y);
      if (moved > 10 && !this.shot) {
        this.pointerMode = 'aim';
        this.isPointerAiming = true;
        this._updateAimFromPoint(pt.x, pt.y);
      }
      return;
    }

    if (this.isPointerAiming) {
      this._updateAimFromPoint(pt.x, pt.y);
    } else if (e.pointerType === 'mouse' && !this.shot && pt.x >= 0 && pt.x <= this.width && pt.y >= 0 && pt.y <= this.height) {
      if (pt.y <= this.cannonY + this.R * 0.5) {
        this._updateAimFromPoint(pt.x, pt.y);
      }
    }
  }

  _handlePointerUp(e) {
    if (this.pointerMode === 'swapCandidate') {
      this.pointerMode = null;
      this.swapBubbles();
      return;
    }

    if (!this.isPointerAiming) return;
    const pt = this._getCanvasPoint(e);
    this._updateAimFromPoint(pt.x, pt.y);
    this.isPointerAiming = false;
    this.pointerMode = null;

    if (this.aimValid && !this.paused && !this.shot && !this.roundEnding && !this.levelWon && !this.gameOver) {
      this.fireShot();
    }
    this.aimValid = true;
  }

  _handlePointerCancel() {
    this.isPointerAiming = false;
    this.pointerMode = null;
    this.aimValid = true;
  }

  fireShot() {
    if (this.paused || this.shot || this.roundEnding || this.levelWon || this.gameOver) return;
    if (this.shotsLeft <= 0) return;

    const rad = (this.aimDeg * Math.PI) / 180;
    const vx = Math.cos(rad);
    const vy = -Math.sin(rad);
    const kind = this.activeBooster || 'normal';
    const isLaser = kind === 'laser';
    const speed = this.R * (isLaser ? 115 : 66);

    const startOffset = this.R * 1.35;
    this.shot = {
      x: this.cannonX + vx * startOffset,
      y: this.cannonY + vy * startOffset,
      vx: vx * speed,
      vy: vy * speed,
      color: this.currentBubble,
      kind,
      trail: []
    };

    this.shotsLeft = Math.max(0, this.shotsLeft - 1);
    this.shotsFired++;
    this.cannonRecoil = 1;

    if (kind !== 'normal') {
      this.activeBooster = null;
      this.onBoosterConsumed?.(kind);
    }

    if (kind === 'normal' || kind === 'laser') {
      this.currentBubble = this.nextBubble;
      this.nextBubble = this._pickSmartColor(this.currentBubble);
    }

    this.audio?.playLaunch(isLaser);
    if (this.shotsFired === 1) {
      this.onFirstShot?.();
    }
    this.onHudChange?.();
  }

  _raycastPreview() {
    const rad = (this.aimDeg * Math.PI) / 180;
    let dx = Math.cos(rad);
    let dy = -Math.sin(rad);
    const maxBounces = this.activeBooster === 'laser' ? 2 : 1;
    const step = this.R * 0.28;
    const hitDistSq = Math.pow(this.R * 1.76, 2);
    const minX = this.boardLeft + this.R;
    const maxX = this.boardRight - this.R;
    const minY = this.boardTop + this.R;

    let x = this.cannonX + dx * this.R * 1.25;
    let y = this.cannonY + dy * this.R * 1.25;
    let bounces = 0;

    const points = [{ x, y }];
    let hitBubbleCell = null;

    for (let i = 0; i < 420; i++) {
      x += dx * step;
      y += dy * step;

      if (x < minX) {
        if (bounces >= maxBounces) {
          points.push({ x: minX, y });
          break;
        }
        x = minX + (minX - x);
        dx = -dx;
        bounces++;
        points.push({ x: minX, y });
      } else if (x > maxX) {
        if (bounces >= maxBounces) {
          points.push({ x: maxX, y });
          break;
        }
        x = maxX - (x - maxX);
        dx = -dx;
        bounces++;
        points.push({ x: maxX, y });
      }

      if (y <= minY) {
        points.push({ x, y: minY });
        break;
      }

      let collided = false;
      for (let r = 0; r < GRID_ROWS; r++) {
        const cols = colsInRow(r);
        for (let c = 0; c < cols; c++) {
          if (this.grid[r][c] < 0) continue;
          const center = this.getCellCenter(r, c);
          const ddx = x - center.x;
          const ddy = y - center.y;
          if (ddx * ddx + ddy * ddy <= hitDistSq) {
            hitBubbleCell = [r, c];
            collided = true;
            break;
          }
        }
        if (collided) break;
      }

      if (collided) {
        points.push({ x, y });
        break;
      }
    }

    const endPt = points[points.length - 1];
    const snapCell = this._findNearestSnapCell(endPt.x, endPt.y, hitBubbleCell);
    return { points, snapCell };
  }

  _findNearestSnapCell(x, y, hitCell = null) {
    const approxR = clamp(Math.round((y - (this.boardTop + this.R)) / (this.R * SQRT3)), 0, GRID_ROWS - 1);
    const candidates = new Set();

    const addCell = (r, c) => {
      if (!isValidCell(r, c) || this.grid[r][c] >= 0) return;
      if (r === 0 || getHexNeighbors(r, c).some(([nr, nc]) => this.grid[nr][nc] >= 0)) {
        candidates.add(`${r},${c}`);
      }
    };

    if (hitCell) {
      for (const [nr, nc] of getHexNeighbors(hitCell[0], hitCell[1])) {
        addCell(nr, nc);
      }
    }

    const rMin = Math.max(0, approxR - 2);
    const rMax = Math.min(GRID_ROWS - 1, approxR + 2);
    for (let r = rMin; r <= rMax; r++) {
      const cols = colsInRow(r);
      for (let c = 0; c < cols; c++) {
        addCell(r, c);
      }
    }

    if (candidates.size === 0) {
      for (let r = 0; r < GRID_ROWS; r++) {
        for (let c = 0; c < colsInRow(r); c++) {
          addCell(r, c);
        }
      }
    }

    let best = null;
    let bestDist = Infinity;
    for (const key of candidates) {
      const [r, c] = key.split(',').map(Number);
      const center = this.getCellCenter(r, c);
      const dist = (center.x - x) ** 2 + (center.y - y) ** 2;
      if (dist < bestDist) {
        bestDist = dist;
        best = [r, c];
      }
    }

    return best || [0, clamp(Math.round((x - this.boardLeft - this.R) / (2 * this.R)), 0, colsInRow(0) - 1)];
  }

  _collectSameColorCluster(startR, startC, color) {
    const visited = new Set([`${startR},${startC}`]);
    const queue = [[startR, startC]];
    const cluster = [];

    let head = 0;
    while (head < queue.length) {
      const [r, c] = queue[head++];
      cluster.push([r, c]);
      for (const [nr, nc] of getHexNeighbors(r, c)) {
        const key = `${nr},${nc}`;
        if (!visited.has(key) && this.grid[nr][nc] === color) {
          visited.add(key);
          queue.push([nr, nc]);
        }
      }
    }
    return cluster;
  }

  _spawnPopEffect(r, c, colorId) {
    const { x, y } = this.getCellCenter(r, c);
    const pal = BUBBLE_COLORS[colorId] || BUBBLE_COLORS[0];
    this.popRings.push({
      x,
      y,
      r: this.R * 0.5,
      maxR: this.R * 2.1,
      color: pal.mid,
      life: 0,
      maxLife: 0.28
    });

    for (let i = 0; i < 8; i++) {
      const ang = (Math.PI * 2 * i) / 8 + Math.random() * 0.4;
      const spd = this.R * (3.5 + Math.random() * 5.5);
      this.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        r: 2 + Math.random() * 2.6,
        color: i % 2 === 0 ? pal.light : pal.mid,
        life: 0,
        maxLife: 0.35 + Math.random() * 0.18
      });
    }
  }

  _spawnFireExplosionEffect(x, y) {
    this.popRings.push({
      x,
      y,
      r: this.R * 0.8,
      maxR: this.R * 5.4,
      color: '#fb923c',
      life: 0,
      maxLife: 0.38
    });
    for (let i = 0; i < 28; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = this.R * (3 + Math.random() * 11);
      this.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        r: 2.4 + Math.random() * 3.8,
        color: i % 3 === 0 ? '#fef08a' : i % 3 === 1 ? '#fb923c' : '#ef4444',
        life: 0,
        maxLife: 0.35 + Math.random() * 0.3
      });
    }
    this.shakeTimer = 0.24;
    this.shakePower = 6;
  }

  _spawnFloatText(x, y, text, color = '#fde047', scale = 1) {
    this.floatTexts.push({
      x,
      y,
      text,
      color,
      scale,
      life: 0,
      maxLife: 0.85
    });
  }

  _dropFloatingClusters() {
    const anchored = findAnchoredCells(this.grid);
    let droppedCount = 0;

    for (let r = 0; r < GRID_ROWS; r++) {
      const cols = colsInRow(r);
      for (let c = 0; c < cols; c++) {
        const colId = this.grid[r][c];
        if (colId >= 0 && !anchored[r][c]) {
          this.grid[r][c] = -1;
          const pos = this.getCellCenter(r, c);
          this.fallingBubbles.push({
            x: pos.x,
            y: pos.y,
            vx: (Math.random() - 0.5) * this.R * 4.5,
            vy: -this.R * (1.2 + Math.random() * 2.5),
            color: colId
          });
          droppedCount++;
        }
      }
    }

    if (droppedCount > 0) {
      this.audio?.playDropPlinks(droppedCount);
    }
    return droppedCount;
  }

  _resolveShotImpact(shot, hitCell) {
    const [snapR, snapC] = this._findNearestSnapCell(shot.x, shot.y, hitCell);

    if (shot.kind === 'fireball') {
      const [centerR, centerC] = hitCell || [snapR, snapC];
      const blastCells = new Set([`${centerR},${centerC}`]);
      const ring1 = getHexNeighbors(centerR, centerC);
      for (const [r1, c1] of ring1) {
        blastCells.add(`${r1},${c1}`);
        for (const [r2, c2] of getHexNeighbors(r1, c1)) {
          blastCells.add(`${r2},${c2}`);
        }
      }

      let destroyed = 0;
      for (const key of blastCells) {
        const [br, bc] = key.split(',').map(Number);
        const colId = this.grid[br][bc];
        if (colId >= 0) {
          this.grid[br][bc] = -1;
          this._spawnPopEffect(br, bc, colId);
          destroyed++;
        }
      }

      const centerPos = this.getCellCenter(centerR, centerC);
      this._spawnFireExplosionEffect(centerPos.x, centerPos.y);
      this.audio?.playFireball();

      const gain = Math.max(50, destroyed * 25);
      this.levelScore += gain;
      this.combo++;
      this._spawnFloatText(centerPos.x, centerPos.y, `+${gain}`, '#fb923c', 1.2);
      this._dropFloatingClusters();
      this._postImpactCheck();
      return;
    }

    if (shot.kind === 'rainbow') {
      const neighbors = getHexNeighbors(snapR, snapC).filter(([nr, nc]) => this.grid[nr][nc] >= 0);
      if (neighbors.length === 0) {
        const fallbackColor = this.getBoardColors()[0] ?? 0;
        this.grid[snapR][snapC] = fallbackColor;
        this.combo = 0;
        this.audio?.playSnap();
        this._postImpactCheck();
        return;
      }

      const seenColors = new Map();
      let bestColor = -1;
      let bestCluster = [];

      for (const [nr, nc] of neighbors) {
        const cId = this.grid[nr][nc];
        if (seenColors.has(cId)) continue;
        const cluster = this._collectSameColorCluster(nr, nc, cId);
        seenColors.set(cId, cluster);
        if (cluster.length > bestCluster.length) {
          bestCluster = cluster;
          bestColor = cId;
        }
      }

      // Also include any separate touching cluster of the winning color
      const fullPop = new Set();
      for (const [nr, nc] of neighbors) {
        if (this.grid[nr][nc] === bestColor) {
          for (const [cr, cc] of this._collectSameColorCluster(nr, nc, bestColor)) {
            fullPop.add(`${cr},${cc}`);
          }
        }
      }

      const snapPos = this.getCellCenter(snapR, snapC);
      this._spawnPopEffect(snapR, snapC, bestColor >= 0 ? bestColor : 0);

      let popped = 1;
      for (const key of fullPop) {
        const [pr, pc] = key.split(',').map(Number);
        const cId = this.grid[pr][pc];
        if (cId >= 0) {
          this.grid[pr][pc] = -1;
          this._spawnPopEffect(pr, pc, cId);
          popped++;
        }
      }

      this.audio?.playRainbow();
      this.combo++;
      const gain = popped * 20 * Math.min(4, this.combo);
      this.levelScore += gain;
      this._spawnFloatText(snapPos.x, snapPos.y, `+${gain}`, '#e879f9', 1.15);
      this._dropFloatingClusters();
      this._postImpactCheck();
      return;
    }

    // Normal or Laser shot
    this.grid[snapR][snapC] = shot.color;
    const cluster = this._collectSameColorCluster(snapR, snapC, shot.color);
    const snapPos = this.getCellCenter(snapR, snapC);

    if (cluster.length >= 3) {
      for (const [pr, pc] of cluster) {
        this.grid[pr][pc] = -1;
        this._spawnPopEffect(pr, pc, shot.color);
      }
      this.combo++;
      const mult = Math.min(5, this.combo);
      const laserBonus = shot.kind === 'laser' ? 50 : 0;
      const gain = cluster.length * 15 * mult + laserBonus;
      this.levelScore += gain;
      this.audio?.playPopChain(cluster.length, this.combo);
      this._spawnFloatText(
        snapPos.x,
        snapPos.y,
        this.combo >= 2 ? `+${gain} ×${this.combo}` : `+${gain}`,
        this.combo >= 2 ? '#fde047' : '#67e8f9',
        this.combo >= 2 ? 1.18 : 1
      );
      this._dropFloatingClusters();
    } else {
      this.combo = 0;
      this.audio?.playSnap();
    }

    this._postImpactCheck();
  }

  _hasDangerCrossed() {
    for (let r = DANGER_ROW; r < GRID_ROWS; r++) {
      const cols = colsInRow(r);
      for (let c = 0; c < cols; c++) {
        if (this.grid[r][c] >= 0) return true;
      }
    }
    return false;
  }

  _hasDangerWarning() {
    for (let r = DANGER_ROW - 2; r < DANGER_ROW; r++) {
      const cols = colsInRow(r);
      for (let c = 0; c < cols; c++) {
        if (this.grid[r][c] >= 0) return true;
      }
    }
    return false;
  }

  _postImpactCheck() {
    const remaining = this.getBubbleCount();
    if (remaining === 0) {
      this.roundEnding = 'win';
      this.pendingShotsBonus = this.shotsLeft * 80;
      this.endTimer = this.fallingBubbles.length > 0 ? 0.9 : 0.35;
      this.onHudChange?.();
      return;
    }

    this._ensureSmartAmmo();

    if (this._hasDangerCrossed()) {
      this.roundEnding = 'lose';
      this.loseReason = 'danger';
      this.endTimer = 0.45;
      this.onHudChange?.();
      return;
    }

    if (this.shotsLeft <= 0) {
      this.roundEnding = 'lose';
      this.loseReason = 'shots';
      this.endTimer = this.fallingBubbles.length > 0 ? 0.85 : 0.35;
      this.onHudChange?.();
      return;
    }

    this.onHudChange?.();
  }

  revive() {
    this.roundEnding = null;
    this.gameOver = false;
    this.shotsLeft += 10;

    // Collect occupied rows from bottom up
    const occupiedRows = [];
    for (let r = GRID_ROWS - 1; r >= 0; r--) {
      for (let c = 0; c < colsInRow(r); c++) {
        if (this.grid[r][c] >= 0) {
          occupiedRows.push(r);
          break;
        }
      }
    }

    if (occupiedRows.length >= 3) {
      const rowsToClear = new Set([occupiedRows[0], occupiedRows[1]]);
      for (let r = DANGER_ROW; r < GRID_ROWS; r++) rowsToClear.add(r);
      for (const r of rowsToClear) {
        for (let c = 0; c < colsInRow(r); c++) {
          if (this.grid[r][c] >= 0) {
            this._spawnPopEffect(r, c, this.grid[r][c]);
            this.grid[r][c] = -1;
          }
        }
      }
    } else if (occupiedRows.length === 2) {
      const r = occupiedRows[0];
      for (let c = 0; c < colsInRow(r); c++) {
        if (this.grid[r][c] >= 0) {
          this._spawnPopEffect(r, c, this.grid[r][c]);
          this.grid[r][c] = -1;
        }
      }
    } else if (occupiedRows.length === 1) {
      const r = occupiedRows[0];
      let toggle = false;
      for (let c = 0; c < colsInRow(r); c++) {
        if (this.grid[r][c] >= 0) {
          if (toggle) {
            this._spawnPopEffect(r, c, this.grid[r][c]);
            this.grid[r][c] = -1;
          }
          toggle = !toggle;
        }
      }
    }

    this._dropFloatingClusters();
    this._ensureSmartAmmo();
    this.audio?.playBooster();
    this.onHudChange?.();
  }

  _update(dt, now) {
    // Ambient motes keep drifting gently
    for (const m of this.ambientMotes) {
      m.y -= m.vy * dt;
      m.x += Math.sin(now * 0.001 + m.phase) * m.vx * dt * 2;
      if (m.y < -0.04) m.y = 1.04;
      if (m.x < -0.04) m.x = 1.04;
      if (m.x > 1.04) m.x = -0.04;
    }

    if (this.paused) return;

    // Keyboard aiming
    const rotSpeed = 95;
    if (this.keysHeld.has('ArrowLeft') || this.keysHeld.has('KeyA')) {
      this.aimDeg = clamp(this.aimDeg + rotSpeed * dt, MIN_AIM_DEG, MAX_AIM_DEG);
    }
    if (this.keysHeld.has('ArrowRight') || this.keysHeld.has('KeyD')) {
      this.aimDeg = clamp(this.aimDeg - rotSpeed * dt, MIN_AIM_DEG, MAX_AIM_DEG);
    }

    // Animations
    if (this.cannonRecoil > 0) this.cannonRecoil = Math.max(0, this.cannonRecoil - dt * 6);
    if (this.swapAnim > 0) this.swapAnim = Math.max(0, this.swapAnim - dt * 5);
    if (this.shakeTimer > 0) this.shakeTimer = Math.max(0, this.shakeTimer - dt);
    for (let i = 0; i < 5; i++) {
      if (this.bucketFlash[i] > 0) this.bucketFlash[i] = Math.max(0, this.bucketFlash[i] - dt * 2.5);
    }

    // Active shot fixed-substep physics
    if (this.shot) {
      const s = this.shot;
      const speed = Math.hypot(s.vx, s.vy);
      const maxStep = Math.max(2, this.R * 0.25);
      const substeps = clamp(Math.ceil((speed * dt) / maxStep), 1, 18);
      const subDt = dt / substeps;
      const minX = this.boardLeft + this.R;
      const maxX = this.boardRight - this.R;
      const minY = this.boardTop + this.R;
      const hitDistSq = Math.pow(this.R * 1.78, 2);

      let impacted = false;
      let hitCell = null;

      for (let step = 0; step < substeps; step++) {
        s.x += s.vx * subDt;
        s.y += s.vy * subDt;

        if (s.x < minX) {
          s.x = minX + (minX - s.x);
          s.vx = -s.vx;
          this.audio?.playBounce();
          this._spawnWallSpark(minX, s.y);
        } else if (s.x > maxX) {
          s.x = maxX - (s.x - maxX);
          s.vx = -s.vx;
          this.audio?.playBounce();
          this._spawnWallSpark(maxX, s.y);
        }

        if (s.y <= minY) {
          s.y = minY;
          impacted = true;
          break;
        }

        for (let r = 0; r < GRID_ROWS; r++) {
          const cols = colsInRow(r);
          for (let c = 0; c < cols; c++) {
            if (this.grid[r][c] < 0) continue;
            const center = this.getCellCenter(r, c);
            const ddx = s.x - center.x;
            const ddy = s.y - center.y;
            if (ddx * ddx + ddy * ddy <= hitDistSq) {
              hitCell = [r, c];
              impacted = true;
              break;
            }
          }
          if (impacted) break;
        }

        if (impacted) break;
      }

      s.trail.push({ x: s.x, y: s.y });
      if (s.trail.length > (s.kind === 'laser' ? 14 : 9)) s.trail.shift();

      if (impacted) {
        this.shot = null;
        this._resolveShotImpact(s, hitCell);
      }
    }

    // Falling detached bubbles -> bottom bonus buckets
    const gravity = this.R * 82;
    const minX = this.boardLeft + this.R;
    const maxX = this.boardRight - this.R;
    const bucketTop = this.height - this.bucketH;
    const bucketW = this.boardW / 5;

    for (let i = this.fallingBubbles.length - 1; i >= 0; i--) {
      const fb = this.fallingBubbles[i];
      fb.vy += gravity * dt;
      fb.x += fb.vx * dt;
      fb.y += fb.vy * dt;

      if (fb.x < minX) {
        fb.x = minX;
        fb.vx = Math.abs(fb.vx) * 0.7;
      } else if (fb.x > maxX) {
        fb.x = maxX;
        fb.vx = -Math.abs(fb.vx) * 0.7;
      }

      if (fb.y >= bucketTop) {
        const idx = clamp(Math.floor((fb.x - this.boardLeft) / bucketW), 0, 4);
        const bonus = BUCKET_BONUSES[idx];
        this.levelScore += bonus;
        this.bucketFlash[idx] = 1;
        this.audio?.playBucketHit(bonus);
        const bx = this.boardLeft + (idx + 0.5) * bucketW;
        this._spawnFloatText(bx, bucketTop - 10, `+${bonus}`, bonus >= 250 ? '#fde047' : '#4ade80', bonus >= 250 ? 1.15 : 0.95);

        const pal = BUBBLE_COLORS[fb.color] || BUBBLE_COLORS[0];
        for (let p = 0; p < 5; p++) {
          const ang = -Math.PI * (0.15 + Math.random() * 0.7);
          const spd = this.R * (3 + Math.random() * 4);
          this.particles.push({
            x: fb.x,
            y: bucketTop,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd,
            r: 2 + Math.random() * 2,
            color: pal.light,
            life: 0,
            maxLife: 0.35
          });
        }

        this.fallingBubbles.splice(i, 1);
        this.onHudChange?.();
      }
    }

    // Pop rings & particles
    for (let i = this.popRings.length - 1; i >= 0; i--) {
      const pr = this.popRings[i];
      pr.life += dt;
      if (pr.life >= pr.maxLife) this.popRings.splice(i, 1);
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.life += dt;
      if (pt.life >= pt.maxLife) {
        this.particles.splice(i, 1);
      } else {
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.vx *= 0.94;
        pt.vy *= 0.94;
      }
    }

    for (let i = this.floatTexts.length - 1; i >= 0; i--) {
      const ft = this.floatTexts[i];
      ft.life += dt;
      ft.y -= 34 * dt;
      if (ft.life >= ft.maxLife) this.floatTexts.splice(i, 1);
    }

    // End of round timer (allows bucket cascade before showing modal)
    if (this.roundEnding && !this.levelWon && !this.gameOver) {
      this.endTimer -= dt;
      if (this.endTimer <= 0 || (this.fallingBubbles.length === 0 && this.endTimer < 0.45)) {
        if (this.roundEnding === 'win') {
          this.levelWon = true;
          this.levelScore += this.pendingShotsBonus;
          const stars = this.getStarsCount();
          this.audio?.playLevelWin();
          this.onHudChange?.();
          this.onLevelWin?.({
            level: this.level,
            score: this.levelScore,
            shotsBonus: this.pendingShotsBonus,
            stars,
            isDailyMode: this.isDailyMode,
            dailyDate: this.dailyDate
          });
        } else {
          this.gameOver = true;
          this.audio?.playGameOver();
          this.onGameOver?.({
            reason: this.loseReason,
            score: this.levelScore,
            bubblesLeft: this.getBubbleCount()
          });
        }
      }
    }
  }

  _spawnWallSpark(x, y) {
    const theme = getTheme(this.themeId);
    for (let i = 0; i < 4; i++) {
      this.particles.push({
        x,
        y,
        vx: (x < this.cannonX ? 1 : -1) * this.R * (2 + Math.random() * 3),
        vy: (Math.random() - 0.5) * this.R * 4,
        r: 2,
        color: theme.wallGlow,
        life: 0,
        maxLife: 0.22
      });
    }
  }

  _render(now) {
    const ctx = this.ctx;
    const theme = getTheme(this.themeId);
    const w = this.width;
    const h = this.height;

    ctx.save();
    if (this.shakeTimer > 0) {
      const mag = this.shakePower * (this.shakeTimer / 0.24);
      ctx.translate((Math.random() - 0.5) * mag * 2, (Math.random() - 0.5) * mag * 2);
    }

    // Background gradient
    const bgGrad = ctx.createLinearGradient(0, 0, 0, h);
    bgGrad.addColorStop(0, theme.bgTop);
    bgGrad.addColorStop(0.55, theme.bgMid);
    bgGrad.addColorStop(1, theme.bgBottom);
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, w, h);

    // Subtle synth grid inside playfield
    ctx.strokeStyle = theme.gridLine;
    ctx.lineWidth = 1;
    const step = this.R * 2;
    for (let gx = this.boardLeft; gx <= this.boardRight + 0.5; gx += step) {
      ctx.beginPath();
      ctx.moveTo(gx, this.boardTop);
      ctx.lineTo(gx, this.height - this.bucketH);
      ctx.stroke();
    }
    for (let gy = this.boardTop; gy <= this.dangerY; gy += this.R * SQRT3) {
      ctx.beginPath();
      ctx.moveTo(this.boardLeft, gy);
      ctx.lineTo(this.boardRight, gy);
      ctx.stroke();
    }

    // Ambient motes
    ctx.fillStyle = theme.ambientColor;
    for (const m of this.ambientMotes) {
      ctx.beginPath();
      ctx.arc(m.x * w, m.y * h, m.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Neon side wall rails
    ctx.strokeStyle = theme.wallGlow;
    ctx.lineWidth = 2;
    ctx.globalAlpha = 0.45;
    ctx.beginPath();
    ctx.moveTo(this.boardLeft, this.boardTop);
    ctx.lineTo(this.boardLeft, this.height - this.bucketH);
    ctx.moveTo(this.boardRight, this.boardTop);
    ctx.lineTo(this.boardRight, this.height - this.bucketH);
    ctx.stroke();
    ctx.globalAlpha = 1;

    // Danger line
    this._renderDangerLine(ctx, theme, now);

    // Bonus buckets
    this._renderBonusBuckets(ctx, theme);

    // Trajectory preview
    if (!this.shot && !this.roundEnding && !this.levelWon && !this.gameOver && this.aimValid) {
      this._renderAimPreview(ctx, now);
    }

    // Grid bubbles
    for (let r = 0; r < GRID_ROWS; r++) {
      const cols = colsInRow(r);
      for (let c = 0; c < cols; c++) {
        const colorId = this.grid[r][c];
        if (colorId < 0) continue;
        const { x, y } = this.getCellCenter(r, c);
        this._drawBubble(ctx, x, y, this.R * 0.96, colorId);
      }
    }

    // Falling bubbles
    for (const fb of this.fallingBubbles) {
      this._drawBubble(ctx, fb.x, fb.y, this.R * 0.94, fb.color);
    }

    // Active projectile + trail
    if (this.shot) {
      this._renderActiveShot(ctx, now);
    }

    // Cannon + Next Bubble dock
    this._renderCannon(ctx, theme, now);

    // Pop rings & particles
    for (const pr of this.popRings) {
      const t = pr.life / pr.maxLife;
      ctx.save();
      ctx.globalAlpha = (1 - t) * 0.85;
      ctx.strokeStyle = pr.color;
      ctx.lineWidth = 3 * (1 - t) + 1;
      ctx.beginPath();
      ctx.arc(pr.x, pr.y, pr.r + (pr.maxR - pr.r) * easeOutCubic(t), 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    for (const pt of this.particles) {
      const t = pt.life / pt.maxLife;
      ctx.save();
      ctx.globalAlpha = 1 - t;
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.r * (1 - t * 0.5), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Floating score texts
    for (const ft of this.floatTexts) {
      const t = ft.life / ft.maxLife;
      ctx.save();
      ctx.globalAlpha = t < 0.7 ? 1 : 1 - (t - 0.7) / 0.3;
      ctx.font = `900 ${Math.round(14 * ft.scale)}px 'Segoe UI', system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
      ctx.fillText(ft.text, ft.x + 1, ft.y + 1.5);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
      ctx.restore();
    }

    ctx.restore();
  }

  _renderDangerLine(ctx, theme, now) {
    const warn = this._hasDangerWarning();
    const pulse = warn ? 0.5 + 0.5 * Math.sin(now * 0.01) : 0.35;
    ctx.save();
    ctx.strokeStyle = theme.dangerColor;
    ctx.globalAlpha = warn ? 0.55 + pulse * 0.4 : 0.38;
    ctx.lineWidth = warn ? 2.5 : 1.5;
    ctx.setLineDash([7, 6]);
    ctx.beginPath();
    ctx.moveTo(this.boardLeft + 2, this.dangerY);
    ctx.lineTo(this.boardRight - 2, this.dangerY);
    ctx.stroke();
    ctx.setLineDash([]);

    // Small wall markers
    ctx.fillStyle = theme.dangerColor;
    ctx.beginPath();
    ctx.moveTo(this.boardLeft, this.dangerY - 4);
    ctx.lineTo(this.boardLeft + 6, this.dangerY);
    ctx.lineTo(this.boardLeft, this.dangerY + 4);
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(this.boardRight, this.dangerY - 4);
    ctx.lineTo(this.boardRight - 6, this.dangerY);
    ctx.lineTo(this.boardRight, this.dangerY + 4);
    ctx.fill();
    ctx.restore();
  }

  _renderBonusBuckets(ctx, theme) {
    const bucketTop = this.height - this.bucketH;
    const bucketW = this.boardW / 5;

    ctx.save();
    for (let i = 0; i < 5; i++) {
      const bx = this.boardLeft + i * bucketW;
      const bonus = BUCKET_BONUSES[i];
      const flash = this.bucketFlash[i];
      const isCenter = bonus >= 250;

      ctx.fillStyle = isCenter
        ? `rgba(250, 204, 21, ${0.15 + flash * 0.35})`
        : `rgba(56, 189, 248, ${0.08 + flash * 0.3})`;
      ctx.fillRect(bx + 1, bucketTop, bucketW - 2, this.bucketH);

      ctx.strokeStyle = isCenter ? 'rgba(253, 224, 71, 0.7)' : theme.bucketStroke;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(bx + 1, bucketTop);
      ctx.lineTo(bx + 1, this.height);
      ctx.lineTo(bx + bucketW - 1, this.height);
      ctx.lineTo(bx + bucketW - 1, bucketTop);
      ctx.stroke();

      ctx.font = `900 ${clamp(Math.round(this.R * 0.68), 10, 13)}px 'Segoe UI', system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = isCenter ? '#fde047' : '#e0f2fe';
      ctx.fillText(`+${bonus}`, bx + bucketW / 2, bucketTop + this.bucketH * 0.54);
    }
    ctx.restore();
  }

  _renderAimPreview(ctx, now) {
    const { points, snapCell } = this._raycastPreview();
    if (points.length < 2) return;

    const kind = this.activeBooster || 'normal';
    let dotColor = (BUBBLE_COLORS[this.currentBubble] || BUBBLE_COLORS[0]).mid;
    if (kind === 'fireball') dotColor = '#fb923c';
    else if (kind === 'rainbow') dotColor = '#e879f9';
    else if (kind === 'laser') dotColor = '#38bdf8';

    ctx.save();

    if (kind === 'laser') {
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(points[0].x, points[0].y);
      for (let i = 1; i < points.length; i++) ctx.lineTo(points[i].x, points[i].y);
      ctx.stroke();
    }

    // Evenly spaced dots along polyline segments
    const spacing = Math.max(10, this.R * 0.78);
    let carry = ((now * 0.04) % spacing);
    let totalDrawn = 0;

    for (let i = 0; i < points.length - 1; i++) {
      const a = points[i];
      const b = points[i + 1];
      const segLen = Math.hypot(b.x - a.x, b.y - a.y);
      if (segLen < 0.5) continue;
      const ux = (b.x - a.x) / segLen;
      const uy = (b.y - a.y) / segLen;

      let d = carry;
      while (d <= segLen) {
        const px = a.x + ux * d;
        const py = a.y + uy * d;
        const fade = Math.max(0.28, 0.9 - totalDrawn * 0.014);
        ctx.globalAlpha = fade;
        ctx.fillStyle = dotColor;
        ctx.beginPath();
        ctx.arc(px, py, kind === 'laser' ? 3 : 2.6, 0, Math.PI * 2);
        ctx.fill();
        d += spacing;
        totalDrawn++;
      }
      carry = d - segLen;
    }

    // Predicted landing ring
    if (snapCell) {
      const target = this.getCellCenter(snapCell[0], snapCell[1]);
      ctx.globalAlpha = 0.65;
      ctx.strokeStyle = dotColor;
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.arc(target.x, target.y, this.R * 0.88, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    ctx.restore();
  }

  _renderActiveShot(ctx, now) {
    const s = this.shot;
    const pal = BUBBLE_COLORS[s.color] || BUBBLE_COLORS[0];
    ctx.save();

    // Trail
    for (let i = 0; i < s.trail.length; i++) {
      const pt = s.trail[i];
      const t = (i + 1) / s.trail.length;
      ctx.globalAlpha = t * 0.42;
      ctx.fillStyle =
        s.kind === 'fireball' ? '#fb923c' : s.kind === 'rainbow' ? '#e879f9' : s.kind === 'laser' ? '#38bdf8' : pal.mid;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, this.R * 0.52 * t, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    this._drawSpecialOrNormalBubble(ctx, s.x, s.y, this.R * 0.96, s.color, s.kind, now);
    ctx.restore();
  }

  _renderCannon(ctx, theme, now) {
    const R = this.R;
    const rad = (this.aimDeg * Math.PI) / 180;
    const recoilDist = this.cannonRecoil * R * 0.25;

    ctx.save();

    // Next bubble dock + swap arrow indicator
    ctx.fillStyle = theme.cannonBase;
    ctx.strokeStyle = theme.cannonRim;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(this.nextX, this.nextY, R * 0.98, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    const nextScale = 0.74 + this.swapAnim * 0.12;
    this._drawBubble(ctx, this.nextX, this.nextY, R * nextScale, this.nextBubble);

    // Tiny swap arrow between next dock and cannon
    const midX = (this.nextX + this.cannonX) * 0.5;
    const midY = (this.nextY + this.cannonY) * 0.5;
    ctx.fillStyle = theme.cannonRim;
    ctx.font = `800 ${Math.max(10, Math.round(R * 0.75))}px 'Segoe UI', system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.globalAlpha = 0.72;
    ctx.fillText('⇄', midX, midY);
    ctx.globalAlpha = 1;

    // Turret barrel
    ctx.save();
    ctx.translate(this.cannonX, this.cannonY);
    ctx.rotate(Math.PI / 2 - rad);
    ctx.translate(0, recoilDist);

    const barrelW = R * 1.15;
    const barrelH = R * 1.95;
    ctx.fillStyle = theme.cannonBase;
    ctx.strokeStyle = theme.cannonRim;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-barrelW / 2, -barrelH, barrelW, barrelH, 7);
    ctx.fill();
    ctx.stroke();

    // Barrel neon tip strip
    ctx.fillStyle = theme.cannonCore;
    ctx.fillRect(-barrelW * 0.34, -barrelH + 4, barrelW * 0.68, 4);
    ctx.restore();

    // Cannon ring pedestal
    ctx.fillStyle = theme.cannonBase;
    ctx.strokeStyle = theme.cannonRim;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(this.cannonX, this.cannonY, R * 1.24, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Loaded bubble inside cannon
    if (!this.roundEnding && !this.levelWon && !this.gameOver) {
      const kind = this.activeBooster || 'normal';
      const bob = this.swapAnim > 0 ? 1 + this.swapAnim * 0.14 : 1;
      this._drawSpecialOrNormalBubble(ctx, this.cannonX, this.cannonY, R * 0.96 * bob, this.currentBubble, kind, now);
    }

    ctx.restore();
  }

  _drawSpecialOrNormalBubble(ctx, x, y, r, colorId, kind, now) {
    if (kind === 'fireball') {
      ctx.save();
      const pulse = 1 + 0.08 * Math.sin(now * 0.015);
      ctx.shadowColor = '#f97316';
      ctx.shadowBlur = r * 0.9;
      const g = ctx.createRadialGradient(x - r * 0.25, y - r * 0.25, r * 0.1, x, y, r * pulse);
      g.addColorStop(0, '#fffbeb');
      g.addColorStop(0.38, '#fbbf24');
      g.addColorStop(0.75, '#f97316');
      g.addColorStop(1, '#991b1b');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, r * pulse, 0, Math.PI * 2);
      ctx.fill();

      ctx.shadowBlur = 0;
      ctx.strokeStyle = 'rgba(254, 240, 138, 0.85)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x, y, r * 0.62, now * 0.005, now * 0.005 + Math.PI * 1.4);
      ctx.stroke();
      ctx.restore();
      return;
    }

    if (kind === 'rainbow') {
      ctx.save();
      ctx.shadowColor = '#e879f9';
      ctx.shadowBlur = r * 0.85;
      const g = ctx.createRadialGradient(x - r * 0.28, y - r * 0.28, r * 0.12, x, y, r);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(0.32, '#38bdf8');
      g.addColorStop(0.58, '#e879f9');
      g.addColorStop(0.82, '#fde047');
      g.addColorStop(1, '#10b981');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();

      ctx.shadowBlur = 0;
      this._drawVectorSymbol(ctx, x, y, r * 0.48, 'star', 0.55);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(x, y, r * 0.78, now * 0.004, now * 0.004 + Math.PI * 1.3);
      ctx.stroke();
      ctx.restore();
      return;
    }

    this._drawBubble(ctx, x, y, r, colorId);

    if (kind === 'laser') {
      ctx.save();
      ctx.strokeStyle = '#67e8f9';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(x, y, r * 1.12, now * 0.008, now * 0.008 + Math.PI * 1.5);
      ctx.stroke();
      ctx.restore();
    }
  }

  _drawBubble(ctx, x, y, r, colorId) {
    const pal = BUBBLE_COLORS[colorId] || BUBBLE_COLORS[0];

    ctx.save();
    // Subtle outer neon bloom
    ctx.shadowColor = pal.glow;
    ctx.shadowBlur = r * 0.45;

    // Glossy radial sphere gradient
    const g = ctx.createRadialGradient(x - r * 0.32, y - r * 0.34, r * 0.08, x, y, r);
    g.addColorStop(0, pal.light);
    g.addColorStop(0.36, pal.mid);
    g.addColorStop(1, pal.dark);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;

    // Crisp rim highlight
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.34)';
    ctx.lineWidth = 1.1;
    ctx.stroke();

    // Subtle distinct inner vector symbol for quick readability
    this._drawVectorSymbol(ctx, x, y + r * 0.06, r * 0.42, pal.symbol, 0.34);

    // Glossy top-left specular crescent & catchlight
    ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
    ctx.beginPath();
    ctx.ellipse(x - r * 0.3, y - r * 0.34, r * 0.28, r * 0.14, -Math.PI / 4, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
    ctx.beginPath();
    ctx.arc(x - r * 0.42, y - r * 0.42, r * 0.09, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  _drawVectorSymbol(ctx, x, y, s, symbol, alpha = 0.34) {
    ctx.save();
    ctx.strokeStyle = `rgba(255, 255, 255, ${alpha})`;
    ctx.fillStyle = `rgba(255, 255, 255, ${alpha * 0.42})`;
    ctx.lineWidth = Math.max(1.3, s * 0.24);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.beginPath();

    if (symbol === 'diamond') {
      ctx.moveTo(x, y - s);
      ctx.lineTo(x + s * 0.85, y);
      ctx.lineTo(x, y + s);
      ctx.lineTo(x - s * 0.85, y);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (symbol === 'triangle') {
      ctx.moveTo(x, y - s * 0.95);
      ctx.lineTo(x + s * 0.9, y + s * 0.72);
      ctx.lineTo(x - s * 0.9, y + s * 0.72);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (symbol === 'ring') {
      ctx.arc(x, y, s * 0.76, 0, Math.PI * 2);
      ctx.stroke();
    } else if (symbol === 'star') {
      for (let i = 0; i < 8; i++) {
        const rad = (Math.PI * i) / 4;
        const rr = i % 2 === 0 ? s : s * 0.42;
        const px = x + Math.cos(rad) * rr;
        const py = y + Math.sin(rad) * rr;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (symbol === 'hex') {
      for (let i = 0; i < 6; i++) {
        const rad = (Math.PI * i) / 3 - Math.PI / 6;
        const px = x + Math.cos(rad) * s * 0.88;
        const py = y + Math.sin(rad) * s * 0.88;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else {
      // cross
      ctx.moveTo(x - s * 0.75, y);
      ctx.lineTo(x + s * 0.75, y);
      ctx.moveTo(x, y - s * 0.75);
      ctx.lineTo(x, y + s * 0.75);
      ctx.stroke();
    }

    ctx.restore();
  }
}
