import { generateBoard } from './generator.js';
import { getDailyLevelConfig, getLevelConfig, isValidBonusWord, THEME_ICONS } from './words.js';
import { getLanguage, getThemeTitle, t } from './i18n.js';

export const WORD_PALETTE = [
  { fill: '#f43f5e', light: '#fb7185', dark: '#be123c', glow: 'rgba(244, 63, 94, 0.45)' },
  { fill: '#0ea5e9', light: '#38bdf8', dark: '#0369a1', glow: 'rgba(14, 165, 233, 0.45)' },
  { fill: '#10b981', light: '#34d399', dark: '#047857', glow: 'rgba(16, 185, 129, 0.45)' },
  { fill: '#f59e0b', light: '#fbbf24', dark: '#b45309', glow: 'rgba(245, 158, 11, 0.45)' },
  { fill: '#8b5cf6', light: '#a78bfa', dark: '#6d28d9', glow: 'rgba(139, 92, 246, 0.45)' },
  { fill: '#ec4899', light: '#f472b6', dark: '#be185d', glow: 'rgba(236, 72, 153, 0.45)' },
  { fill: '#14b8a6', light: '#2dd4bf', dark: '#0f766e', glow: 'rgba(20, 184, 166, 0.45)' },
  { fill: '#f97316', light: '#fb923c', dark: '#c2410c', glow: 'rgba(249, 115, 22, 0.45)' }
];

