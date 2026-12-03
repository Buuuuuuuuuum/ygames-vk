import {
  TUBE_CAPACITY,
  canPour,
  generateDailyChallenge,
  generateLevel,
  isBoardSolved,
  isCompletedTube,
  pourTube,
  safeShuffleTubes
} from './levels.js';
import { LIQUID_COLORS, getTheme } from './themes.js';

function easeOutCubic(x) {
  return 1 - Math.pow(1 - x, 3);
}

function easeInOutCubic(x) {
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

export class WaterSortGame {
  constructor(canvas, { audio, onHudChange, onLevelWin, onFirstValidPour } = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.audio = audio;
    this.onHudChange = onHudChange;
    this.onLevelWin = onLevelWin;
    this.onFirstValidPour = onFirstValidPour;

    this.level = 1;
    this.isDailyMode = false;
    this.dailyDate = '';
    this.numColors = 3;
    this.tubes = [];
    this.undoStack = [];
    this.moves = 0;
    this.extraFlasksUsed = 0;
    this.undoFreeLeft = 2;
    this.selectedIdx = null;
    this.completedFlags = [];
    this.capTimes = [];
    this.liftProgress = [];
    this.shakeIdx = -1;
    this.shakeUntil = 0;

    this.themeId = 'zen';
    this.shapeId = 'classic';
    this.showOnboarding = false;
    this.paused = false;
    this.levelWon = false;

    this.pourAnim = null;
    this.particles = [];
    this.ambientMotes = this._createAmbientMotes(26);

    this.width = 360;
    this.height = 480;
    this.dpr = 1;
    this.layout = [];
    this.tubeW = 48;
    this.tubeH = 152;

    this._rafId = 0;
    this._lastFrame = performance.now();

    this._onPointerDown = this._handlePointerDown.bind(this);
    this.canvas.addEventListener('pointerdown', this._onPointerDown);
  }

  _createAmbientMotes(count) {
    const motes = [];
    for (let i = 0; i < count; i++) {
      motes.push({
        x: Math.random(),
        y: Math.random(),
        r: 1.5 + Math.random() * 3.5,
        vy: 0.012 + Math.random() * 0.025,
        vx: (Math.random() - 0.5) * 0.012,
        phase: Math.random() * Math.PI * 2
      });
    }
    return motes;
  }

  setTheme(themeId) {
    this.themeId = themeId;
  }

  setShape(shapeId) {
    this.shapeId = shapeId || 'classic';
  }

  setShowOnboarding(enabled) {
    this.showOnboarding = Boolean(enabled);
  }

  setPaused(paused) {
    this.paused = Boolean(paused);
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

  _initBoard(tubes, numColors) {
    this.numColors = numColors;
    this.tubes = tubes.map((t) => t.slice());
    this.undoStack = [];
    this.moves = 0;
    this.extraFlasksUsed = 0;
    this.undoFreeLeft = 2;
    this.selectedIdx = null;
    this.levelWon = false;
    this.pourAnim = null;
    this.particles = [];
    this.completedFlags = this.tubes.map((t) => isCompletedTube(t));
    this.capTimes = this.tubes.map(() => 0);
    this.liftProgress = this.tubes.map(() => 0);
    this._computeLayout();
    this.onHudChange?.();
  }

  loadLevel(levelNum) {
    const data = generateLevel(levelNum);
    this.isDailyMode = false;
    this.dailyDate = '';
    this.level = data.level;
    this._initBoard(data.tubes, data.numColors);
  }

  loadDailyChallenge(dateStr) {
    const data = generateDailyChallenge(dateStr);
    this.isDailyMode = true;
    this.dailyDate = data.date;
    this._initBoard(data.tubes, data.numColors);
  }

  restartLevel() {
    if (this.isDailyMode && this.dailyDate) {
      this.loadDailyChallenge(this.dailyDate);
    } else {
      this.loadLevel(this.level);
    }
  }

  canUndo() {
    return this.undoStack.length > 0 && !this.levelWon;
  }

  performUndo() {
    if (!this.canUndo()) return false;
    this._finishPourAnim(true);
    const snap = this.undoStack.pop();
    this.tubes = snap.tubes.map((t) => t.slice());
    this.moves = snap.moves;
    this.completedFlags = snap.completedFlags.slice();
    this.capTimes = snap.capTimes.slice();
    this.selectedIdx = null;
    this.liftProgress = this.tubes.map(() => 0);
    this._computeLayout();
    this.audio?.playBooster();
    this.onHudChange?.();
    return true;
  }

  canAddExtraFlask() {
    return this.extraFlasksUsed < 2 && !this.levelWon;
  }

  addExtraFlask() {
    if (!this.canAddExtraFlask()) return false;
    this._finishPourAnim(true);
    this.tubes.push([]);
    this.completedFlags.push(false);
    this.capTimes.push(0);
    this.liftProgress.push(0);
    this.extraFlasksUsed++;
    this.selectedIdx = null;
    this._computeLayout();

    const slot = this.layout[this.tubes.length - 1];
    if (slot) {
      this._spawnSparkles(slot.cx, slot.cy, '#34d399', 18);
    }
    this.audio?.playBooster();
    this.onHudChange?.();
    return true;
  }

  canShuffle() {
    if (this.levelWon) return false;
    const activeColors = new Set();
    for (const t of this.tubes) {
      if (!isCompletedTube(t)) {
        for (const c of t) activeColors.add(c);
      }
    }
    return activeColors.size >= 2;
  }

  performShuffle() {
    if (!this.canShuffle()) return false;
    this._finishPourAnim(true);
    const next = safeShuffleTubes(this.tubes, Date.now() + this.level * 131 + this.moves * 17);
    if (!next) return false;

    this.undoStack.push({
      tubes: this.tubes.map((t) => t.slice()),
      moves: this.moves,
      completedFlags: this.completedFlags.slice(),
      capTimes: this.capTimes.slice()
    });

    this.tubes = next;
    this.selectedIdx = null;
    this.liftProgress = this.tubes.map(() => 0);
    for (let i = 0; i < this.tubes.length; i++) {
      if (!isCompletedTube(this.tubes[i])) {
        this._spawnSparkles(
          this.layout[i]?.cx || this.width / 2,
          this.layout[i]?.cy || this.height / 2,
          '#fde047',
          8
        );
      }
    }
    this.audio?.playBooster();
    this.onHudChange?.();
    return true;
  }

  getSolvedCount() {
    let count = 0;
    for (const t of this.tubes) {
      if (isCompletedTube(t)) count++;
    }
    return count;
  }

  resize() {
    const parent = this.canvas.parentElement;
    if (!parent) return;
    const w = Math.max(240, parent.clientWidth);
    const h = Math.max(240, parent.clientHeight);
    this.dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    this.width = w;
    this.height = h;
    this.canvas.width = Math.round(w * this.dpr);
    this.canvas.height = Math.round(h * this.dpr);
    this._computeLayout();
  }

  _computeLayout() {
    const n = this.tubes.length;
    if (!n) {
      this.layout = [];
      return;
    }

    const useTwoRows = n > 5;
    const row1Count = useTwoRows ? Math.ceil(n / 2) : n;
    const row2Count = useTwoRows ? n - row1Count : 0;
    const maxCols = Math.max(row1Count, row2Count);

    const availW = this.width - 20;
    const availH = this.height - 20;

    const maxWFromWidth = availW / (maxCols + Math.max(0, maxCols - 1) * 0.36);
    const maxWFromHeight = useTwoRows
      ? (availH / 2.8) / 3.15
      : (availH / 1.54) / 3.15;

    const tubeW = clamp(Math.floor(Math.min(maxWFromWidth, maxWFromHeight)), 30, 62);
    const tubeH = Math.round(tubeW * 3.15);
    const gapX = clamp(Math.round(tubeW * 0.36), 9, 26);

    this.tubeW = tubeW;
    this.tubeH = tubeH;

    const layout = [];

    if (!useTwoRows) {
      const totalW = row1Count * tubeW + (row1Count - 1) * gapX;
      const startX = (this.width - totalW) / 2 + tubeW / 2;
      const cy = this.height * 0.55;
      for (let i = 0; i < row1Count; i++) {
        layout.push({
          cx: startX + i * (tubeW + gapX),
          cy
        });
      }
    } else {
      const rowGap = clamp(Math.round(tubeH * 0.34), 26, 48);
      const totalSpanH = tubeH * 2 + rowGap;
      const topOffset = Math.max(tubeH * 0.3, (this.height - totalSpanH) * 0.55);
      const cy1 = topOffset + tubeH / 2;
      const cy2 = cy1 + tubeH + rowGap;

      const totalW1 = row1Count * tubeW + (row1Count - 1) * gapX;
      const startX1 = (this.width - totalW1) / 2 + tubeW / 2;
      for (let i = 0; i < row1Count; i++) {
        layout.push({
          cx: startX1 + i * (tubeW + gapX),
          cy: cy1
        });
      }

      const totalW2 = row2Count * tubeW + (row2Count - 1) * gapX;
      const startX2 = (this.width - totalW2) / 2 + tubeW / 2;
      for (let i = 0; i < row2Count; i++) {
        layout.push({
          cx: startX2 + i * (tubeW + gapX),
          cy: cy2
        });
      }
    }

    this.layout = layout;
  }

  _handlePointerDown(e) {
    this.audio?.unlock();
    if (this.paused || this.levelWon) return;

    const rect = this.canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    const hitPadX = Math.max(8, this.tubeW * 0.22);
    const hitPadY = 16;
    let hitIdx = -1;

    for (let i = 0; i < this.layout.length; i++) {
      const slot = this.layout[i];
      const liftY = (this.liftProgress[i] || 0) * 16;
      const left = slot.cx - this.tubeW / 2 - hitPadX;
      const right = slot.cx + this.tubeW / 2 + hitPadX;
      const top = slot.cy - this.tubeH / 2 - liftY - hitPadY;
      const bottom = slot.cy + this.tubeH / 2 - liftY + hitPadY;

      if (x >= left && x <= right && y >= top && y <= bottom) {
        hitIdx = i;
        break;
      }
    }

    if (hitIdx === -1) {
      if (this.selectedIdx !== null) {
        this.selectedIdx = null;
        this.audio?.playDeselect();
      }
      return;
    }

    if (this.pourAnim) {
      this._finishPourAnim(false);
    }
    if (this.levelWon) return;

    if (this.selectedIdx === null) {
      const tube = this.tubes[hitIdx];
      if (!tube.length) return;
      if (isCompletedTube(tube)) {
        this._triggerShake(hitIdx);
        this.audio?.playInvalid();
        return;
      }
      this.selectedIdx = hitIdx;
      this.audio?.playSelect();
      return;
    }

    if (this.selectedIdx === hitIdx) {
      this.selectedIdx = null;
      this.audio?.playDeselect();
      return;
    }

    const srcIdx = this.selectedIdx;
    const dstIdx = hitIdx;
    const src = this.tubes[srcIdx];
    const dst = this.tubes[dstIdx];

    if (canPour(src, dst)) {
      this._executePour(srcIdx, dstIdx);
    } else if (dst.length > 0 && !isCompletedTube(dst)) {
      this.selectedIdx = dstIdx;
      this.audio?.playSelect();
    } else {
      this._triggerShake(dstIdx);
      this.audio?.playInvalid();
      this.selectedIdx = null;
    }
  }

  _executePour(srcIdx, dstIdx) {
    if (this.showOnboarding) {
      this.showOnboarding = false;
      this.onFirstValidPour?.();
    }

    this.undoStack.push({
      tubes: this.tubes.map((t) => t.slice()),
      moves: this.moves,
      completedFlags: this.completedFlags.slice(),
      capTimes: this.capTimes.slice()
    });

    const src = this.tubes[srcIdx];
    const dst = this.tubes[dstIdx];
    const srcBeforeLen = src.length;
    const dstBeforeLen = dst.length;
    const color = src[src.length - 1];

    const count = pourTube(src, dst);
    this.moves++;
    this.selectedIdx = null;

    this.pourAnim = {
      srcIdx,
      dstIdx,
      color,
      count,
      srcBeforeLen,
      dstBeforeLen,
      startTime: performance.now(),
      duration: 380,
      didCheckCap: false
    };

    this.audio?.playPour(count, dst.length);
    this.onHudChange?.();
  }

  _finishPourAnim(skipEffects = false) {
    if (!this.pourAnim) return;
    const anim = this.pourAnim;
    this.pourAnim = null;

    if (!skipEffects) {
      this._checkCompletionAfterPour(anim.dstIdx);
    }
  }

  _checkCompletionAfterPour(dstIdx) {
    const dst = this.tubes[dstIdx];
    if (dst && isCompletedTube(dst) && !this.completedFlags[dstIdx]) {
      this.completedFlags[dstIdx] = true;
      this.capTimes[dstIdx] = performance.now();
      const slot = this.layout[dstIdx];
      if (slot) {
        const c = LIQUID_COLORS[dst[0] % LIQUID_COLORS.length];
        this._spawnSparkles(slot.cx, slot.cy - this.tubeH * 0.48, c.top, 20);
        this._spawnSparkles(slot.cx, slot.cy - this.tubeH * 0.48, '#fde047', 12);
      }
      this.audio?.playTubeComplete();
      this.onHudChange?.();
    }

    if (!this.levelWon && isBoardSolved(this.tubes)) {
      this.levelWon = true;
      this.selectedIdx = null;
      this.audio?.playLevelWin();
      for (let i = 0; i < this.layout.length; i++) {
        const s = this.layout[i];
        if (this.tubes[i].length === TUBE_CAPACITY) {
          const c = LIQUID_COLORS[this.tubes[i][0] % LIQUID_COLORS.length];
          this._spawnSparkles(s.cx, s.cy - this.tubeH * 0.4, c.top, 14);
        }
      }
      setTimeout(() => {
        if (this.levelWon) {
          this.onLevelWin?.({
            level: this.level,
            moves: this.moves,
            numColors: this.numColors,
            isDailyMode: this.isDailyMode,
            dailyDate: this.dailyDate
          });
        }
      }, 420);
    }
  }

  _triggerShake(idx) {
    this.shakeIdx = idx;
    this.shakeUntil = performance.now() + 260;
  }

  _spawnSparkles(x, y, color, count = 14) {
    for (let i = 0; i < count; i++) {
      const angle = -Math.PI + Math.random() * Math.PI * 2;
      const speed = 45 + Math.random() * 145;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 40,
        size: 2.5 + Math.random() * 4,
        color,
        life: 0,
        maxLife: 0.45 + Math.random() * 0.45
      });
    }
  }

  _update(dt, now) {
    for (let i = 0; i < this.tubes.length; i++) {
      const target = this.selectedIdx === i ? 1 : 0;
      const cur = this.liftProgress[i] || 0;
      this.liftProgress[i] = cur + (target - cur) * Math.min(1, dt * 16);
    }

    if (this.pourAnim) {
      const elapsed = now - this.pourAnim.startTime;
      const t = elapsed / this.pourAnim.duration;

      if (t >= 0.76 && !this.pourAnim.didCheckCap) {
        this.pourAnim.didCheckCap = true;
        const dst = this.tubes[this.pourAnim.dstIdx];
        if (dst && isCompletedTube(dst) && !this.completedFlags[this.pourAnim.dstIdx]) {
          this._checkCompletionAfterPour(this.pourAnim.dstIdx);
        }
      }

      if (t >= 1) {
        this._finishPourAnim(false);
      }
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 260 * dt;
    }

    for (const m of this.ambientMotes) {
      m.y -= m.vy * dt;
      m.x += (m.vx + Math.sin(now * 0.001 + m.phase) * 0.004) * dt;
      if (m.y < -0.05) m.y = 1.05;
      if (m.x < -0.05) m.x = 1.05;
      if (m.x > 1.05) m.x = -0.05;
    }
  }

  _findOnboardingMove() {
    // Prefer matching colored target, fallback to empty tube
    for (let i = 0; i < this.tubes.length; i++) {
      if (!this.tubes[i].length) continue;
      for (let j = 0; j < this.tubes.length; j++) {
        if (i !== j && this.tubes[j].length > 0 && canPour(this.tubes[i], this.tubes[j])) {
          return [i, j];
        }
      }
    }
    for (let i = 0; i < this.tubes.length; i++) {
      if (!this.tubes[i].length) continue;
      for (let j = 0; j < this.tubes.length; j++) {
        if (i !== j && this.tubes[j].length === 0 && canPour(this.tubes[i], this.tubes[j])) {
          return [i, j];
        }
      }
    }
    return null;
  }

  _render(now) {
    const ctx = this.ctx;
    const theme = getTheme(this.themeId);

    ctx.save();
    ctx.scale(this.dpr, this.dpr);

    const bgGrad = ctx.createLinearGradient(0, 0, 0, this.height);
    bgGrad.addColorStop(0, theme.bgTop);
    bgGrad.addColorStop(0.55, theme.bgMid);
    bgGrad.addColorStop(1, theme.bgBottom);
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, this.width, this.height);

    const rad = ctx.createRadialGradient(
      this.width * 0.5,
      this.height * 0.42,
      20,
      this.width * 0.5,
      this.height * 0.45,
      Math.max(this.width, this.height) * 0.72
    );
    rad.addColorStop(0, theme.ambientColor);
    rad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = rad;
    ctx.fillRect(0, 0, this.width, this.height);

    ctx.fillStyle = theme.ambientColor;
    for (const m of this.ambientMotes) {
      ctx.beginPath();
      ctx.arc(m.x * this.width, m.y * this.height, m.r, 0, Math.PI * 2);
      ctx.fill();
    }

    let animState = null;
    if (this.pourAnim) {
      const t = clamp((now - this.pourAnim.startTime) / this.pourAnim.duration, 0, 1);
      animState = this._computePourVisual(this.pourAnim, t);
    }

    if (animState && animState.streamAlpha > 0) {
      this._drawPourStream(ctx, animState);
    }

    for (let i = 0; i < this.tubes.length; i++) {
      if (animState && i === animState.srcIdx) continue;
      this._drawTubeAtSlot(ctx, i, theme, animState, now);
    }

    if (animState) {
      this._drawTubeAtSlot(ctx, animState.srcIdx, theme, animState, now);
    }

    if (
      this.showOnboarding &&
      !this.isDailyMode &&
      this.level === 1 &&
      this.moves === 0 &&
      !this.pourAnim
    ) {
      this._drawOnboardingGuide(ctx, now);
    }

    for (const p of this.particles) {
      const alpha = 1 - p.life / p.maxLife;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * (0.4 + 0.6 * alpha), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.restore();
  }

  _drawOnboardingGuide(ctx, now) {
    const pair = this._findOnboardingMove();
    if (!pair) return;
    const [srcIdx, dstIdx] = pair;
    const srcSlot = this.layout[srcIdx];
    const dstSlot = this.layout[dstIdx];
    if (!srcSlot || !dstSlot) return;

    const pulse = 0.5 + 0.5 * Math.sin(now * 0.006);
    const srcLift = (this.liftProgress[srcIdx] || 0) * 16;
    const dstLift = (this.liftProgress[dstIdx] || 0) * 16;

    const startX = srcSlot.cx;
    const startY = srcSlot.cy - this.tubeH / 2 - srcLift - 16;
    const endX = dstSlot.cx;
    const endY = dstSlot.cy - this.tubeH / 2 - dstLift - 18;
    const ctrlX = (startX + endX) * 0.5;
    const ctrlY = Math.min(startY, endY) - Math.max(42, this.tubeH * 0.34);

    // Highlight rings under source & destination
    ctx.save();
    const ringR = this.tubeW * 0.52 + pulse * 5;
    if (this.selectedIdx !== srcIdx) {
      ctx.strokeStyle = 'rgba(250, 204, 21, 0.8)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(srcSlot.cx, srcSlot.cy + this.tubeH * 0.54, ringR, ringR * 0.28, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(52, 211, 153, 0.85)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(dstSlot.cx, dstSlot.cy + this.tubeH * 0.54, ringR, ringR * 0.28, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Glowing curved arrow arc
    ctx.shadowColor = 'rgba(253, 224, 71, 0.75)';
    ctx.shadowBlur = 12;
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 3.5;
    ctx.lineCap = 'round';
    ctx.setLineDash([7, 6]);
    ctx.lineDashOffset = -(now * 0.03);
    ctx.beginPath();
    ctx.moveTo(startX, startY);
    ctx.quadraticCurveTo(ctrlX, ctrlY, endX, endY);
    ctx.stroke();
    ctx.setLineDash([]);

    // Arrowhead tangent at t = 1
    const tx = endX - ctrlX;
    const ty = endY - ctrlY;
    const ang = Math.atan2(ty, tx);
    const headLen = 11;
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.moveTo(endX, endY);
    ctx.lineTo(endX - headLen * Math.cos(ang - 0.48), endY - headLen * Math.sin(ang - 0.48));
    ctx.lineTo(endX - headLen * Math.cos(ang + 0.48), endY - headLen * Math.sin(ang + 0.48));
    ctx.closePath();
    ctx.fill();

    // Travelling glow orb along the quadratic curve
    const u = (now % 1300) / 1300;
    const inv = 1 - u;
    const orbX = inv * inv * startX + 2 * inv * u * ctrlX + u * u * endX;
    const orbY = inv * inv * startY + 2 * inv * u * ctrlY + u * u * endY;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(orbX, orbY, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  _computePourVisual(anim, t) {
    const srcSlot = this.layout[anim.srcIdx];
    const dstSlot = this.layout[anim.dstIdx];
    if (!srcSlot || !dstSlot) return null;

    const dir = srcSlot.cx <= dstSlot.cx ? 1 : -1;
    const tiltRad = dir * (58 * Math.PI) / 180;
    const targetX = clamp(
      dstSlot.cx - dir * (this.tubeW * 0.72),
      this.tubeH * 0.45,
      this.width - this.tubeH * 0.45
    );
    const targetY = Math.max(
      this.tubeH * 0.48,
      dstSlot.cy - this.tubeH * 0.62
    );

    let x = srcSlot.cx;
    let y = srcSlot.cy;
    let angle = 0;
    let srcFill = anim.srcBeforeLen;
    let dstFill = anim.dstBeforeLen;
    let streamAlpha = 0;
    let streamProgress = 0;

    if (t < 0.25) {
      const k = easeOutCubic(t / 0.25);
      x = srcSlot.cx + (targetX - srcSlot.cx) * k;
      y = srcSlot.cy + (targetY - srcSlot.cy) * k;
      angle = tiltRad * k;
    } else if (t < 0.76) {
      const k = easeInOutCubic((t - 0.25) / 0.51);
      x = targetX;
      y = targetY;
      angle = tiltRad;
      srcFill = anim.srcBeforeLen - anim.count * k;
      dstFill = anim.dstBeforeLen + anim.count * k;
      streamAlpha = 1;
      streamProgress = k;
    } else {
      const k = easeOutCubic((t - 0.76) / 0.24);
      x = targetX + (srcSlot.cx - targetX) * k;
      y = targetY + (srcSlot.cy - targetY) * k;
      angle = tiltRad * (1 - k);
      srcFill = anim.srcBeforeLen - anim.count;
      dstFill = anim.dstBeforeLen + anim.count;
    }

    const rimHalfW = this._getShapeRimHalfW(this.shapeId, this.tubeW);
    const lipLocalX = dir * (rimHalfW * 0.92);
    const lipLocalY = -this.tubeH * 0.48;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const lipX = x + lipLocalX * cos - lipLocalY * sin;
    const lipY = y + lipLocalX * sin + lipLocalY * cos;

    const slotH = (this.tubeH - 18) / TUBE_CAPACITY;
    const dstBottom = dstSlot.cy + this.tubeH / 2 - 4;
    const dstSurfaceY = dstBottom - Math.max(0.2, dstFill) * slotH;

    return {
      srcIdx: anim.srcIdx,
      dstIdx: anim.dstIdx,
      color: anim.color,
      srcX: x,
      srcY: y,
      srcAngle: angle,
      srcFill,
      srcBeforeLen: anim.srcBeforeLen,
      dstFill,
      dstBeforeLen: anim.dstBeforeLen,
      streamAlpha,
      streamProgress,
      lipX,
      lipY,
      dstX: dstSlot.cx,
      dstRimY: dstSlot.cy - this.tubeH / 2,
      dstSurfaceY
    };
  }

  _drawPourStream(ctx, anim) {
    const col = LIQUID_COLORS[anim.color % LIQUID_COLORS.length];
    const startX = anim.lipX;
    const startY = anim.lipY;
    const endX = anim.dstX;
    const endY = anim.dstSurfaceY;
    const ctrlX = (startX + endX) * 0.5;
    const ctrlY = Math.min(startY, anim.dstRimY) - 4;

    ctx.save();
    ctx.lineCap = 'round';

    ctx.strokeStyle = col.glow;
    ctx.lineWidth = clamp(this.tubeW * 0.2, 6, 11);
    ctx.beginPath();
    ctx.moveTo(startX, startY);
    ctx.quadraticCurveTo(ctrlX, ctrlY, endX, endY);
    ctx.stroke();

    ctx.strokeStyle = col.top;
    ctx.lineWidth = clamp(this.tubeW * 0.11, 3.5, 6);
    ctx.beginPath();
    ctx.moveTo(startX, startY);
    ctx.quadraticCurveTo(ctrlX, ctrlY, endX, endY);
    ctx.stroke();

    const r = 3 + Math.sin(anim.streamProgress * Math.PI * 6) * 2;
    ctx.fillStyle = '#ffffff';
    ctx.globalAlpha = 0.45;
    ctx.beginPath();
    ctx.ellipse(endX, endY, r * 1.8, r * 0.65, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  _getShapeRimHalfW(shapeId, w) {
    if (shapeId === 'potion') return w * 0.29;
    if (shapeId === 'crystal') return w * 0.34;
    if (shapeId === 'amphora') return w * 0.39;
    return w * 0.5;
  }

  _getShapeHalfWidthAt(shapeId, yNorm, innerW) {
    const y = clamp(yNorm, 0, 1);
    if (shapeId === 'potion') {
      const neck = innerW * 0.28;
      const bulb = innerW * 0.56;
      if (y < 0.26) return neck;
      if (y < 0.62) {
        const k = easeInOutCubic((y - 0.26) / 0.36);
        return neck + (bulb - neck) * k;
      }
      const k = (y - 0.62) / 0.38;
      return bulb * Math.sqrt(Math.max(0.08, 1 - k * k * 0.92));
    }
    if (shapeId === 'crystal') {
      if (y < 0.16) return innerW * 0.33;
      if (y < 0.30) {
        const k = (y - 0.16) / 0.14;
        return innerW * (0.33 + 0.19 * k);
      }
      if (y < 0.84) {
        const k = (y - 0.30) / 0.54;
        return innerW * (0.52 - 0.14 * k);
      }
      const k = (y - 0.84) / 0.16;
      return innerW * Math.max(0.08, 0.38 * (1 - k));
    }
    if (shapeId === 'amphora') {
      if (y < 0.18) {
        const k = y / 0.18;
        return innerW * (0.38 - 0.11 * k);
      }
      if (y < 0.48) {
        const k = easeInOutCubic((y - 0.18) / 0.30);
        return innerW * (0.27 + 0.26 * k);
      }
      if (y < 0.90) {
        const k = easeInOutCubic((y - 0.48) / 0.42);
        return innerW * (0.53 - 0.20 * k);
      }
      return innerW * 0.30;
    }
    // classic
    if (y > 0.84) {
      const k = (y - 0.84) / 0.16;
      return innerW * 0.5 * Math.sqrt(Math.max(0.1, 1 - k * k * 0.85));
    }
    return innerW * 0.5;
  }

  _traceTubePath(ctx, w, h, pad = 0, offsetX = 0, offsetY = 0) {
    const ww = w + pad * 2;
    const hh = h + pad * 2;
    const topY = -hh / 2 + offsetY;
    const botY = hh / 2 + offsetY;
    const shape = this.shapeId;

    if (shape === 'potion') {
      const neck = ww * 0.29;
      const bulb = ww * 0.56;
      ctx.beginPath();
      ctx.moveTo(-neck + offsetX, topY);
      ctx.lineTo(-neck + offsetX, topY + hh * 0.25);
      ctx.bezierCurveTo(
        -neck + offsetX,
        topY + hh * 0.38,
        -bulb + offsetX,
        topY + hh * 0.44,
        -bulb + offsetX,
        topY + hh * 0.65
      );
      ctx.bezierCurveTo(
        -bulb + offsetX,
        topY + hh * 0.89,
        -bulb * 0.48 + offsetX,
        botY,
        offsetX,
        botY
      );
      ctx.bezierCurveTo(
        bulb * 0.48 + offsetX,
        botY,
        bulb + offsetX,
        topY + hh * 0.89,
        bulb + offsetX,
        topY + hh * 0.65
      );
      ctx.bezierCurveTo(
        bulb + offsetX,
        topY + hh * 0.44,
        neck + offsetX,
        topY + hh * 0.38,
        neck + offsetX,
        topY + hh * 0.25
      );
      ctx.lineTo(neck + offsetX, topY);
      return;
    }

    if (shape === 'crystal') {
      const neck = ww * 0.34;
      const shoulder = ww * 0.52;
      const waist = ww * 0.38;
      ctx.beginPath();
      ctx.moveTo(-neck + offsetX, topY);
      ctx.lineTo(-neck + offsetX, topY + hh * 0.16);
      ctx.lineTo(-shoulder + offsetX, topY + hh * 0.30);
      ctx.lineTo(-waist + offsetX, topY + hh * 0.84);
      ctx.lineTo(offsetX, botY);
      ctx.lineTo(waist + offsetX, topY + hh * 0.84);
      ctx.lineTo(shoulder + offsetX, topY + hh * 0.30);
      ctx.lineTo(neck + offsetX, topY + hh * 0.16);
      ctx.lineTo(neck + offsetX, topY);
      return;
    }

    if (shape === 'amphora') {
      const lip = ww * 0.39;
      const neck = ww * 0.27;
      const belly = ww * 0.53;
      const foot = ww * 0.31;
      ctx.beginPath();
      ctx.moveTo(-lip + offsetX, topY);
      ctx.quadraticCurveTo(-neck + offsetX, topY + hh * 0.10, -neck + offsetX, topY + hh * 0.19);
      ctx.bezierCurveTo(
        -neck + offsetX,
        topY + hh * 0.30,
        -belly + offsetX,
        topY + hh * 0.34,
        -belly + offsetX,
        topY + hh * 0.48
      );
      ctx.bezierCurveTo(
        -belly + offsetX,
        topY + hh * 0.66,
        -foot + offsetX,
        topY + hh * 0.78,
        -foot + offsetX,
        botY - 6
      );
      ctx.quadraticCurveTo(offsetX, botY + 2, foot + offsetX, botY - 6);
      ctx.bezierCurveTo(
        foot + offsetX,
        topY + hh * 0.78,
        belly + offsetX,
        topY + hh * 0.66,
        belly + offsetX,
        topY + hh * 0.48
      );
      ctx.bezierCurveTo(
        belly + offsetX,
        topY + hh * 0.34,
        neck + offsetX,
        topY + hh * 0.30,
        neck + offsetX,
        topY + hh * 0.19
      );
      ctx.quadraticCurveTo(neck + offsetX, topY + hh * 0.10, lip + offsetX, topY);
      return;
    }

    // classic
    const r = ww / 2;
    const botCenterY = hh / 2 - r + offsetY;
    ctx.beginPath();
    ctx.moveTo(-r + offsetX, topY);
    ctx.lineTo(-r + offsetX, botCenterY);
    ctx.arc(offsetX, botCenterY, r, Math.PI, 0, true);
    ctx.lineTo(r + offsetX, topY);
  }

  _drawTubeAtSlot(ctx, idx, theme, animState, now) {
    const slot = this.layout[idx];
    if (!slot) return;

    const tube = this.tubes[idx];
    let cx = slot.cx;
    let cy = slot.cy - (this.liftProgress[idx] || 0) * 16;
    let angle = 0;

    if (idx === this.shakeIdx && now < this.shakeUntil) {
      const k = (this.shakeUntil - now) / 260;
      cx += Math.sin(k * Math.PI * 6) * 6 * k;
    }

    let drawLayers = tube;
    let visualTotal = tube.length;
    let isPourTarget = false;

    if (animState && idx === animState.srcIdx) {
      cx = animState.srcX;
      cy = animState.srcY;
      angle = animState.srcAngle;
      visualTotal = animState.srcFill;
      if (visualTotal > tube.length) {
        drawLayers = tube.slice();
        while (drawLayers.length < Math.ceil(visualTotal)) {
          drawLayers.push(animState.color);
        }
      }
    } else if (animState && idx === animState.dstIdx) {
      visualTotal = animState.dstFill;
      isPourTarget = animState.streamAlpha > 0;
    }

    const w = this.tubeW;
    const h = this.tubeH;
    const halfW = w / 2;
    const halfH = h / 2;
    const innerPad = 3;
    const innerW = w - innerPad * 2;
    const innerH = h - innerPad * 2;

    ctx.save();
    ctx.translate(cx, cy);
    if (angle) ctx.rotate(angle);

    // Selection glow aura
    const lift = this.liftProgress[idx] || 0;
    if (lift > 0.05) {
      const topColor = tube.length
        ? LIQUID_COLORS[tube[tube.length - 1] % LIQUID_COLORS.length].glow
        : theme.selectGlow;
      ctx.save();
      ctx.shadowColor = topColor;
      ctx.shadowBlur = 18 * lift;
      ctx.strokeStyle = theme.selectGlow;
      ctx.globalAlpha = 0.65 * lift;
      ctx.lineWidth = 2.5;
      this._traceTubePath(ctx, w, h, 2);
      ctx.stroke();
      ctx.restore();
    }

    // Subtle glass backdrop shadow
    ctx.save();
    ctx.fillStyle = 'rgba(0, 0, 0, 0.24)';
    this._traceTubePath(ctx, w, h, 0, 0, 5);
    ctx.fill();
    ctx.restore();

    // Glass interior tint + clip
    ctx.save();
    this._traceTubePath(ctx, innerW, innerH, 0, 0, innerPad * 0.25);
    ctx.fillStyle = theme.glassInner;
    ctx.fill();
    ctx.clip();

    // Liquid layers
    const slotH = (h - 18) / TUBE_CAPACITY;
    const bottomY = halfH - innerPad;

    if (drawLayers.length > 0 && visualTotal > 0.005) {
      const visibleTopIdx = Math.min(drawLayers.length, Math.ceil(visualTotal - 0.005)) - 1;
      const fullUnits = Math.floor(visualTotal);
      const frac = visualTotal - fullUnits;

      for (let u = 0; u <= visibleTopIdx; u++) {
        const cIdx = drawLayers[u] % LIQUID_COLORS.length;
        const col = LIQUID_COLORS[cIdx];
        const unitFill = u < fullUnits ? 1 : (frac > 0.005 ? frac : 1);

        const yBottom = bottomY - u * slotH;
        const yTop = yBottom - unitFill * slotH;

        const spanW = w * 0.65;
        const grad = ctx.createLinearGradient(-spanW, yTop, spanW, yBottom);
        grad.addColorStop(0, col.top);
        grad.addColorStop(0.55, col.mid);
        grad.addColorStop(1, col.bottom);

        ctx.fillStyle = grad;
        const rectBottom = u === 0 ? halfH + 4 : yBottom + 1.2;
        ctx.fillRect(-w * 0.7, yTop, w * 1.4, rectBottom - yTop);

        if (u === visibleTopIdx) {
          const yNorm = (yTop + halfH) / h;
          const meniscusHalfW = this._getShapeHalfWidthAt(this.shapeId, yNorm, innerW) * 0.92;
          const waveAmp = isPourTarget ? 2.4 : 0.7;
          ctx.fillStyle = 'rgba(255, 255, 255, 0.32)';
          ctx.beginPath();
          ctx.ellipse(
            0,
            yTop + Math.sin(now * 0.012) * waveAmp * 0.4,
            Math.max(4, meniscusHalfW),
            Math.max(2.2, w * 0.07),
            0,
            0,
            Math.PI * 2
          );
          ctx.fill();
        }
      }
    }

    ctx.restore();

    // Glass wall outline
    ctx.strokeStyle = theme.glassStroke;
    ctx.lineWidth = 2.2;
    this._traceTubePath(ctx, w, h, 0);
    ctx.stroke();

    // Crystal facet inner lines
    if (this.shapeId === 'crystal') {
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(-w * 0.22, -halfH + h * 0.16);
      ctx.lineTo(-w * 0.14, -halfH + h * 0.84);
      ctx.lineTo(0, halfH);
      ctx.moveTo(w * 0.22, -halfH + h * 0.16);
      ctx.lineTo(w * 0.14, -halfH + h * 0.84);
      ctx.lineTo(0, halfH);
      ctx.stroke();
      ctx.restore();
    }

    // Top flared rim pill matching shape mouth width
    const rimHalfW = this._getShapeRimHalfW(this.shapeId, w);
    const rimW = rimHalfW * 2 + 8;
    const rimH = 8;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
    ctx.strokeStyle = theme.glassStroke;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-rimW / 2, -halfH - 2, rimW, rimH, 4);
    ctx.fill();
    ctx.stroke();

    // Specular highlight adapted per silhouette
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
    ctx.lineWidth = Math.max(2, w * 0.07);
    ctx.lineCap = 'round';
    if (this.shapeId === 'potion') {
      ctx.beginPath();
      ctx.arc(0, halfH - w * 0.56, w * 0.36, Math.PI * 1.05, Math.PI * 1.42);
      ctx.stroke();
    } else if (this.shapeId === 'amphora') {
      ctx.beginPath();
      ctx.moveTo(-w * 0.34, -halfH + h * 0.38);
      ctx.quadraticCurveTo(-w * 0.4, 0, -w * 0.25, halfH - h * 0.16);
      ctx.stroke();
    } else if (this.shapeId === 'crystal') {
      ctx.beginPath();
      ctx.moveTo(-w * 0.36, -halfH + h * 0.32);
      ctx.lineTo(-w * 0.25, halfH - h * 0.18);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(-halfW + w * 0.19, -halfH + 14);
      ctx.lineTo(-halfW + w * 0.19, halfH - w * 0.42);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(halfW - w * 0.16, -halfH + 18);
      ctx.lineTo(halfW - w * 0.16, halfH - w * 0.45);
      ctx.stroke();
    }
    ctx.restore();

    // Completed tube cap/cork celebration
    if (this.completedFlags[idx]) {
      const elapsedCap = Math.max(0, (now - (this.capTimes[idx] || 0)) / 320);
      const bounce = elapsedCap < 1 ? easeOutCubic(elapsedCap) : 1;
      const capY = -halfH - 8 + (1 - bounce) * -14;
      const capW = Math.max(16, rimHalfW * 1.45);
      const capH = 12;

      ctx.save();
      ctx.globalAlpha = bounce;
      const capGrad = ctx.createLinearGradient(-capW / 2, capY, capW / 2, capY + capH);
      capGrad.addColorStop(0, theme.capRim);
      capGrad.addColorStop(1, theme.capFill);
      ctx.fillStyle = capGrad;
      ctx.strokeStyle = 'rgba(255,255,255,0.7)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(-capW / 2, capY, capW, capH, 4);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.font = `bold ${Math.max(9, Math.round(w * 0.2))}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('✦', 0, capY + capH * 0.52);
      ctx.restore();
    }

    ctx.restore();
  }
}
