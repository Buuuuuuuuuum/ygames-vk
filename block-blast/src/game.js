import {
  BOARD_SIZE,
  canPlaceMatrix,
  canFitAnywhere,
  generateTray,
  generateSafeTray,
  createEmptyBoard,
  createAdventureBoard
} from './shapes.js';
import { getTheme, THEME_LIST } from './themes.js';
import { t } from './i18n.js';

export const DAILY_REWARDS = [
  { day: 1, icon: '💣', bomb: 1, bolt: 0, reroll: 0, score: 0 },
  { day: 2, icon: '⚡', bomb: 0, bolt: 1, reroll: 0, score: 0 },
  { day: 3, icon: '🔄', bomb: 0, bolt: 0, reroll: 2, score: 0 },
  { day: 4, icon: '⭐', bomb: 0, bolt: 0, reroll: 0, score: 250 },
  { day: 5, icon: '🎁', bomb: 1, bolt: 1, reroll: 1, score: 0 },
  { day: 6, icon: '🔥', bomb: 2, bolt: 2, reroll: 0, score: 400 },
  { day: 7, icon: '👑', bomb: 3, bolt: 3, reroll: 3, score: 750 }
];

export function getTodayDateKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getDayDiff(fromDateStr, toDateStr) {
  const parseNoon = (str) => {
    const parts = String(str).split('-').map(Number);
    if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n))) return null;
    return new Date(parts[0], parts[1] - 1, parts[2], 12, 0, 0).getTime();
  };
  const a = parseNoon(fromDateStr);
  const b = parseNoon(toDateStr);
  if (a === null || b === null) return 999;
  return Math.round((b - a) / 86400000);
}

const TRAY_SPAWN_DURATION = 0.36;
const CELL_POP_DURATION = 0.22;

export class Game {
  constructor({ canvas, sdk, audio, savedData, onStateChange, onScoreTick }) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.sdk = sdk;
    this.audio = audio;
    this.onStateChange = onStateChange;
    this.onScoreTick = onScoreTick;

    this.gameType = 'CLASSIC'; // 'CLASSIC' | 'ADVENTURE'
    this.playState = 'PLAYING'; // 'PLAYING' | 'BOMB' | 'BOLT' | 'GAME_OVER' | 'LEVEL_WIN' | 'PAUSED'
    this.prevStateBeforePause = 'PLAYING';

    this.score = 0;
    this.displayedScore = 0;
    this._lastEmittedDisplayedScore = -1;
    this.bestScore = savedData?.bestScore || 0;
    this.adventureLevel = savedData?.adventureLevel || 1;
    this.newRecordReached = false;

    this.activeThemeId = savedData?.activeTheme || 'neon';
    this.allThemesOwned = Boolean(savedData?.allThemesOwned);
    this.unlockedThemes = this.allThemesOwned
      ? THEME_LIST.map((th) => th.id)
      : (Array.isArray(savedData?.unlockedThemes) ? [...savedData.unlockedThemes] : ['neon']);

    this.noAds = Boolean(savedData?.noAds);
    this.sdk.noAds = this.noAds;

    const sb = savedData?.boosters;
    this.boosters = {
      bomb: typeof sb?.bomb === 'number' ? Math.max(0, Math.floor(sb.bomb)) : 1,
      bolt: typeof sb?.bolt === 'number' ? Math.max(0, Math.floor(sb.bolt)) : 1,
      reroll: typeof sb?.reroll === 'number' ? Math.max(0, Math.floor(sb.reroll)) : 1
    };
    this.hasUsedRevive = false;

    this.dailyLastClaimDate = typeof savedData?.dailyLastClaimDate === 'string' ? savedData.dailyLastClaimDate : null;
    this.dailyStreak = Math.min(6, Math.max(0, Math.floor(Number(savedData?.dailyStreak) || 0)));

    this.onboardingDone = Boolean(savedData?.onboardingDone);
    this.reviewPrompted = Boolean(savedData?.reviewPrompted);
    this.shortcutPrompted = Boolean(savedData?.shortcutPrompted);
    this.gameOverCount = Math.max(0, Math.floor(Number(savedData?.gameOverCount) || 0));
    this.pendingScoreBonus = 0;

    this._sessionStartedAt = Date.now();
    this._animTime = 0;
    this._onboardingCache = null;

    this.board = createEmptyBoard();
    this.tray = [];
    this.streak = 0;
    this.movesSinceClear = 0;

    // Adventure goal tracking
    this.gemsCollected = 0;
    this.targetGems = 0;

    // Visual effects
    this.particles = [];
    this.popups = [];
    this.lineFlashes = [];
    this.shakeTimer = 0;
    this.traySpawnAnim = 0;
    this.cellPopTimers = Array.from({ length: BOARD_SIZE }, () => Array(BOARD_SIZE).fill(0));
    this._firstFrameRendered = false;

    // Layout metrics (CSS px)
    this.viewW = 400;
    this.viewH = 600;
    this.dpr = 1;
    this.metrics = null;

    // Pointer / drag state
    this.drag = null;
    this.toolHover = null; // { row, col }

    this._rafId = null;
    this._lastTime = 0;
    this._saveTimer = 0;