function drawRoundedRect(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

export class WordFillGame {
  constructor(canvas, sound, callbacks = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.sound = sound;
    this.cb = callbacks;

    this.lang = getLanguage();
    this.levelNum = 1;
    this.levelConfig = null;
    this.board = null;
    this.placements = [];
    this.cellOwner = []; // [r][c] -> placement index if solved, else -1
    this.foundBonusWords = new Set();

    // Pointer / drag state
    this.isDragging = false;
    this.activePointerId = null;
    this.activePath = []; // [{ r, c }]
    this.pointerCanvasPos = null;

    // Animation state
    this.particles = [];
    this.floatingTexts = [];
    this.wordPopTimes = new Map(); // placementIdx -> timestamp
    this.shakeCells = [];
    this.shakeStartAt = 0;
    this.levelCompleted = false;
    this.paused = false;
    this.onboardingActive = false;

    // Layout metrics
    this.cssSize = 320;
    this.dpr = 1;
    this.boardPad = 10;
    this.gap = 6;
    this.cellSize = 50;

    this._rafId = null;
    this._bindInput();
    this.resize();
  }

  _bindInput() {
    this.canvas.addEventListener('pointerdown', (e) => this._onPointerDown(e));
    this.canvas.addEventListener('pointermove', (e) => this._onPointerMove(e));
    window.addEventListener('pointerup', (e) => this._onPointerUp(e));
    window.addEventListener('pointercancel', (e) => this._onPointerUp(e));
  }

  resize() {
    const parent = this.canvas.parentElement;
    if (!parent) return;
    const rect = parent.getBoundingClientRect();
    const avail = Math.max(200, Math.floor(Math.min(rect.width, rect.height)));
    if (avail <= 0) return;

    this.dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    this.cssSize = avail;
    this.canvas.style.width = `${avail}px`;
    this.canvas.style.height = `${avail}px`;
    this.canvas.width = Math.round(avail * this.dpr);
    this.canvas.height = Math.round(avail * this.dpr);
    this._computeGridMetrics();
  }

  _computeGridMetrics() {
    const n = this.board?.size || 4;
    this.boardPad = Math.max(8, Math.round(this.cssSize * 0.032));
    this.gap = Math.max(4, Math.round(this.cssSize * (n <= 4 ? 0.024 : 0.018)));
    const inner = this.cssSize - this.boardPad * 2 - this.gap * (n - 1);
    this.cellSize = inner / n;
  }

  startLoop() {
    if (this._rafId !== null) return;
    const tick = (now) => {
      this._render(now);
      this._rafId = requestAnimationFrame(tick);
    };
    this._rafId = requestAnimationFrame(tick);
  }

  stopLoop() {
    if (this._rafId !== null) {
      cancelAnimationFrame(this._rafId);
      this._rafId = null;
    }
  }

  setOnboarding(active) {
    this.onboardingActive = Boolean(active);
  }

  loadLevel({ lang, levelNum = 1, isDaily = false, dateKey = null, restartSalt = 0 }) {
    this.lang = lang || getLanguage();
    this.levelNum = levelNum;
    this.levelCompleted = false;
    this.isDragging = false;
    this.activePointerId = null;
    this.activePath = [];
    this.pointerCanvasPos = null;
    this.particles = [];
    this.floatingTexts = [];
    this.wordPopTimes.clear();
    this.shakeCells = [];
    this.foundBonusWords.clear();

    const cfg = isDaily
      ? getDailyLevelConfig(this.lang, dateKey || undefined)
      : getLevelConfig(this.lang, levelNum);

    this.levelConfig = cfg;
    const generated = generateBoard({
      size: cfg.size,
      words: cfg.words,
      seed: (cfg.seed || 1) + restartSalt * 7919
    });

    this.board = generated;
    this.placements = generated.placements.map((p, idx) => ({
      ...p,
      color: WORD_PALETTE[idx % WORD_PALETTE.length],
      solved: false,
      revealedCount: 0,
      isSpotlight: Boolean(cfg.isDaily && cfg.spotlightWord === p.word)
    }));

    this.cellOwner = Array.from({ length: cfg.size }, () => Array(cfg.size).fill(-1));
    this._computeGridMetrics();
    this._emitState();
  }

  _emitState() {
    const solvedCount = this.placements.filter((p) => p.solved).length;
    this.cb.onStateChange?.({
      lang: this.lang,
      levelNum: this.levelNum,
      isDaily: Boolean(this.levelConfig?.isDaily),
      theme: this.levelConfig?.theme || 'nature',
      themeIcon: THEME_ICONS[this.levelConfig?.theme] || '✨',
      themeTitle: getThemeTitle(this.levelConfig?.theme || 'nature'),
      size: this.board?.size || 4,
      placements: this.placements,
      solvedCount,
      totalWords: this.placements.length,
      bonusWords: Array.from(this.foundBonusWords),
      activeWord: this._getActiveString()
    });
  }

  _getActiveString() {
    if (!this.board || !this.activePath.length) return '';
    return this.activePath.map(({ r, c }) => this.board.grid[r][c]).join('');
  }

  _cellCenter(r, c) {
    const x = this.boardPad + c * (this.cellSize + this.gap) + this.cellSize / 2;
    const y = this.boardPad + r * (this.cellSize + this.gap) + this.cellSize / 2;
    return { x, y };
  }

  _hitTestCell(clientX, clientY, forgiving = false) {
    if (!this.board) return null;
    const rect = this.canvas.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    const n = this.board.size;

    this.pointerCanvasPos = { x, y };

    let best = null;
    let bestDist = Infinity;

    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        const center = this._cellCenter(r, c);
        const dx = x - center.x;
        const dy = y - center.y;
        const dist = Math.hypot(dx, dy);
        // Slightly tighter radius during drag so diagonal drags don't clip unintended neighbors
        const maxRadius = forgiving ? this.cellSize * 0.56 : this.cellSize * 0.45;
        if (dist <= maxRadius && dist < bestDist) {
          bestDist = dist;
          best = { r, c };
        }
      }
    }
    return best;
  }

  _onPointerDown(e) {
    if (this.paused || this.levelCompleted || !this.board) return;
    if (e.button !== undefined && e.button !== 0) return;

    this.sound.unlock();
    const cell = this._hitTestCell(e.clientX, e.clientY, true);
    if (!cell) return;
    if (this.cellOwner[cell.r][cell.c] !== -1) return;

    this.isDragging = true;
    this.activePointerId = e.pointerId;
    try {
      this.canvas.setPointerCapture(e.pointerId);
    } catch {
      // Ignore if pointer capture unavailable
    }

    this.activePath = [cell];
    this.shakeCells = [];
    this.sound.playNote(0);
    this.cb.onActiveWordChange?.(this._getActiveString());
  }

  _onPointerMove(e) {
    if (!this.isDragging || e.pointerId !== this.activePointerId || this.paused || this.levelCompleted) {
      return;
    }

    const cell = this._hitTestCell(e.clientX, e.clientY, false);
    if (!cell) return;

    const last = this.activePath[this.activePath.length - 1];
    if (last && last.r === cell.r && last.c === cell.c) return;

    // Allow backtracking cleanly to any previous cell in activePath
    const existingIdx = this.activePath.findIndex((p) => p.r === cell.r && p.c === cell.c);
    if (existingIdx !== -1) {
      if (existingIdx < this.activePath.length - 1) {
        this.activePath = this.activePath.slice(0, existingIdx + 1);
        this.sound.playBacktrack();
        this.cb.onActiveWordChange?.(this._getActiveString());
      }
      return;
    }

    // Must be unsolved and orthogonally adjacent to last cell
    if (this.cellOwner[cell.r][cell.c] !== -1) return;
    const dr = Math.abs(cell.r - last.r);
    const dc = Math.abs(cell.c - last.c);
    if (dr + dc !== 1) return;

    this.activePath.push(cell);
    this.sound.playNote(this.activePath.length - 1);
    this.cb.onActiveWordChange?.(this._getActiveString());
  }

  _onPointerUp(e) {
    if (!this.isDragging || e.pointerId !== this.activePointerId) return;

    this.isDragging = false;
    this.activePointerId = null;
    this.pointerCanvasPos = null;

    if (this.activePath.length >= 2) {
      this._evaluateSelection(this.activePath);
    }

    this.activePath = [];
    this.cb.onActiveWordChange?.('');
  }

  _pathsEqual(a, b) {
    if (a.length !== b.length) return false;
    for (let i = 0; i < a.length; i++) {
      if (a[i].r !== b[i].r || a[i].c !== b[i].c) return false;
    }
    return true;
  }

  _tryReassignAfterAlternatePath(targetIdx, chosenPath) {
    const n = this.board.size;
    const used = Array.from({ length: n }, (_, r) =>
      Array.from({ length: n }, (_, c) => this.cellOwner[r][c] !== -1)
    );
    for (const { r, c } of chosenPath) {
      if (used[r][c]) return null;
      used[r][c] = true;
    }

    const remaining = [];
    for (let i = 0; i < this.placements.length; i++) {
      if (i !== targetIdx && !this.placements[i].solved) {
        remaining.push(i);
      }
    }
    if (!remaining.length) return new Map();

    // Respect any already-revealed hint prefixes on remaining words
    for (const idx of remaining) {
      const p = this.placements[idx];
      for (let k = 0; k < p.revealedCount; k++) {
        const hc = p.cells[k];
        if (used[hc.r][hc.c]) return null;
      }
    }

    const result = new Map();
    const DIRS = [[-1, 0], [1, 0], [0, -1], [0, 1]];
    let ops = 0;

    const solveIdx = (pos) => {
      if (pos >= remaining.length) return true;
      if (++ops > 4000) return false;

      const pIdx = remaining[pos];
      const p = this.placements[pIdx];
      const word = p.word;

      const extend = (r, c, step, cur) => {
        if (++ops > 4000) return false;
        if (step === word.length - 1) {
          if (solveIdx(pos + 1)) {
            result.set(pIdx, cur.slice());
            return true;
          }
          return false;
        }
        const nextChar = word[step + 1];
        if (step + 1 < p.revealedCount) {
          const forced = p.cells[step + 1];
          const dist = Math.abs(forced.r - r) + Math.abs(forced.c - c);
          if (dist === 1 && !used[forced.r][forced.c] && this.board.grid[forced.r][forced.c] === nextChar) {
            used[forced.r][forced.c] = true;
            cur.push({ r: forced.r, c: forced.c });
            if (extend(forced.r, forced.c, step + 1, cur)) return true;
            cur.pop();
            used[forced.r][forced.c] = false;
          }
          return false;
        }

        for (const [dr, dc] of DIRS) {
          const nr = r + dr;
          const nc = c + dc;
          if (nr >= 0 && nr < n && nc >= 0 && nc < n && !used[nr][nc] && this.board.grid[nr][nc] === nextChar) {
            used[nr][nc] = true;
            cur.push({ r: nr, c: nc });
            if (extend(nr, nc, step + 1, cur)) return true;
            cur.pop();
            used[nr][nc] = false;
          }
        }
        return false;
      };

      if (p.revealedCount > 0) {
        const s = p.cells[0];
        if (!used[s.r][s.c] && this.board.grid[s.r][s.c] === word[0]) {
          used[s.r][s.c] = true;
          const ok = extend(s.r, s.c, 0, [{ r: s.r, c: s.c }]);
          if (!ok) used[s.r][s.c] = false;
          return ok;
        }
        return false;
      }

      for (let r = 0; r < n; r++) {
        for (let c = 0; c < n; c++) {
          if (!used[r][c] && this.board.grid[r][c] === word[0]) {
            used[r][c] = true;
            const ok = extend(r, c, 0, [{ r, c }]);
            if (ok) return true;
            used[r][c] = false;
          }
        }
      }
      return false;
    };

    return solveIdx(0) ? result : null;
  }

  _evaluateSelection(path) {
    const formed = path.map(({ r, c }) => this.board.grid[r][c]).join('');
    const revPath = [...path].reverse();

    // 1. Check target level words (exact solution path first, then palindrome reverse)
    for (let i = 0; i < this.placements.length; i++) {
      const p = this.placements[i];
      if (p.solved || p.word !== formed) continue;
      if (this._pathsEqual(path, p.cells) || this._pathsEqual(revPath, p.cells)) {
        this._solvePlacement(i, false);
        return;
      }
    }

    // 1b. If player found a target word on an alternate path of unsolved cells,
    // accept it seamlessly if the remaining unsolved words can still be traced on remaining cells!
    for (let i = 0; i < this.placements.length; i++) {
      const p = this.placements[i];
      if (p.solved || p.word !== formed) continue;
      const reassigned = this._tryReassignAfterAlternatePath(i, path);
      if (reassigned) {
        p.cells = path.map((c) => ({ r: c.r, c: c.c }));
        for (const [otherIdx, newCells] of reassigned.entries()) {
          this.placements[otherIdx].cells = newCells;
        }
        this._solvePlacement(i, false);
        return;
      }
    }

    // 2. Check bonus word dictionary
    if (formed.length >= 3 && isValidBonusWord(this.lang, formed)) {
      const isTargetWord = this.placements.some((p) => p.word === formed);
      if (!isTargetWord) {
        if (this.foundBonusWords.has(formed)) {
          this.sound.playTap();
          this.cb.onToast?.(t('alreadyFoundBonus'));
          return;
        }
        this.foundBonusWords.add(formed);
        this.sound.playBonusWord();
        const mid = path[Math.floor(path.length / 2)];
        const pos = this._cellCenter(mid.r, mid.c);
        this._spawnSparkles(pos.x, pos.y, '#fbbf24', 14);
        this._spawnFloatingText(pos.x, pos.y - 10, '+10 🪙', '#fde047');
        this.cb.onBonusWord?.(formed);
        this._emitState();
        return;
      }
    }

    // 3. Invalid word feedback
    if (path.length >= 2) {
      this.sound.playMiss();
      this.shakeCells = path.slice();
      this.shakeStartAt = performance.now();
    }
  }

  _solvePlacement(placementIdx, viaHint = false) {
    const p = this.placements[placementIdx];
    if (!p || p.solved) return;

    p.solved = true;
    p.revealedCount = p.word.length;
    for (const { r, c } of p.cells) {
      this.cellOwner[r][c] = placementIdx;
    }

    const now = performance.now();
    this.wordPopTimes.set(placementIdx, now);

    // Particle burst along word cells
    for (const { r, c } of p.cells) {
      const center = this._cellCenter(r, c);
      this._spawnSparkles(center.x, center.y, p.color.light, 6);
    }

    const mid = p.cells[Math.floor(p.cells.length / 2)];
    const midPos = this._cellCenter(mid.r, mid.c);

    if (p.isSpotlight) {
      this._spawnFloatingText(midPos.x, midPos.y - 12, '★ +25 🪙', '#fde047');
    } else if (!viaHint) {
      this._spawnFloatingText(midPos.x, midPos.y - 12, '+10 🪙', '#fef08a');
    }

    const allSolved = this.placements.every((item) => item.solved);
    if (allSolved) {
      this.levelCompleted = true;
      this.sound.playLevelWin();
      this._spawnConfettiBurst();
    } else {
      this.sound.playWordFound();
    }

    this.cb.onWordSolved?.({
      placement: p,
      viaHint,
      allSolved
    });

    this._emitState();

    if (allSolved) {
      setTimeout(() => {
        if (this.levelCompleted) {
          this.cb.onLevelComplete?.({
            isDaily: Boolean(this.levelConfig?.isDaily),
            levelNum: this.levelNum,
            wordsCount: this.placements.length,
            bonusCount: this.foundBonusWords.size
          });
        }
      }, 650);
    }
  }

  revealNextLetter() {
    if (this.levelCompleted || !this.placements.length) return false;

    // Prefer an unsolved word that already has partial hints
    let targetIdx = this.placements.findIndex((p) => !p.solved && p.revealedCount > 0 && p.revealedCount < p.word.length);
    if (targetIdx === -1) {
      targetIdx = this.placements.findIndex((p) => !p.solved);
    }
    if (targetIdx === -1) return false;

    const p = this.placements[targetIdx];
    p.revealedCount = Math.min(p.word.length, p.revealedCount + 1);
    const cell = p.cells[p.revealedCount - 1];
    const center = this._cellCenter(cell.r, cell.c);
    this._spawnSparkles(center.x, center.y, '#fbbf24', 10);

    // If all letters of the word have now been revealed, auto-complete it!
    if (p.revealedCount >= p.word.length) {
      this._solvePlacement(targetIdx, true);
    } else {
      this.sound.playHint();
      this._emitState();
    }
    return true;
  }

  revealWholeWord() {
    if (this.levelCompleted || !this.placements.length) return false;

    let targetIdx = this.placements.findIndex((p) => !p.solved && p.revealedCount > 0);
    if (targetIdx === -1) {
      targetIdx = this.placements.findIndex((p) => !p.solved);
    }
    if (targetIdx === -1) return false;

    this._solvePlacement(targetIdx, true);
    return true;
  }

  _spawnSparkles(x, y, color, count = 8) {
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + Math.random() * 0.6;
      const spd = 45 + Math.random() * 95;
      this.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 20,
        size: 3 + Math.random() * 3.5,
        color,
        life: 0,
        maxLife: 0.48 + Math.random() * 0.28
      });
    }
  }

  _spawnConfettiBurst() {
    const colors = ['#fbbf24', '#38bdf8', '#34d399', '#f472b6', '#a78bfa', '#fb7185'];
    for (let i = 0; i < 48; i++) {
      const x = this.cssSize * (0.2 + Math.random() * 0.6);
      const y = this.cssSize * (0.3 + Math.random() * 0.35);
      const ang = -Math.PI / 2 + (Math.random() - 0.5) * 2.4;
      const spd = 90 + Math.random() * 190;
      this.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        size: 4 + Math.random() * 4.5,
        color: colors[i % colors.length],
        life: 0,
        maxLife: 0.85 + Math.random() * 0.45,
        gravity: 260
      });
    }
  }

  _spawnFloatingText(x, y, text, color = '#fde047') {
    this.floatingTexts.push({
      x,
      y,
      text,
      color,
      life: 0,
      maxLife: 0.95
    });
  }

  _drawCapsulePath(ctx, cells, color, lineWidth, { glow = false, sheen = true } = {}) {
    if (!cells.length) return;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    if (glow) {
      ctx.shadowColor = color.glow || 'rgba(56, 189, 248, 0.55)';
      ctx.shadowBlur = 14;
    }

    ctx.beginPath();
    const p0 = this._cellCenter(cells[0].r, cells[0].c);
    ctx.moveTo(p0.x, p0.y);
    if (cells.length === 1) {
      ctx.lineTo(p0.x + 0.01, p0.y);
    } else {
      for (let i = 1; i < cells.length; i++) {
        const pt = this._cellCenter(cells[i].r, cells[i].c);
        ctx.lineTo(pt.x, pt.y);
      }
    }

    ctx.strokeStyle = color.fill;
    ctx.lineWidth = lineWidth;
    ctx.stroke();

    if (sheen) {
      ctx.shadowBlur = 0;
      ctx.strokeStyle = color.light;
      ctx.globalAlpha = 0.38;
      ctx.lineWidth = lineWidth * 0.62;
      ctx.stroke();
    }
    ctx.restore();
  }

  _render(now) {
    const ctx = this.ctx;
    if (!ctx || !this.board) return;

    const dt = this._lastRenderAt ? Math.min(0.05, (now - this._lastRenderAt) / 1000) : 0.016;
    this._lastRenderAt = now;

    ctx.save();
    ctx.scale(this.dpr, this.dpr);
    ctx.clearRect(0, 0, this.cssSize, this.cssSize);

    // Outer board subtle backing
    drawRoundedRect(ctx, 0, 0, this.cssSize, this.cssSize, 22);
    ctx.fillStyle = 'rgba(13, 18, 43, 0.72)';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = 'rgba(129, 140, 248, 0.25)';
    ctx.stroke();

    const n = this.board.size;
    const cornerR = Math.max(10, Math.round(this.cellSize * 0.22));
    const shakeElapsed = now - this.shakeStartAt;
    const isShaking = this.shakeCells.length > 0 && shakeElapsed < 320;
    if (!isShaking && this.shakeCells.length) {
      this.shakeCells = [];
    }

    // Build quick map of hinted cells: key -> { stepNum, isSpotlight }
    const hintedCells = new Map();
    for (const p of this.placements) {
      if (p.solved || p.revealedCount <= 0) continue;
      for (let i = 0; i < p.revealedCount; i++) {
        const cell = p.cells[i];
        hintedCells.set(`${cell.r},${cell.c}`, i + 1);
      }
    }

    // 1. Draw base tiles for unsolved cells
    const activeSet = new Set(this.activePath.map((p) => `${p.r},${p.c}`));
    const shakeSet = new Set(isShaking ? this.shakeCells.map((p) => `${p.r},${p.c}`) : []);
    const shakeDx = isShaking ? Math.sin((shakeElapsed / 320) * Math.PI * 5) * 4.5 : 0;

    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        if (this.cellOwner[r][c] !== -1) continue;

        const key = `${r},${c}`;
        const x = this.boardPad + c * (this.cellSize + this.gap) + (shakeSet.has(key) ? shakeDx : 0);
        const y = this.boardPad + r * (this.cellSize + this.gap);
        const isActive = activeSet.has(key);
        const hintStep = hintedCells.get(key);

        // Tile shadow/bevel lip
        drawRoundedRect(ctx, x, y + 3, this.cellSize, this.cellSize - 1, cornerR);
        ctx.fillStyle = isActive ? 'rgba(56, 189, 248, 0.35)' : 'rgba(9, 12, 30, 0.85)';
        ctx.fill();

        // Main tile body
        drawRoundedRect(ctx, x, y, this.cellSize, this.cellSize - 2, cornerR);
        const grad = ctx.createLinearGradient(x, y, x, y + this.cellSize);
        if (isActive) {
          grad.addColorStop(0, '#334179');
          grad.addColorStop(1, '#232d5e');
        } else if (hintStep) {
          grad.addColorStop(0, '#3b2f1c');
          grad.addColorStop(1, '#271e12');
        } else {
          grad.addColorStop(0, '#272f5c');
          grad.addColorStop(1, '#1a2042');
        }
        ctx.fillStyle = grad;
        ctx.fill();

        // Border / hint pulse
        ctx.lineWidth = hintStep ? 2.5 : 1.5;
        if (hintStep) {
          const pulse = 0.65 + 0.35 * Math.sin(now * 0.006);
          ctx.strokeStyle = `rgba(251, 191, 36, ${pulse.toFixed(2)})`;
        } else if (shakeSet.has(key)) {
          ctx.strokeStyle = '#fb7185';
        } else {
          ctx.strokeStyle = 'rgba(165, 180, 252, 0.24)';
        }
        ctx.stroke();
      }
    }

    // 2. Draw solved word capsules
    const capsuleWidth = this.cellSize * 0.78;
    for (let i = 0; i < this.placements.length; i++) {
      const p = this.placements[i];
      if (!p.solved) continue;

      const popTime = this.wordPopTimes.get(i);
      let scaleBoost = 1;
      if (popTime !== undefined) {
        const tPop = (now - popTime) / 360;
        if (tPop < 1) {
          scaleBoost = 1 + Math.sin(tPop * Math.PI) * 0.1;
        }
      }

      this._drawCapsulePath(ctx, p.cells, p.color, capsuleWidth * scaleBoost, {
        glow: true,
        sheen: true
      });
    }

    // 3. Draw active dragging snake capsule
    if (this.activePath.length > 0) {
      const activeColor = {
        fill: '#0284c7',
        light: '#7dd3fc',
        glow: 'rgba(56, 189, 248, 0.7)'
      };
      this._drawCapsulePath(ctx, this.activePath, activeColor, this.cellSize * 0.74, {
        glow: true,
        sheen: true
      });

      // Elastic subtle pointer guide from last selected cell toward finger
      if (this.pointerCanvasPos) {
        const last = this.activePath[this.activePath.length - 1];
        const lc = this._cellCenter(last.r, last.c);
        const dx = this.pointerCanvasPos.x - lc.x;
        const dy = this.pointerCanvasPos.y - lc.y;
        const dist = Math.hypot(dx, dy);
        const maxLen = this.cellSize * 0.75;
        if (dist > 6) {
          const clamp = Math.min(dist, maxLen) / dist;
          ctx.save();
          ctx.beginPath();
          ctx.moveTo(lc.x, lc.y);
          ctx.lineTo(lc.x + dx * clamp, lc.y + dy * clamp);
          ctx.strokeStyle = 'rgba(125, 211, 252, 0.45)';
          ctx.lineCap = 'round';
          ctx.lineWidth = this.cellSize * 0.24;
          ctx.stroke();
          ctx.restore();
        }
      }
    }

    // 4. Draw letters & hint badges on top of everything
    const fontSize = Math.round(this.cellSize * (n <= 4 ? 0.5 : 0.48));
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        const key = `${r},${c}`;
        const ownerIdx = this.cellOwner[r][c];
        const isSolved = ownerIdx !== -1;
        const isActive = activeSet.has(key);
        const hintStep = !isSolved ? hintedCells.get(key) : null;
        const center = this._cellCenter(r, c);
        const dx = shakeSet.has(key) ? shakeDx : 0;

        let letterScale = isActive ? 1.1 : 1;
        if (isSolved) {
          const popTime = this.wordPopTimes.get(ownerIdx);
          if (popTime !== undefined) {
            const tPop = (now - popTime) / 360;
            if (tPop < 1) letterScale = 1 + Math.sin(tPop * Math.PI) * 0.14;
          }
        }

        ctx.save();
        ctx.translate(center.x + dx, center.y + 1);
        ctx.scale(letterScale, letterScale);
        ctx.font = `800 ${fontSize}px 'Segoe UI', system-ui, -apple-system, sans-serif`;

        if (isSolved || isActive) {
          ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
          ctx.fillText(this.board.grid[r][c], 0, 1.5);
          ctx.fillStyle = '#ffffff';
        } else if (hintStep) {
          ctx.fillStyle = '#fde047';
        } else {
          ctx.fillStyle = '#f1f5f9';
        }
        ctx.fillText(this.board.grid[r][c], 0, 0);
        ctx.restore();

        // Hint step indicator badge (1, 2, 3...)
        if (hintStep) {
          const bx = center.x + this.cellSize * 0.3;
          const by = center.y - this.cellSize * 0.29;
          const br = Math.max(7, this.cellSize * 0.14);
          ctx.save();
          ctx.beginPath();
          ctx.arc(bx, by, br, 0, Math.PI * 2);
          ctx.fillStyle = '#fbbf24';
          ctx.fill();
          ctx.font = `800 ${Math.round(br * 1.3)}px 'Segoe UI', system-ui, sans-serif`;
          ctx.fillStyle = '#1e1b4b';
          ctx.fillText(String(hintStep), bx, by + 0.5);
          ctx.restore();
        }
      }
    }

    // 5. Update and draw particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.particles.splice(i, 1);
        continue;
      }
      if (p.gravity) p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      const alpha = 1 - p.life / p.maxLife;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * (0.4 + 0.6 * alpha), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 6. Floating coin / reward texts
    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.life += dt;
      if (ft.life >= ft.maxLife) {
        this.floatingTexts.splice(i, 1);
        continue;
      }
      const prog = ft.life / ft.maxLife;
      const y = ft.y - prog * 28;
      const alpha = prog < 0.7 ? 1 : 1 - (prog - 0.7) / 0.3;
      ctx.save();
      ctx.globalAlpha = Math.max(0, alpha);
      ctx.font = `800 15px 'Segoe UI', system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.fillText(ft.text, ft.x, y + 1.5);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, y);
      ctx.restore();
    }

    // 7. Level 1 onboarding animated swipe guide
    if (this.onboardingActive && !this.isDragging && !this.levelCompleted) {
      this._drawOnboardingGuide(ctx, now);
    }

    ctx.restore();
  }

  _drawOnboardingGuide(ctx, now) {
    const target = this.placements.find((p) => !p.solved);
    if (!target || !target.cells.length) return;

    const cells = target.cells;
    const cycle = (now % 2200) / 2200;
    const movePhase = 0.72;
    const prog = Math.min(1, cycle / movePhase);
    const fadeAlpha = cycle > movePhase ? 1 - (cycle - movePhase) / (1 - movePhase) : 1;
    const segTotal = Math.max(1, cells.length - 1);
    const exactPos = prog * segTotal;
    const segIdx = Math.min(segTotal - 1, Math.floor(exactPos));
    const segFrac = exactPos - segIdx;

    const points = cells.map((cell) => this._cellCenter(cell.r, cell.c));
    const startPt = points[0];
    const fromPt = points[segIdx];
    const toPt = points[Math.min(points.length - 1, segIdx + 1)];
    const tipX = fromPt.x + (toPt.x - fromPt.x) * segFrac;
    const tipY = fromPt.y + (toPt.y - fromPt.y) * segFrac;

    ctx.save();
    ctx.globalAlpha = Math.max(0.15, fadeAlpha);

    // Pulsing start ring
    const ringPulse = 1 + 0.14 * Math.sin(now * 0.008);
    ctx.beginPath();
    ctx.arc(startPt.x, startPt.y, this.cellSize * 0.42 * ringPulse, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.9)';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Glowing swipe path traced so far
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.shadowColor = 'rgba(251, 191, 36, 0.85)';
    ctx.shadowBlur = 16;
    ctx.beginPath();
    ctx.moveTo(startPt.x, startPt.y);
    for (let i = 1; i <= segIdx; i++) {
      ctx.lineTo(points[i].x, points[i].y);
    }
    ctx.lineTo(tipX, tipY);
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.45)';
    ctx.lineWidth = this.cellSize * 0.42;
    ctx.stroke();

    ctx.shadowBlur = 0;
    ctx.strokeStyle = 'rgba(254, 240, 138, 0.85)';
    ctx.lineWidth = this.cellSize * 0.16;
    ctx.stroke();

    // Animated pointer orb + finger glyph
    ctx.beginPath();
    ctx.arc(tipX, tipY, this.cellSize * 0.16, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = '#f59e0b';
    ctx.stroke();

    const fingerSize = Math.round(Math.max(20, this.cellSize * 0.34));
    ctx.font = `${fingerSize}px 'Segoe UI Emoji', 'Apple Color Emoji', sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
    ctx.shadowBlur = 6;
    ctx.fillText('👆', tipX + this.cellSize * 0.12, tipY + this.cellSize * 0.24);

    ctx.restore();
  }
}