    this._initClassic();
    this._bindInput();
    this.resize();
  }

  _resetCellPopTimers() {
    for (let r = 0; r < BOARD_SIZE; r++) {
      this.cellPopTimers[r].fill(0);
    }
  }

  _triggerTraySpawn() {
    this.traySpawnAnim = TRAY_SPAWN_DURATION;
  }

  _initClassic() {
    this.gameType = 'CLASSIC';
    this.board = createEmptyBoard();
    const colorCount = getTheme(this.activeThemeId).blocks.length;
    this.tray = generateTray(this.board, 3, colorCount);
    this.score = this.pendingScoreBonus;
    this.pendingScoreBonus = 0;
    this.displayedScore = this.score;
    this._lastEmittedDisplayedScore = Math.round(this.displayedScore);
    this.newRecordReached = false;
    if (this.score > this.bestScore) {
      this.bestScore = this.score;
      this.newRecordReached = true;
    }
    this.streak = 0;
    this.movesSinceClear = 0;
    this.hasUsedRevive = false;
    this.gemsCollected = 0;
    this.targetGems = 0;
    this._onboardingCache = null;
    this._resetCellPopTimers();
    this._triggerTraySpawn();
    this.playState = 'PLAYING';
  }

  _initAdventure(level) {
    this.gameType = 'ADVENTURE';
    this.adventureLevel = Math.max(1, level);
    const colorCount = getTheme(this.activeThemeId).blocks.length;
    const { board, targetGems } = createAdventureBoard(this.adventureLevel, colorCount);
    this.board = board;
    this.targetGems = targetGems;
    this.gemsCollected = 0;
    this.score = this.pendingScoreBonus;
    this.pendingScoreBonus = 0;
    this.displayedScore = this.score;
    this._lastEmittedDisplayedScore = Math.round(this.displayedScore);
    this.newRecordReached = false;
    this.streak = 0;
    this.movesSinceClear = 0;
    this.hasUsedRevive = false;
    this.tray = generateTray(this.board, 3, colorCount);
    this._injectAdventureGemsInTray();
    this._onboardingCache = null;
    this._resetCellPopTimers();
    this._triggerTraySpawn();
    this.playState = 'PLAYING';
  }

  _countBoardGems() {
    let count = 0;
    for (let r = 0; r < BOARD_SIZE; r++) {
      for (let c = 0; c < BOARD_SIZE; c++) {
        if (this.board[r][c]?.gem) count++;
      }
    }
    return count;
  }

  _injectAdventureGemsInTray() {
    if (this.gameType !== 'ADVENTURE') return;
    const remainingNeeded = this.targetGems - this.gemsCollected - this._countBoardGems();
    if (remainingNeeded <= 0) return;

    let added = 0;
    for (const piece of this.tray) {
      if (!piece) continue;
      if (added >= remainingNeeded) break;
      // Attach 1 gem to a filled cell in the piece
      const filled = [];
      for (let r = 0; r < piece.rows; r++) {
        for (let c = 0; c < piece.cols; c++) {
          if (piece.matrix[r][c]) filled.push([r, c]);
        }
      }
      if (filled.length > 0 && Math.random() < 0.7) {
        const [gr, gc] = filled[Math.floor(Math.random() * filled.length)];
        piece.gemCell = { r: gr, c: gc };
        added++;
      }
    }
    // Guarantee at least 1 gem in tray if board has zero gems
    if (added === 0 && this._countBoardGems() === 0) {
      const piece = this.tray.find(Boolean);
      if (piece) {
        for (let r = 0; r < piece.rows; r++) {
          for (let c = 0; c < piece.cols; c++) {
            if (piece.matrix[r][c]) {
              piece.gemCell = { r, c };
              return;
            }
          }
        }
      }
    }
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
      if (!this._firstFrameRendered) {
        this._firstFrameRendered = true;
        this.sdk.markReady();
      }
      this._rafId = requestAnimationFrame(loop);
    };
    this._rafId = requestAnimationFrame(loop);
  }

  resize() {
    const rect = this.canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    this.viewW = rect.width;
    this.viewH = rect.height;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.round(this.viewW * this.dpr);
    this.canvas.height = Math.round(this.viewH * this.dpr);
    this.metrics = this._computeMetrics();
  }

  _computeMetrics() {
    const padX = 10;
    const maxBoardW = this.viewW - padX * 2;
    const maxBoardH = this.viewH * 0.70;
    const boardSize = Math.floor(Math.min(maxBoardW, maxBoardH));
    const boardX = Math.floor((this.viewW - boardSize) * 0.5);
    const boardY = Math.max(6, Math.floor((this.viewH * 0.72 - boardSize) * 0.5));

    const innerPad = Math.max(7, Math.round(boardSize * 0.025));
    const gap = Math.max(3, Math.round(boardSize * 0.012));
    const cellSize = (boardSize - innerPad * 2 - gap * (BOARD_SIZE - 1)) / BOARD_SIZE;

    const trayY = boardY + boardSize + Math.max(10, Math.round((this.viewH - (boardY + boardSize)) * 0.08));
    const trayH = Math.max(70, this.viewH - trayY - 6);
    const trayX = boardX;
    const trayW = boardSize;
    const slotW = trayW / 3;
    const trayCellSize = Math.min(cellSize * 0.56, (trayH - 16) / 5, (slotW - 14) / 5);

    return {
      boardX,
      boardY,
      boardSize,
      innerPad,
      gap,
      cellSize,
      cellStep: cellSize + gap,
      gridStartX: boardX + innerPad,
      gridStartY: boardY + innerPad,
      trayX,
      trayY,
      trayW,
      trayH,
      slotW,
      trayCellSize
    };
  }

  update(dt) {
    this._animTime += dt;

    if (this.displayedScore !== this.score) {
      const diff = this.score - this.displayedScore;
      if (Math.abs(diff) <= 0.45) {
        this.displayedScore = this.score;
      } else {
        this.displayedScore += diff * Math.min(1, dt * 14);
      }
      const rounded = Math.round(this.displayedScore);
      if (rounded !== this._lastEmittedDisplayedScore) {
        this._lastEmittedDisplayedScore = rounded;
        this.onScoreTick?.(rounded, this.bestScore);
      }
    }

    if (this.traySpawnAnim > 0) {
      this.traySpawnAnim = Math.max(0, this.traySpawnAnim - dt);
    }

    for (let r = 0; r < BOARD_SIZE; r++) {
      for (let c = 0; c < BOARD_SIZE; c++) {
        if (this.cellPopTimers[r][c] > 0) {
          this.cellPopTimers[r][c] = Math.max(0, this.cellPopTimers[r][c] - dt);
        }
      }
    }

    if (this.shakeTimer > 0) {
      this.shakeTimer = Math.max(0, this.shakeTimer - dt);
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 320 * dt;
      p.life -= dt;
      if (p.life <= 0) this.particles.splice(i, 1);
    }

    for (let i = this.popups.length - 1; i >= 0; i--) {
      const pop = this.popups[i];
      pop.y += pop.vy * dt;
      pop.life -= dt;
      if (pop.life <= 0) this.popups.splice(i, 1);
    }

    for (let i = this.lineFlashes.length - 1; i >= 0; i--) {
      this.lineFlashes[i].life -= dt;
      if (this.lineFlashes[i].life <= 0) this.lineFlashes.splice(i, 1);
    }

    if (this._saveTimer > 0) {
      this._saveTimer -= dt;
      if (this._saveTimer <= 0) {
        this._persist();
      }
    }
  }

  render() {
    const m = this.metrics;
    if (!m) return;
    const ctx = this.ctx;
    const theme = getTheme(this.activeThemeId);

    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.clearRect(0, 0, this.viewW, this.viewH);

    ctx.save();
    if (this.shakeTimer > 0) {
      const mag = 6 * Math.min(1, this.shakeTimer / 0.25);
      ctx.translate((Math.random() - 0.5) * mag * 2, (Math.random() - 0.5) * mag * 2);
    }

    // 1. Draw board container
    this._roundRect(ctx, m.boardX, m.boardY, m.boardSize, m.boardSize, 18);
    ctx.fillStyle = theme.boardBg;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = theme.boardBorder;
    ctx.stroke();

    // Determine predicted line clears during drag
    const preview = this._getDragClearPreview();
    const hasLinePreview = preview.rows.size > 0 || preview.cols.size > 0;
    const glowPulse = hasLinePreview ? 0.5 + 0.5 * Math.sin(this._animTime * 10) : 0;

    // 2. Draw 8x8 cells
    for (let r = 0; r < BOARD_SIZE; r++) {
      for (let c = 0; c < BOARD_SIZE; c++) {
        const cx = m.gridStartX + c * m.cellStep;
        const cy = m.gridStartY + r * m.cellStep;
        const cell = this.board[r][c];

        // Empty cell base
        this._roundRect(ctx, cx, cy, m.cellSize, m.cellSize, 6);
        ctx.fillStyle = theme.cellBg;
        ctx.fill();
        ctx.lineWidth = 1;
        ctx.strokeStyle = theme.cellBorder;
        ctx.stroke();

        // Filled cell with optional placement pop scale
        if (cell !== null) {
          const isClearHighlight = preview.rows.has(r) || preview.cols.has(c);
          const popRemaining = this.cellPopTimers[r][c];
          if (popRemaining > 0) {
            const prog = 1 - popRemaining / CELL_POP_DURATION;
            const scale = 1 + Math.sin(prog * Math.PI) * 0.14;
            const centerX = cx + m.cellSize * 0.5;
            const centerY = cy + m.cellSize * 0.5;
            ctx.save();
            ctx.translate(centerX, centerY);
            ctx.scale(scale, scale);
            this._drawBlock(
              ctx,
              -m.cellSize * 0.5,
              -m.cellSize * 0.5,
              m.cellSize,
              theme.blocks[cell.colorIdx % theme.blocks.length],
              cell.gem
            );
            ctx.restore();
          } else {
            this._drawBlock(
              ctx,
              cx,
              cy,
              m.cellSize,
              theme.blocks[cell.colorIdx % theme.blocks.length],
              cell.gem
            );
          }

          if (isClearHighlight) {
            const isCross = preview.rows.has(r) && preview.cols.has(c);
            ctx.save();
            this._roundRect(ctx, cx, cy, m.cellSize, m.cellSize, 6);
            ctx.fillStyle = isCross ? 'rgba(255, 255, 255, 0.35)' : theme.highlightLine;
            ctx.globalAlpha = 0.72 + 0.28 * glowPulse;
            ctx.fill();
            ctx.lineWidth = isCross ? 2.5 : 2;
            ctx.strokeStyle = isCross ? '#ffffff' : theme.highlightBorder;
            ctx.shadowColor = theme.highlightBorder;
            ctx.shadowBlur = 10 + 6 * glowPulse;
            ctx.stroke();
            ctx.restore();
          }
        }
      }
    }

    // 2.5 Pulsing line-clear glow strips along entire predicted rows/columns & intersections
    if (hasLinePreview) {
      const span = m.boardSize - m.innerPad * 2;
      ctx.save();
      ctx.shadowColor = theme.highlightBorder;
      ctx.shadowBlur = 12 + 8 * glowPulse;

      for (const r of preview.rows) {
        const y = m.gridStartY + r * m.cellStep;
        ctx.save();
        ctx.globalAlpha = 0.32 + 0.25 * glowPulse;
        ctx.fillStyle = theme.highlightLine;
        this._roundRect(ctx, m.gridStartX - 2, y - 2, span + 4, m.cellSize + 4, 8);
        ctx.fill();
        ctx.globalAlpha = 0.75 + 0.25 * glowPulse;
        ctx.lineWidth = 2.2;
        ctx.strokeStyle = theme.highlightBorder;
        ctx.stroke();
        ctx.restore();
      }

      for (const c of preview.cols) {
        const x = m.gridStartX + c * m.cellStep;
        ctx.save();
        ctx.globalAlpha = 0.32 + 0.25 * glowPulse;
        ctx.fillStyle = theme.highlightLine;
        this._roundRect(ctx, x - 2, m.gridStartY - 2, m.cellSize + 4, span + 4, 8);
        ctx.fill();
        ctx.globalAlpha = 0.75 + 0.25 * glowPulse;
        ctx.lineWidth = 2.2;
        ctx.strokeStyle = theme.highlightBorder;
        ctx.stroke();
        ctx.restore();
      }

      // Highlight intersecting cells where full row and column cross
      for (const r of preview.rows) {
        for (const c of preview.cols) {
          const ix = m.gridStartX + c * m.cellStep;
          const iy = m.gridStartY + r * m.cellStep;
          ctx.save();
          ctx.globalAlpha = 0.55 + 0.4 * glowPulse;
          ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
          this._roundRect(ctx, ix, iy, m.cellSize, m.cellSize, 6);
          ctx.fill();
          ctx.lineWidth = 2.5;
          ctx.strokeStyle = '#ffffff';
          ctx.stroke();
          ctx.restore();
        }
      }
      ctx.restore();
    }

    // 3. Ghost placement preview on board
    if (this.drag && this.drag.hoverTarget) {
      const { piece, hoverTarget } = this.drag;
      const { row: snapRow, col: snapCol } = hoverTarget;
      const palette = theme.blocks[piece.colorIdx % theme.blocks.length];
      ctx.save();
      for (let r = 0; r < piece.rows; r++) {
        for (let c = 0; c < piece.cols; c++) {
          if (!piece.matrix[r][c]) continue;
          const br = snapRow + r;
          const bc = snapCol + c;
          const gx = m.gridStartX + bc * m.cellStep;
          const gy = m.gridStartY + br * m.cellStep;
          const isGem = piece.gemCell && piece.gemCell.r === r && piece.gemCell.c === c;

          ctx.save();
          ctx.globalAlpha = 0.48;
          this._drawBlock(ctx, gx, gy, m.cellSize, palette, isGem);
          ctx.restore();

          if (preview.rows.has(br) || preview.cols.has(bc)) {
            ctx.save();
            ctx.globalAlpha = 0.8 + 0.2 * glowPulse;
            ctx.strokeStyle = theme.highlightBorder;
            ctx.lineWidth = 2;
            ctx.shadowColor = theme.highlightBorder;
            ctx.shadowBlur = 10;
            this._roundRect(ctx, gx, gy, m.cellSize, m.cellSize, 6);
            ctx.stroke();
            ctx.restore();
          }
        }
      }
      ctx.restore();
    }

    // 4. Tool (Bomb / Bolt) hover preview on board
    if ((this.playState === 'BOMB' || this.playState === 'BOLT') && this.toolHover) {
      const { row, col } = this.toolHover;
      ctx.save();
      for (let r = 0; r < BOARD_SIZE; r++) {
        for (let c = 0; c < BOARD_SIZE; c++) {
          const hit =
            this.playState === 'BOMB'
              ? Math.abs(r - row) <= 1 && Math.abs(c - col) <= 1
              : r === row || c === col;
          if (!hit) continue;
          const cx = m.gridStartX + c * m.cellStep;
          const cy = m.gridStartY + r * m.cellStep;
          this._roundRect(ctx, cx, cy, m.cellSize, m.cellSize, 6);
          ctx.fillStyle = this.playState === 'BOMB' ? 'rgba(244, 63, 94, 0.35)' : 'rgba(56, 189, 248, 0.35)';
          ctx.fill();
          ctx.lineWidth = 2;
          ctx.strokeStyle = this.playState === 'BOMB' ? '#fb7185' : '#38bdf8';
          ctx.stroke();
        }
      }
      ctx.restore();
    }

    // 5. Line clear flashes
    for (const f of this.lineFlashes) {
      const alpha = Math.max(0, f.life / f.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha * 0.75;
      ctx.fillStyle = f.color;
      if (f.type === 'row') {
        const y = m.gridStartY + f.index * m.cellStep;
        this._roundRect(ctx, m.gridStartX, y, m.boardSize - m.innerPad * 2, m.cellSize, 8);
        ctx.fill();
      } else {
        const x = m.gridStartX + f.index * m.cellStep;
        this._roundRect(ctx, x, m.gridStartY, m.cellSize, m.boardSize - m.innerPad * 2, 8);
        ctx.fill();
      }
      ctx.restore();
    }

    // 6. Tray area & 3 pieces
    this._roundRect(ctx, m.trayX, m.trayY, m.trayW, m.trayH, 16);
    ctx.fillStyle = theme.trayBg;
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = theme.trayBorder;
    ctx.stroke();

    const elapsedTray = TRAY_SPAWN_DURATION - this.traySpawnAnim;
    const c1 = 1.70158;
    const c3 = c1 + 1;

    for (let i = 0; i < 3; i++) {
      const piece = this.tray[i];
      if (!piece) continue;
      if (this.drag && this.drag.slotIdx === i) continue;

      const slotCenterX = m.trayX + m.slotW * (i + 0.5);
      const slotCenterY = m.trayY + m.trayH * 0.5;
      const pw = piece.cols * (m.trayCellSize + 2) - 2;
      const ph = piece.rows * (m.trayCellSize + 2) - 2;
      const startX = slotCenterX - pw * 0.5;
      const startY = slotCenterY - ph * 0.5;
      const palette = theme.blocks[piece.colorIdx % theme.blocks.length];

      let trayScale = 1;
      if (this.traySpawnAnim > 0) {
        const pSlot = Math.max(0, Math.min(1, (elapsedTray - i * 0.04) / (TRAY_SPAWN_DURATION - 0.08)));
        trayScale = pSlot <= 0 ? 0.01 : 1 + c3 * Math.pow(pSlot - 1, 3) + c1 * Math.pow(pSlot - 1, 2);
      }

      ctx.save();
      if (trayScale !== 1) {
        ctx.translate(slotCenterX, slotCenterY);
        ctx.scale(trayScale, trayScale);
        ctx.translate(-slotCenterX, -slotCenterY);
      }

      for (let r = 0; r < piece.rows; r++) {
        for (let c = 0; c < piece.cols; c++) {
          if (!piece.matrix[r][c]) continue;
          const isGem = piece.gemCell && piece.gemCell.r === r && piece.gemCell.c === c;
          this._drawBlock(
            ctx,
            startX + c * (m.trayCellSize + 2),
            startY + r * (m.trayCellSize + 2),
            m.trayCellSize,
            palette,
            isGem
          );
        }
      }
      ctx.restore();
    }

    // 7. Active dragged piece (at full board cell size)
    if (this.drag) {
      const { piece, x, y, touchOffsetY } = this.drag;
      const pw = piece.cols * m.cellStep - m.gap;
      const ph = piece.rows * m.cellStep - m.gap;
      const drawStartX = x - pw * 0.5;
      const drawStartY = y + touchOffsetY - ph * 0.5;
      const palette = theme.blocks[piece.colorIdx % theme.blocks.length];

      ctx.save();
      ctx.shadowColor = palette.glow;
      ctx.shadowBlur = 14;
      for (let r = 0; r < piece.rows; r++) {
        for (let c = 0; c < piece.cols; c++) {
          if (!piece.matrix[r][c]) continue;
          const isGem = piece.gemCell && piece.gemCell.r === r && piece.gemCell.c === c;
          this._drawBlock(
            ctx,
            drawStartX + c * m.cellStep,
            drawStartY + r * m.cellStep,
            m.cellSize,
            palette,
            isGem,
            1
          );
        }
      }
      ctx.restore();
    }

    // 7.5 First-move visual onboarding hint & live streak flame badge
    this._renderOnboardingHint(ctx, m, theme);
    this._renderStreakBadge(ctx, m);

    // 8. Particles
    for (const p of this.particles) {
      const alpha = Math.max(0, p.life / p.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      this._roundRect(ctx, p.x - p.size * 0.5, p.y - p.size * 0.5, p.size, p.size, 3);
      ctx.fill();
      ctx.restore();
    }

    // 9. Popups
    for (const pop of this.popups) {
      const alpha = Math.min(1, (pop.life / pop.maxLife) * 1.4);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = `900 ${pop.big ? 22 : 16}px "Segoe UI", system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.88)';
      ctx.strokeText(pop.text, pop.x, pop.y);
      ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, pop.x, pop.y);
      ctx.restore();
    }

    ctx.restore();
  }

  _drawBlock(ctx, x, y, size, palette, hasGem = false) {
    const r = Math.max(4, size * 0.16);
    this._roundRect(ctx, x, y, size, size, r);
    ctx.fillStyle = palette.base;
    ctx.fill();

    // Top bevel highlight
    ctx.save();
    ctx.clip();
    ctx.fillStyle = palette.light;
    ctx.globalAlpha = 0.35;
    ctx.fillRect(x, y, size, size * 0.28);

    // Bottom bevel shadow
    ctx.fillStyle = palette.dark;
    ctx.globalAlpha = 0.4;
    ctx.fillRect(x, y + size * 0.76, size, size * 0.24);
    ctx.restore();

    // Inner specular sheen
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.32)';
    ctx.lineWidth = 1.2;
    this._roundRect(ctx, x + 1, y + 1, size - 2, size - 2, Math.max(3, r - 1));
    ctx.stroke();
    ctx.restore();

    // Adventure crystal gem icon
    if (hasGem) {
      const cx = x + size * 0.5;
      const cy = y + size * 0.5;
      const d = size * 0.28;
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(cx, cy - d);
      ctx.lineTo(cx + d * 0.85, cy);
      ctx.lineTo(cx, cy + d);
      ctx.lineTo(cx - d * 0.85, cy);
      ctx.closePath();
      ctx.fillStyle = '#e0f2fe';
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = '#ffffff';
      ctx.stroke();
      ctx.restore();
    }
  }

  _roundRect(ctx, x, y, w, h, r) {
    const radius = Math.min(r, w * 0.5, h * 0.5);
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.arcTo(x + w, y, x + w, y + h, radius);
    ctx.arcTo(x + w, y + h, x, y + h, radius);
    ctx.arcTo(x, y + h, x, y, radius);
    ctx.arcTo(x, y, x + w, y, radius);
    ctx.closePath();
  }

  _getDragClearPreview() {
    const rows = new Set();
    const cols = new Set();
    const target = this.drag?.hoverTarget;
    if (!target) {
      return { rows, cols };
    }
    const { piece } = this.drag;
    const { row: snapRow, col: snapCol } = target;

    for (let r = 0; r < BOARD_SIZE; r++) {
      let full = true;
      for (let c = 0; c < BOARD_SIZE; c++) {
        const pieceCovers =
          r >= snapRow &&
          r < snapRow + piece.rows &&
          c >= snapCol &&
          c < snapCol + piece.cols &&
          piece.matrix[r - snapRow][c - snapCol];
        if (!pieceCovers && this.board[r][c] === null) {
          full = false;
          break;
        }
      }
      if (full) rows.add(r);
    }

    for (let c = 0; c < BOARD_SIZE; c++) {
      let full = true;
      for (let r = 0; r < BOARD_SIZE; r++) {
        const pieceCovers =
          r >= snapRow &&
          r < snapRow + piece.rows &&
          c >= snapCol &&
          c < snapCol + piece.cols &&
          piece.matrix[r - snapRow][c - snapCol];
        if (!pieceCovers && this.board[r][c] === null) {
          full = false;
          break;
        }
      }
      if (full) cols.add(c);
    }

    return { rows, cols };
  }

  _toCanvasCoords(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: clientX - rect.left,
      y: clientY - rect.top
    };
  }

  _boardCellFromPoint(x, y) {
    const m = this.metrics;
    if (!m) return null;
    if (
      x < m.gridStartX ||
      y < m.gridStartY ||
      x > m.gridStartX + m.cellStep * BOARD_SIZE ||
      y > m.gridStartY + m.cellStep * BOARD_SIZE
    ) {
      return null;
    }
    const col = Math.floor((x - m.gridStartX) / m.cellStep);
    const row = Math.floor((y - m.gridStartY) / m.cellStep);
    if (row < 0 || row >= BOARD_SIZE || col < 0 || col >= BOARD_SIZE) return null;
    return { row, col };
  }

  _updateDragSnap() {
    if (!this.drag || !this.metrics) return;
    const m = this.metrics;
    const { piece, x, y, touchOffsetY } = this.drag;
    const pw = piece.cols * m.cellStep - m.gap;
    const ph = piece.rows * m.cellStep - m.gap;
    const topLeftX = x - pw * 0.5;
    const topLeftY = y + touchOffsetY - ph * 0.5;

    const col = Math.round((topLeftX - m.gridStartX) / m.cellStep);
    const row = Math.round((topLeftY - m.gridStartY) / m.cellStep);

    if (canPlaceMatrix(this.board, piece.matrix, row, col)) {
      this.drag.snapRow = row;
      this.drag.snapCol = col;
      this.drag.hoverTarget = { row, col };
    } else {
      this.drag.snapRow = null;
      this.drag.snapCol = null;
      this.drag.hoverTarget = null;
    }
  }

  _bindInput() {
    this.canvas.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      this.audio.unlock();
      const { x, y } = this._toCanvasCoords(e.clientX, e.clientY);

      if (this.playState === 'BOMB' || this.playState === 'BOLT') {
        const hit = this._boardCellFromPoint(x, y);
        if (hit) {
          if (this.playState === 'BOMB') this._applyBomb(hit.row, hit.col);
          else this._applyBolt(hit.row, hit.col);
        }
        return;
      }

      if (this.playState !== 'PLAYING' || !this.metrics) return;
      const m = this.metrics;

      if (y >= m.trayY - 8 && y <= m.trayY + m.trayH + 8) {
        const slotIdx = Math.floor((x - m.trayX) / m.slotW);
        if (slotIdx >= 0 && slotIdx < 3 && this.tray[slotIdx]) {
          const piece = this.tray[slotIdx];
          this.drag = {
            slotIdx,
            piece,
            pointerId: e.pointerId,
            x,
            y,
            touchOffsetY: e.pointerType === 'touch'
              ? -Math.max(58, Math.round(m.cellSize * 1.45 + piece.rows * m.cellSize * 0.18))
              : 0,
            snapRow: null,
            snapCol: null,
            hoverTarget: null
          };
          this.canvas.classList.add('is-dragging');
          this.audio.playPickup();
          this._updateDragSnap();
          try {
            this.canvas.setPointerCapture(e.pointerId);
          } catch {
            // Ignore
          }
        }
      }
    });

    this.canvas.addEventListener('pointermove', (e) => {
      const { x, y } = this._toCanvasCoords(e.clientX, e.clientY);

      if (this.playState === 'BOMB' || this.playState === 'BOLT') {
        this.toolHover = this._boardCellFromPoint(x, y);
        return;
      }

      if (!this.drag || e.pointerId !== this.drag.pointerId) return;
      this.drag.x = x;
      this.drag.y = y;
      this._updateDragSnap();
    });

    const endDrag = (e) => {
      if (!this.drag || e.pointerId !== this.drag.pointerId) return;
      const current = this.drag;
      this.drag = null;
      this.canvas.classList.remove('is-dragging');

      if (current.snapRow !== null && current.snapCol !== null) {
        this._placePiece(current.slotIdx, current.piece, current.snapRow, current.snapCol);
      }
    };

    this.canvas.addEventListener('pointerup', endDrag);
    this.canvas.addEventListener('pointercancel', (e) => {
      if (this.drag && e.pointerId === this.drag.pointerId) {
        this.drag = null;
        this.canvas.classList.remove('is-dragging');
      }
    });
  }

  _placePiece(slotIdx, piece, startRow, startCol) {
    this.tray[slotIdx] = null;

    if (!this.onboardingDone) {
      this.onboardingDone = true;
      this._onboardingCache = null;
      this._persist();
    }

    for (let r = 0; r < piece.rows; r++) {
      for (let c = 0; c < piece.cols; c++) {
        if (!piece.matrix[r][c]) continue;
        const isGem = Boolean(piece.gemCell && piece.gemCell.r === r && piece.gemCell.c === c);
        this.board[startRow + r][startCol + c] = {
          colorIdx: piece.colorIdx,
          gem: isGem
        };
        this.cellPopTimers[startRow + r][startCol + c] = CELL_POP_DURATION;
      }
    }

    this.audio.playPlace();
    this._addScore(piece.cells);

    // Check full rows and columns
    const fullRows = [];
    const fullCols = [];

    for (let r = 0; r < BOARD_SIZE; r++) {
      if (this.board[r].every((cell) => cell !== null)) fullRows.push(r);
    }
    for (let c = 0; c < BOARD_SIZE; c++) {
      let full = true;
      for (let r = 0; r < BOARD_SIZE; r++) {
        if (this.board[r][c] === null) {
          full = false;
          break;
        }
      }
      if (full) fullCols.push(c);
    }

    const totalLines = fullRows.length + fullCols.length;
    if (totalLines > 0) {
      this.streak += 1;
      this.movesSinceClear = 0;
      const clearedCells = this._clearLines(fullRows, fullCols);
      const comboMult = 1 + (totalLines - 1) * 0.5;
      const streakMult = 1 + Math.min(this.streak - 1, 5) * 0.3;
      const bonus = Math.round((clearedCells * 2 + totalLines * 14) * comboMult * streakMult);
      this._addScore(bonus);
      this.audio.playClear(totalLines, this.streak);

      if (totalLines >= 2) this.shakeTimer = 0.22;

      const theme = getTheme(this.activeThemeId);
      const centerX = this.metrics.boardX + this.metrics.boardSize * 0.5;
      const centerY = this.metrics.boardY + this.metrics.boardSize * 0.45;
      let label = `+${bonus}`;
      if (totalLines >= 3) {
        label = `${t('amazingClear')} +${bonus}`;
      } else if (totalLines === 2) {
        label = `${t('combo')} x2! +${bonus}`;
      } else if (this.streak >= 2) {
        label = `${t('streak')} x${this.streak}! +${bonus}`;
      }
      this.popups.push({
        x: centerX,
        y: centerY,
        vy: -42,
        text: label,
        color: theme.popupColor,
        big: totalLines >= 2 || this.streak >= 2,
        life: 1.05,
        maxLife: 1.05
      });

      // Perfect Clear (+500) check when entire 8x8 board is empty
      const isPerfectClear = this.board.every((row) => row.every((c) => c === null));
      if (isPerfectClear) {
        this._addScore(500);
        this.shakeTimer = 0.36;
        this._spawnPerfectClearBurst();
        this.audio.playPerfectClear();
        this.popups.push({
          x: centerX,
          y: centerY - 30,
          vy: -38,
          text: t('perfectClear'),
          color: '#fde047',
          big: true,
          life: 1.45,
          maxLife: 1.45
        });
      }
    } else {
      this.movesSinceClear += 1;
      if (this.movesSinceClear >= 3) {
        this.streak = 0;
      }
    }

    if (this.gameType === 'ADVENTURE' && this.gemsCollected >= this.targetGems) {
      this._triggerLevelWin();
      return;
    }

    // Refill tray when all 3 slots are empty
    if (this.tray.every((p) => p === null)) {
      const colorCount = getTheme(this.activeThemeId).blocks.length;
      this.tray = generateTray(this.board, 3, colorCount);
      this._injectAdventureGemsInTray();
      this._triggerTraySpawn();
    }

    if (!this._hasAnyValidMove()) {
      this._triggerGameOver();
      return;
    }

    this._emitUI();
  }

  _clearLines(rows, cols) {
    const theme = getTheme(this.activeThemeId);
    const toClear = new Set();

    for (const r of rows) {
      this.lineFlashes.push({ type: 'row', index: r, color: theme.highlightBorder, life: 0.26, maxLife: 0.26 });
      for (let c = 0; c < BOARD_SIZE; c++) toClear.add(`${r},${c}`);
    }
    for (const c of cols) {
      this.lineFlashes.push({ type: 'col', index: c, color: theme.highlightBorder, life: 0.26, maxLife: 0.26 });
      for (let r = 0; r < BOARD_SIZE; r++) toClear.add(`${r},${c}`);
    }

    for (const key of toClear) {
      const [r, c] = key.split(',').map(Number);
      const cell = this.board[r][c];
      if (!cell) continue;
      if (cell.gem && this.gameType === 'ADVENTURE') {
        this.gemsCollected += 1;
      }
      this._spawnCellParticles(r, c, theme.blocks[cell.colorIdx % theme.blocks.length].base, 5);
      this.board[r][c] = null;
      this.cellPopTimers[r][c] = 0;
    }

    return toClear.size;
  }

  _spawnPerfectClearBurst() {
    if (!this.metrics) return;
    const m = this.metrics;
    const colors = ['#fde047', '#38bdf8', '#f43f5e', '#a855f7', '#22c55e', '#fb923c', '#ffffff'];
    const cx = m.boardX + m.boardSize * 0.5;
    const cy = m.boardY + m.boardSize * 0.5;

    for (let i = 0; i < 64; i++) {
      const angle = (Math.PI * 2 * i) / 64 + (Math.random() - 0.5) * 0.2;
      const speed = 110 + Math.random() * 210;
      this.particles.push({
        x: cx + (Math.random() - 0.5) * m.boardSize * 0.35,
        y: cy + (Math.random() - 0.5) * m.boardSize * 0.35,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 90,
        size: 6 + Math.random() * 6,
        color: colors[i % colors.length],
        life: 0.75 + Math.random() * 0.45,
        maxLife: 1.2
      });
    }
  }

  _renderStreakBadge(ctx, m) {
    if (this.streak < 1) return;

    const movesRemaining = Math.max(0, 3 - this.movesSinceClear);
    const label = `🔥 ×${this.streak}`;
    const pulse = 0.5 + 0.5 * Math.sin(this._animTime * 8);
    const urgent = movesRemaining === 1;

    ctx.save();
    ctx.font = '800 11px "Segoe UI", system-ui, sans-serif';
    const textW = ctx.measureText(label).width;
    const pipsW = 3 * 6 + 2 * 4;
    const pillW = Math.ceil(textW + 10 + pipsW + 16);
    const pillH = 20;
    const pillX = m.boardX + (m.boardSize - pillW) * 0.5;
    const pillY = Math.max(2, m.boardY - 10);

    ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
    ctx.shadowColor = urgent ? 'rgba(244, 63, 94, 0.7)' : 'rgba(251, 146, 60, 0.65)';
    ctx.shadowBlur = 10;
    this._roundRect(ctx, pillX, pillY, pillW, pillH, 999);
    ctx.fill();

    ctx.lineWidth = 1.6;
    ctx.strokeStyle = urgent ? `rgba(251, 113, 133, ${0.65 + 0.35 * pulse})` : '#fb923c';
    ctx.stroke();

    ctx.shadowBlur = 0;
    ctx.fillStyle = '#fde047';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, pillX + 9, pillY + pillH * 0.5 + 0.5);

    const pipStartX = pillX + 9 + textW + 10;
    const pipY = pillY + pillH * 0.5;
    for (let i = 0; i < 3; i++) {
      const active = i < movesRemaining;
      ctx.beginPath();
      ctx.arc(pipStartX + i * 10 + 3, pipY, 3, 0, Math.PI * 2);
      if (active) {
        ctx.fillStyle = urgent ? (pulse > 0.5 ? '#fb7185' : '#fde047') : '#fbbf24';
      } else {
        ctx.fillStyle = 'rgba(148, 163, 184, 0.3)';
      }
      ctx.fill();
    }
    ctx.restore();
  }

  _spawnCellParticles(row, col, color, count = 5) {
    if (!this.metrics) return;
    const m = this.metrics;
    const cx = m.gridStartX + col * m.cellStep + m.cellSize * 0.5;
    const cy = m.gridStartY + row * m.cellStep + m.cellSize * 0.5;

    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 60 + Math.random() * 140;
      this.particles.push({
        x: cx,
        y: cy,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 60,
        size: 5 + Math.random() * 5,
        color,
        life: 0.45 + Math.random() * 0.25,
        maxLife: 0.7
      });
    }
  }

  _hasAnyValidMove() {
    for (const piece of this.tray) {
      if (!piece) continue;
      if (canFitAnywhere(this.board, piece.matrix)) return true;
    }
    return false;
  }

  _addScore(points) {
    this.score += points;
    if (this.gameType === 'CLASSIC' && this.score > this.bestScore) {
      this.bestScore = this.score;
      this.newRecordReached = true;
    }
    if (this._saveTimer <= 0) {
      this._saveTimer = 2.0;
    }
  }

  _getSessionElapsedSec() {
    return (Date.now() - this._sessionStartedAt) / 1000;
  }

  _getOnboardingTarget() {
    if (this.onboardingDone || this.playState !== 'PLAYING' || this.drag || !this.metrics) {
      return null;
    }

    let slotIdx = -1;
    let piece = null;
    for (let i = 0; i < this.tray.length; i++) {
      if (this.tray[i]) {
        slotIdx = i;
        piece = this.tray[i];
        break;
      }
    }
    if (!piece) return null;

    if (
      this._onboardingCache &&
      this._onboardingCache.slotIdx === slotIdx &&
      this._onboardingCache.piece === piece &&
      canPlaceMatrix(this.board, piece.matrix, this._onboardingCache.row, this._onboardingCache.col)
    ) {
      return this._onboardingCache;
    }

    const idealR = (BOARD_SIZE - piece.rows) * 0.5;
    const idealC = (BOARD_SIZE - piece.cols) * 0.5;
    let best = null;
    let bestDist = Infinity;

    for (let r = 0; r <= BOARD_SIZE - piece.rows; r++) {
      for (let c = 0; c <= BOARD_SIZE - piece.cols; c++) {
        if (!canPlaceMatrix(this.board, piece.matrix, r, c)) continue;
        const dist = (r - idealR) ** 2 + (c - idealC) ** 2;
        if (dist < bestDist) {
          bestDist = dist;
          best = { slotIdx, piece, row: r, col: c };
        }
      }
    }

    this._onboardingCache = best;
    return best;
  }

  _renderOnboardingHint(ctx, m, theme) {
    const target = this._getOnboardingTarget();
    if (!target) return;

    const { slotIdx, piece, row, col } = target;
    const tNow = this._animTime;
    const pulse = 0.5 + 0.5 * Math.sin(tNow * 4.5);
    const palette = theme.blocks[piece.colorIdx % theme.blocks.length];

    // 1. Highlight source piece in tray
    const sx = m.trayX + m.slotW * (slotIdx + 0.5);
    const sy = m.trayY + m.trayH * 0.5;
    const tpw = piece.cols * (m.trayCellSize + 2) - 2;
    const tph = piece.rows * (m.trayCellSize + 2) - 2;

    ctx.save();
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2;
    ctx.globalAlpha = 0.45 + 0.45 * pulse;
    ctx.shadowColor = '#38bdf8';
    ctx.shadowBlur = 10;
    this._roundRect(ctx, sx - tpw * 0.5 - 7, sy - tph * 0.5 - 7, tpw + 14, tph + 14, 10);
    ctx.stroke();
    ctx.restore();

    // 2. Animated glowing ghost preview on target 8x8 cells
    ctx.save();
    for (let r = 0; r < piece.rows; r++) {
      for (let c = 0; c < piece.cols; c++) {
        if (!piece.matrix[r][c]) continue;
        const gx = m.gridStartX + (col + c) * m.cellStep;
        const gy = m.gridStartY + (row + r) * m.cellStep;
        const isGem = piece.gemCell && piece.gemCell.r === r && piece.gemCell.c === c;

        ctx.save();
        ctx.globalAlpha = 0.3 + 0.25 * pulse;
        this._drawBlock(ctx, gx, gy, m.cellSize, palette, isGem);
        ctx.restore();

        ctx.save();
        ctx.globalAlpha = 0.65 + 0.35 * pulse;
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 2.2;
        ctx.shadowColor = '#fde047';
        ctx.shadowBlur = 10;
        this._roundRect(ctx, gx + 1, gy + 1, m.cellSize - 2, m.cellSize - 2, 6);
        ctx.stroke();
        ctx.restore();
      }
    }
    ctx.restore();

    // 3. Pulsing drag arrow from tray slot to target cells
    const startX = sx;
    const startY = sy - tph * 0.5 - 8;
    const destX = m.gridStartX + (col + piece.cols * 0.5) * m.cellStep - m.gap * 0.5;
    const destY = m.gridStartY + (row + piece.rows * 0.5) * m.cellStep - m.gap * 0.5;

    ctx.save();
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.globalAlpha = 0.72 + 0.22 * pulse;
    ctx.shadowColor = '#fde047';
    ctx.shadowBlur = 8;
    ctx.setLineDash([7, 6]);
    ctx.lineDashOffset = -tNow * 42;
    ctx.beginPath();
    ctx.moveTo(startX, startY);
    ctx.lineTo(destX, destY + 6);
    ctx.stroke();
    ctx.setLineDash([]);

    // Arrowhead
    const angle = Math.atan2(destY + 6 - startY, destX - startX);
    const headLen = 10;
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.moveTo(destX, destY + 6);
    ctx.lineTo(destX - headLen * Math.cos(angle - Math.PI / 6), destY + 6 - headLen * Math.sin(angle - Math.PI / 6));
    ctx.lineTo(destX - headLen * Math.cos(angle + Math.PI / 6), destY + 6 - headLen * Math.sin(angle + Math.PI / 6));
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // 4. Animated dragging hand indicator
    const cycle = (tNow % 1.7) / 1.7;
    let hx = startX;
    let hy = sy + 6;
    let handAlpha = 1;
    let ringScale = 0;

    if (cycle < 0.72) {
      const p = cycle / 0.72;
      const ease = p * p * (3 - 2 * p);
      hx = startX + (destX - startX) * ease;
      hy = sy + 6 + (destY + 10 - (sy + 6)) * ease;
    } else if (cycle < 0.9) {
      hx = destX;
      hy = destY + 10;
      ringScale = (cycle - 0.72) / 0.18;
    } else {
      hx = destX;
      hy = destY + 10;
      handAlpha = Math.max(0, 1 - (cycle - 0.9) / 0.1);
    }

    ctx.save();
    ctx.globalAlpha = handAlpha;
    if (ringScale > 0) {
      ctx.beginPath();
      ctx.arc(hx, hy - 6, 8 + ringScale * 14, 0, Math.PI * 2);
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2.5;
      ctx.globalAlpha = (1 - ringScale) * 0.85;
      ctx.stroke();
      ctx.globalAlpha = handAlpha;
    }
    ctx.font = '24px "Segoe UI Emoji", "Apple Color Emoji", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
    ctx.shadowBlur = 6;
    ctx.fillText('👆', hx + 4, hy + 8);
    ctx.restore();

    // 5. Concise RU/EN/TR tip pill (positioned away from ghost target)
    const tipText = t('onboardingTip');
    const fontSize = Math.max(11, Math.min(13, Math.round(m.boardSize * 0.036)));
    ctx.save();
    ctx.font = `800 ${fontSize}px "Segoe UI", system-ui, sans-serif`;
    const textW = ctx.measureText(tipText).width;
    const pillW = Math.min(m.boardSize - 20, textW + 24);
    const pillH = fontSize + 14;
    const pillX = m.boardX + (m.boardSize - pillW) * 0.5;
    const pillY = row >= 2
      ? m.gridStartY + 6
      : m.gridStartY + m.boardSize - m.innerPad * 2 - pillH - 6;

    ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
    this._roundRect(ctx, pillX, pillY, pillW, pillH, 999);
    ctx.fill();
    ctx.lineWidth = 1.8;
    ctx.strokeStyle = '#38bdf8';
    ctx.stroke();

    ctx.fillStyle = '#f8fafc';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(tipText, pillX + pillW * 0.5, pillY + pillH * 0.5 + 0.5, pillW - 14);
    ctx.restore();
  }

  getDailyStatus() {
    const today = getTodayDateKey();
    if (!this.dailyLastClaimDate) {
      return { ready: true, nextIndex: 0, claimedMask: Array(DAILY_REWARDS.length).fill(false) };
    }
    const diff = getDayDiff(this.dailyLastClaimDate, today);
    if (diff === 0) {
      const claimedMask = DAILY_REWARDS.map((_, i) => i <= this.dailyStreak);
      return { ready: false, nextIndex: this.dailyStreak, claimedMask };
    }
    if (diff === 1) {
      const nextIndex = (this.dailyStreak + 1) % DAILY_REWARDS.length;
      const claimedMask = DAILY_REWARDS.map((_, i) => nextIndex > 0 && i < nextIndex);
      return { ready: true, nextIndex, claimedMask };
    }
    return { ready: true, nextIndex: 0, claimedMask: Array(DAILY_REWARDS.length).fill(false) };
  }

  async claimDailyReward({ doubled = false } = {}) {
    const status = this.getDailyStatus();
    if (!status.ready) {
      return { ok: false, reason: 'already_claimed' };
    }

    if (doubled) {
      this.pauseForOverlay();
      this.sdk.gameplayStop();
      let granted = false;
      const ok = await this.sdk.showRewardedVideo({
        onOpen: () => {
          this.audio.setPaused(true);
          this.sdk.gameplayStop();
        },
        onRewarded: () => {
          granted = true;
        },
        onClose: () => {
          if (!document.hidden && !this.sdk._adBusy) {
            this.audio.setPaused(false);
          }
        }
      });
      if (!ok && !granted) {
        return { ok: false, reason: 'ad_cancelled' };
      }
    }

    const reward = DAILY_REWARDS[status.nextIndex];
    const mult = doubled ? 2 : 1;

    this.boosters.bomb += reward.bomb * mult;
    this.boosters.bolt += reward.bolt * mult;
    this.boosters.reroll += reward.reroll * mult;

    if (reward.score > 0) {
      const scoreBonus = reward.score * mult;
      const onEndScreen =
        this.prevStateBeforePause === 'GAME_OVER' ||
        this.prevStateBeforePause === 'LEVEL_WIN' ||
        this.playState === 'GAME_OVER' ||
        this.playState === 'LEVEL_WIN';
      if (onEndScreen) {
        this.pendingScoreBonus += scoreBonus;
      } else {
        this._addScore(scoreBonus);
        if (this.metrics) {
          this.popups.push({
            x: this.metrics.boardX + this.metrics.boardSize * 0.5,
            y: this.metrics.boardY + this.metrics.boardSize * 0.38,
            vy: -40,
            text: `+${scoreBonus} ⭐`,
            color: getTheme(this.activeThemeId).popupColor,
            big: true,
            life: 1.2,
            maxLife: 1.2
          });
        }
      }
    }

    this.dailyLastClaimDate = getTodayDateKey();
    this.dailyStreak = status.nextIndex;
    this.audio.playWin();
    this._persist();
    this._emitUI();
    return { ok: true, reward, mult };
  }

  _applyProductGrant(productId) {
    if (productId === 'no_ads') {
      this.noAds = true;
      this.sdk.noAds = true;
    } else if (productId === 'all_themes') {
      this.allThemesOwned = true;
      this.unlockedThemes = THEME_LIST.map((th) => th.id);
    } else if (productId === 'boosters_pack') {
      this.boosters.bomb += 5;
      this.boosters.bolt += 5;
      this.boosters.reroll += 5;
    }
  }

  async purchaseProduct(productId) {
    this.pauseForOverlay();
    this.sdk.gameplayStop();
    this.audio.setPaused(true);

    const res = await this.sdk.purchase(productId, {
      onGrant: async () => {
        this._applyProductGrant(productId);
        await this._persist();
      }
    });

    if (!document.hidden && !this.sdk._adBusy) {
      this.audio.setPaused(false);
    }

    if (res.ok) {
      this.audio.playWin();
      this._emitUI();
    }
    return res;
  }

  async _handleGameOverPrompts() {
    if (!this.reviewPrompted && (this.newRecordReached || this.gameOverCount >= 3)) {
      this.reviewPrompted = true;
      this._persist();
      await this.sdk.tryRequestReview();
      return;
    }
    if (!this.shortcutPrompted && this._getSessionElapsedSec() >= 120) {
      this.shortcutPrompted = true;
      this._persist();
      await this.sdk.tryShowShortcut();
    }
  }

  _triggerGameOver() {
    if (this.playState === 'GAME_OVER') return;
    this.playState = 'GAME_OVER';
    this.drag = null;
    this.toolHover = null;
    this.displayedScore = this.score;
    this._lastEmittedDisplayedScore = this.score;
    this.gameOverCount += 1;
    this.audio.playGameOver();
    this.sdk.gameplayStop();
    this._persist();
    if (this.gameType === 'CLASSIC') {
      this.sdk.submitScore(this.bestScore);
    }
    this._emitUI();
    this._handleGameOverPrompts();
  }

  _triggerLevelWin() {
    this.playState = 'LEVEL_WIN';
    this.drag = null;
    this.toolHover = null;
    this.audio.playWin();
    this.sdk.gameplayStop();
    this.adventureLevel += 1;
    this._persist();
    this._emitUI();
  }

  async toggleMode() {
    this.audio.playClick();
    if (this.gameType === 'CLASSIC') {
      this._initAdventure(this.adventureLevel);
    } else {
      this._initClassic();
    }
    this.sdk.gameplayStart();
    this._emitUI();
  }

  async restart({ showAd = true } = {}) {
    if (showAd && this.score > 100) {
      this.pauseForOverlay();
      this.sdk.gameplayStop();
      await this.sdk.showInterstitial({
        onOpen: () => {
          this.audio.setPaused(true);
          this.sdk.gameplayStop();
        },
        onClose: () => {
          if (!document.hidden && !this.sdk._adBusy) {
            this.audio.setPaused(false);
          }
        }
      });
    }

    if (!this.shortcutPrompted && this._getSessionElapsedSec() >= 120) {
      this.shortcutPrompted = true;
      this._persist();
      await this.sdk.tryShowShortcut();
    }

    this.particles = [];
    this.popups = [];
    this.lineFlashes = [];
    if (this.gameType === 'ADVENTURE') {
      this._initAdventure(this.adventureLevel);
    } else {
      this._initClassic();
    }
    this.sdk.gameplayStart();
    this._emitUI();
  }

  async nextLevel({ bonusBomb = false } = {}) {
    if (bonusBomb) {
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
        onClose: () => {
          if (!document.hidden && !this.sdk._adBusy) {
            this.audio.setPaused(false);
          }
        }
      });
      if (ok || granted) {
        this.boosters.bomb += 1;
        this._persist();
      }
    } else {
      this.pauseForOverlay();
      this.sdk.gameplayStop();
      await this.sdk.showInterstitial({
        onOpen: () => {
          this.audio.setPaused(true);
          this.sdk.gameplayStop();
        },
        onClose: () => {
          if (!document.hidden && !this.sdk._adBusy) {
            this.audio.setPaused(false);
          }
        }
      });
    }

    this._initAdventure(this.adventureLevel);
    this.sdk.gameplayStart();
    this._emitUI();
  }

  async reviveWithAd() {
    if (this.playState !== 'GAME_OVER' || this.hasUsedRevive) return;
    this.pauseForOverlay();
    this.sdk.gameplayStop();

    let rewarded = false;
    const ok = await this.sdk.showRewarded({
      onOpen: () => {
        this.audio.setPaused(true);
        this.sdk.gameplayStop();
      },
      onRewarded: () => {
        rewarded = true;
      },
      onClose: () => {
        if (!document.hidden && !this.sdk._adBusy) {
          this.audio.setPaused(false);
        }
      }
    });

    if (!ok && !rewarded) {
      this.playState = 'GAME_OVER';
      this._emitUI();
      return;
    }

    this.hasUsedRevive = true;
    const theme = getTheme(this.activeThemeId);
    for (let r = 2; r <= 5; r++) {
      for (let c = 2; c <= 5; c++) {
        const cell = this.board[r][c];
        if (cell) {
          if (cell.gem && this.gameType === 'ADVENTURE') this.gemsCollected += 1;
          this._spawnCellParticles(r, c, theme.blocks[cell.colorIdx % theme.blocks.length].base, 6);
          this.board[r][c] = null;
        }
      }
    }

    const colorCount = theme.blocks.length;
    this.tray = generateSafeTray(this.board, 3, colorCount);
    this._injectAdventureGemsInTray();
    this._resetCellPopTimers();
    this._triggerTraySpawn();
    this.audio.playReroll();
    this.playState = 'PLAYING';
    this.sdk.gameplayStart();
    this._emitUI();
  }

  async activateBomb() {
    if (this.playState === 'BOMB') {
      this.cancelTool();
      return;
    }
    if (this.playState !== 'PLAYING' && this.playState !== 'BOLT') return;

    if (this.boosters.bomb <= 0) {
      const ok = await this._watchBoosterAd();
      if (!ok) return;
      this.boosters.bomb += 1;
      this._persist();
    }

    this.playState = 'BOMB';
    this.toolHover = null;
    this.audio.playClick();
    this._emitUI();
  }

  async activateBolt() {
    if (this.playState === 'BOLT') {
      this.cancelTool();
      return;
    }
    if (this.playState !== 'PLAYING' && this.playState !== 'BOMB') return;

    if (this.boosters.bolt <= 0) {
      const ok = await this._watchBoosterAd();
      if (!ok) return;
      this.boosters.bolt += 1;
      this._persist();
    }

    this.playState = 'BOLT';
    this.toolHover = null;
    this.audio.playClick();
    this._emitUI();
  }

  cancelTool() {
    if (this.playState !== 'BOMB' && this.playState !== 'BOLT') return;
    this.playState = 'PLAYING';
    this.toolHover = null;
    this.audio.playClick();
    this._emitUI();
  }

  async activateReroll() {
    if (this.playState !== 'PLAYING') return;

    if (this.boosters.reroll <= 0) {
      const ok = await this._watchBoosterAd();
      if (!ok) return;
      this.boosters.reroll += 1;
    }

    this.boosters.reroll -= 1;
    this._onboardingCache = null;
    const colorCount = getTheme(this.activeThemeId).blocks.length;
    const remainingSlots = this.tray.filter(Boolean).length || 3;
    const fresh = generateSafeTray(this.board, remainingSlots, colorCount);
    let idx = 0;
    for (let i = 0; i < 3; i++) {
      if (this.tray[i] !== null && idx < fresh.length) {
        this.tray[i] = fresh[idx++];
      }
    }
    this._injectAdventureGemsInTray();
    this._triggerTraySpawn();
    this.audio.playReroll();
    this._persist();
    this._emitUI();
  }

  _applyBomb(centerRow, centerCol) {
    const theme = getTheme(this.activeThemeId);
    let removed = 0;
    for (let r = centerRow - 1; r <= centerRow + 1; r++) {
      for (let c = centerCol - 1; c <= centerCol + 1; c++) {
        if (r < 0 || r >= BOARD_SIZE || c < 0 || c >= BOARD_SIZE) continue;
        const cell = this.board[r][c];
        if (cell) {
          if (cell.gem && this.gameType === 'ADVENTURE') this.gemsCollected += 1;
          this._spawnCellParticles(r, c, theme.blocks[cell.colorIdx % theme.blocks.length].base, 7);
          this.board[r][c] = null;
          removed++;
        } else {
          this._spawnCellParticles(r, c, '#fb7185', 2);
        }
      }
    }

    this.boosters.bomb = Math.max(0, this.boosters.bomb - 1);
    this.playState = 'PLAYING';
    this.toolHover = null;
    this.shakeTimer = 0.24;
    this.audio.playBomb();
    if (removed > 0) this._addScore(removed * 8);
    this._persist();

    if (this.gameType === 'ADVENTURE' && this.gemsCollected >= this.targetGems) {
      this._triggerLevelWin();
      return;
    }
    this._emitUI();
  }

  _applyBolt(row, col) {
    const theme = getTheme(this.activeThemeId);
    this.lineFlashes.push({ type: 'row', index: row, color: '#38bdf8', life: 0.3, maxLife: 0.3 });
    this.lineFlashes.push({ type: 'col', index: col, color: '#38bdf8', life: 0.3, maxLife: 0.3 });

    let removed = 0;
    for (let i = 0; i < BOARD_SIZE; i++) {
      const cells = [
        [row, i],
        [i, col]
      ];
      for (const [r, c] of cells) {
        const cell = this.board[r][c];
        if (cell) {
          if (cell.gem && this.gameType === 'ADVENTURE') this.gemsCollected += 1;
          this._spawnCellParticles(r, c, theme.blocks[cell.colorIdx % theme.blocks.length].base, 6);
          this.board[r][c] = null;
          removed++;
        }
      }
    }

    this.boosters.bolt = Math.max(0, this.boosters.bolt - 1);
    this.playState = 'PLAYING';
    this.toolHover = null;
    this.shakeTimer = 0.2;
    this.audio.playBolt();
    if (removed > 0) this._addScore(removed * 8);
    this._persist();

    if (this.gameType === 'ADVENTURE' && this.gemsCollected >= this.targetGems) {
      this._triggerLevelWin();
      return;
    }
    this._emitUI();
  }

  async selectOrUnlockTheme(themeId) {
    if (this.unlockedThemes.includes(themeId)) {
      this.activeThemeId = themeId;
      document.body.dataset.theme = themeId;
      this.audio.playClick();
      this._persist();
      this._emitUI();
      return true;
    }

    const wasPaused = this.playState === 'PAUSED';
    if (!wasPaused) {
      this.pauseForOverlay();
    }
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
      onClose: () => {
        if (!document.hidden && !this.sdk._adBusy) {
          this.audio.setPaused(false);
        }
      }
    });
    if (!wasPaused) {
      this.resumeFromOverlay();
      if (this.playState === 'PLAYING' || this.playState === 'BOMB' || this.playState === 'BOLT') {
        this.sdk.gameplayStart();
      }
    }

    if (ok || granted) {
      this.unlockedThemes.push(themeId);
      this.activeThemeId = themeId;
      document.body.dataset.theme = themeId;
      this.audio.playWin();
      this._persist();
      this._emitUI();
      return true;
    }
    return false;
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
      onClose: () => {
        if (!document.hidden && !this.sdk._adBusy) {
          this.audio.setPaused(false);
        }
      }
    });

    this.resumeFromOverlay();
    if (this.playState === 'PLAYING' || this.playState === 'BOMB' || this.playState === 'BOLT') {
      this.sdk.gameplayStart();
    }
    return Boolean(ok || granted);
  }

  pauseForOverlay() {
    if (this.playState !== 'PAUSED') {
      this.prevStateBeforePause = this.playState;
      this.playState = 'PAUSED';
    }
    this.drag = null;
  }

  resumeFromOverlay() {
    if (this.playState === 'PAUSED') {
      this.playState = this.prevStateBeforePause === 'PAUSED' ? 'PLAYING' : this.prevStateBeforePause;
    }
  }

  _persist() {
    return this.sdk.saveData({
      bestScore: this.bestScore,
      adventureLevel: this.adventureLevel,
      unlockedThemes: this.unlockedThemes,
      activeTheme: this.activeThemeId,
      lang: document.documentElement.lang || 'ru',
      muted: this.audio.muted,
      noAds: this.noAds,
      allThemesOwned: this.allThemesOwned,
      boosters: this.boosters,
      dailyLastClaimDate: this.dailyLastClaimDate,
      dailyStreak: this.dailyStreak,
      onboardingDone: this.onboardingDone,
      reviewPrompted: this.reviewPrompted,
      shortcutPrompted: this.shortcutPrompted,
      gameOverCount: this.gameOverCount
    });
  }

  _emitUI() {
    this.onStateChange?.({
      gameType: this.gameType,
      playState: this.playState,
      score: this.score,
      displayedScore: Math.round(this.displayedScore),
      bestScore: this.bestScore,
      adventureLevel: this.adventureLevel,
      gemsCollected: this.gemsCollected,
      targetGems: this.targetGems,
      boosters: { ...this.boosters },
      hasUsedRevive: this.hasUsedRevive,
      newRecordReached: this.newRecordReached,
      activeThemeId: this.activeThemeId,
      unlockedThemes: [...this.unlockedThemes],
      noAds: this.noAds,
      allThemesOwned: this.allThemesOwned,
      onboardingDone: this.onboardingDone,
      dailyStatus: this.getDailyStatus(),
      dailyLastClaimDate: this.dailyLastClaimDate,
      dailyStreak: this.dailyStreak
    });
  }
}
