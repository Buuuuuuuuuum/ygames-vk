import { FRUITS } from './fruits.js';
import {
  CANVAS_W,
  CANVAS_H,
  JAR_LEFT,
  JAR_RIGHT,
  JAR_TOP,
  JAR_BOTTOM,
  DANGER_Y,
  DROP_Y
} from './physics.js';

export class GameRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.particles = [];
    this.rings = [];
    this.popups = [];
    this.dpr = 1;
    this.resize();
  }

  resize() {
    this.dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    this.canvas.width = Math.round(CANVAS_W * this.dpr);
    this.canvas.height = Math.round(CANVAS_H * this.dpr);
  }

  resetEffects() {
    this.particles = [];
    this.rings = [];
    this.popups = [];
  }

  spawnBurst(x, y, color, count = 14, big = false) {
    this.rings.push({
      x,
      y,
      radius: big ? 20 : 10,
      maxRadius: big ? 115 : 55,
      alpha: 0.9,
      color
    });

    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const speed = (big ? 190 : 120) + Math.random() * (big ? 230 : 140);
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 40,
        size: (big ? 5 : 3.5) + Math.random() * 4.5,
        color,
        life: 0,
        maxLife: 0.42 + Math.random() * 0.28,
        sparkle: i % 3 === 0
      });
    }
  }

  spawnPopup(x, y, text, color = '#ffffff', big = false) {
    this.popups.push({
      x: Math.max(54, Math.min(CANVAS_W - 54, x)),
      y: Math.max(70, y),
      text,
      color,
      big,
      life: 0,
      maxLife: big ? 1.05 : 0.8
    });
  }

  updateEffects(dt) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.particles.splice(i, 1);
        continue;
      }
      p.vy += 480 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }

    for (let i = this.rings.length - 1; i >= 0; i--) {
      const r = this.rings[i];
      r.radius += (r.maxRadius - r.radius) * Math.min(1, dt * 11);
      r.alpha -= dt * 2.3;
      if (r.alpha <= 0) {
        this.rings.splice(i, 1);
      }
    }

    for (let i = this.popups.length - 1; i >= 0; i--) {
      const pop = this.popups[i];
      pop.life += dt;
      pop.y -= 42 * dt;
      if (pop.life >= pop.maxLife) {
        this.popups.splice(i, 1);
      }
    }
  }

  render(state) {
    const ctx = this.ctx;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);

    ctx.save();
    if (state.shakeTimer > 0) {
      const mag = state.shakeTimer * 16;
      const sx = Math.sin(performance.now() * 0.09) * mag;
      const sy = Math.cos(performance.now() * 0.11) * (mag * 0.5);
      ctx.translate(sx, sy);
    }

    this._drawStageBackdrop(ctx);
    this._drawJarBack(ctx);
    this._drawDangerLine(ctx, state.dangerProgress);

    if (state.canDrop && state.mode === 'PLAYING') {
      this._drawAimAndHeld(ctx, state.aimX, state.currentTier, state.dropTargetY);
    }

    // Fruits inside jar
    for (let i = 0; i < state.fruits.length; i++) {
      const f = state.fruits[i];
      const isHammerTarget = state.mode === 'HAMMER';
      const isHovered = isHammerTarget && state.hoveredFruit === f;
      drawFruitGraphic(
        ctx,
        f.tier,
        f.x,
        f.y,
        f.radius,
        f.angle,
        f.scaleAnim,
        f.blinkTimer < 0,
        isHammerTarget,
        isHovered
      );
    }

    this._drawJarFront(ctx);
    this._drawEffects(ctx);

    ctx.restore();
  }

  _drawStageBackdrop(ctx) {
    const grad = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
    grad.addColorStop(0, 'rgba(255, 252, 245, 0.72)');
    grad.addColorStop(1, 'rgba(255, 224, 184, 0.72)');
    ctx.fillStyle = grad;
    roundRect(ctx, 0, 0, CANVAS_W, CANVAS_H, 20);
    ctx.fill();

    // Soft wooden table under jar
    ctx.fillStyle = '#e7b17a';
    ctx.fillRect(0, JAR_BOTTOM + 6, CANVAS_W, CANVAS_H - JAR_BOTTOM);
    ctx.fillStyle = '#d39356';
    ctx.fillRect(0, JAR_BOTTOM + 6, CANVAS_W, 4);
  }

  _drawJarBack(ctx) {
    const jW = JAR_RIGHT - JAR_LEFT;
    const jH = JAR_BOTTOM - JAR_TOP;

    // Shadow behind jar
    ctx.save();
    ctx.fillStyle = 'rgba(130, 62, 18, 0.12)';
    roundRect(ctx, JAR_LEFT - 4, JAR_BOTTOM - 8, jW + 8, 22, 11);
    ctx.fill();

    // Glass interior
    const glassGrad = ctx.createLinearGradient(JAR_LEFT, JAR_TOP, JAR_RIGHT, JAR_BOTTOM);
    glassGrad.addColorStop(0, 'rgba(255, 255, 255, 0.56)');
    glassGrad.addColorStop(0.5, 'rgba(255, 248, 238, 0.36)');
    glassGrad.addColorStop(1, 'rgba(255, 235, 210, 0.55)');

    ctx.fillStyle = glassGrad;
    ctx.beginPath();
    ctx.moveTo(JAR_LEFT, JAR_TOP);
    ctx.lineTo(JAR_LEFT, JAR_BOTTOM - 18);
    ctx.quadraticCurveTo(JAR_LEFT, JAR_BOTTOM, JAR_LEFT + 18, JAR_BOTTOM);
    ctx.lineTo(JAR_RIGHT - 18, JAR_BOTTOM);
    ctx.quadraticCurveTo(JAR_RIGHT, JAR_BOTTOM, JAR_RIGHT, JAR_BOTTOM - 18);
    ctx.lineTo(JAR_RIGHT, JAR_TOP);
    ctx.closePath();
    ctx.fill();

    // Subtle vertical glass sheen
    ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.fillRect(JAR_LEFT + 10, JAR_TOP + 12, 10, jH - 36);
    ctx.fillRect(JAR_RIGHT - 18, JAR_TOP + 18, 5, jH - 42);
    ctx.restore();
  }

  _drawDangerLine(ctx, dangerProgress) {
    const isWarning = dangerProgress > 0.15;
    const pulse = isWarning ? 0.55 + 0.45 * Math.sin(performance.now() * 0.018) : 0.4;

    ctx.save();
    ctx.setLineDash([8, 7]);
    ctx.lineWidth = isWarning ? 3 : 2;
    ctx.strokeStyle = isWarning
      ? `rgba(239, 68, 68, ${pulse})`
      : 'rgba(217, 119, 6, 0.35)';
    ctx.beginPath();
    ctx.moveTo(JAR_LEFT + 8, DANGER_Y);
    ctx.lineTo(JAR_RIGHT - 8, DANGER_Y);
    ctx.stroke();
    ctx.setLineDash([]);

    if (isWarning) {
      // Warning fill bar above danger line
      const barW = 120;
      const barH = 8;
      const bx = (CANVAS_W - barW) * 0.5;
      const by = DANGER_Y - 16;

      ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
      roundRect(ctx, bx - 2, by - 2, barW + 4, barH + 4, 6);
      ctx.fill();

      ctx.fillStyle = '#ef4444';
      roundRect(ctx, bx, by, barW * dangerProgress, barH, 4);
      ctx.fill();
    }
    ctx.restore();
  }

  _drawAimAndHeld(ctx, aimX, tier, dropTargetY) {
    const def = FRUITS[tier];
    const bob = Math.sin(performance.now() * 0.006) * 2.2;
    const fy = DROP_Y + bob;

    // Guide drop line
    ctx.save();
    const grad = ctx.createLinearGradient(aimX, fy + def.radius, aimX, dropTargetY);
    grad.addColorStop(0, 'rgba(217, 119, 6, 0.45)');
    grad.addColorStop(1, 'rgba(217, 119, 6, 0.08)');
    ctx.strokeStyle = grad;
    ctx.lineWidth = 2.5;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.moveTo(aimX, fy + def.radius + 2);
    ctx.lineTo(aimX, dropTargetY);
    ctx.stroke();
    ctx.setLineDash([]);

    // Ghost landing dot
    ctx.fillStyle = 'rgba(249, 115, 22, 0.25)';
    ctx.beginPath();
    ctx.arc(aimX, dropTargetY, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Held fruit
    drawFruitGraphic(ctx, tier, aimX, fy, def.radius, 0, 1, false, false, false);
  }

  _drawJarFront(ctx) {
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Outer glass wall stroke
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.92)';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(JAR_LEFT, JAR_TOP);
    ctx.lineTo(JAR_LEFT, JAR_BOTTOM - 18);
    ctx.quadraticCurveTo(JAR_LEFT, JAR_BOTTOM, JAR_LEFT + 18, JAR_BOTTOM);
    ctx.lineTo(JAR_RIGHT - 18, JAR_BOTTOM);
    ctx.quadraticCurveTo(JAR_RIGHT, JAR_BOTTOM, JAR_RIGHT, JAR_BOTTOM - 18);
    ctx.lineTo(JAR_RIGHT, JAR_TOP);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(217, 119, 6, 0.42)';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Top jar rim lips
    ctx.fillStyle = '#fffaf0';
    ctx.strokeStyle = 'rgba(217, 119, 6, 0.45)';
    ctx.lineWidth = 2;
    roundRect(ctx, JAR_LEFT - 8, JAR_TOP - 6, 16, 12, 6);
    ctx.fill();
    ctx.stroke();

    roundRect(ctx, JAR_RIGHT - 8, JAR_TOP - 6, 16, 12, 6);
    ctx.fill();
    ctx.stroke();

    ctx.restore();
  }

  _drawEffects(ctx) {
    // Expanding rings
    for (let i = 0; i < this.rings.length; i++) {
      const r = this.rings[i];
      ctx.save();
      ctx.globalAlpha = Math.max(0, r.alpha);
      ctx.strokeStyle = r.color;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Particles
    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      const alpha = 1 - p.life / p.maxLife;
      ctx.save();
      ctx.globalAlpha = Math.max(0, alpha);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * alpha, 0, Math.PI * 2);
      ctx.fill();
      if (p.sparkle) {
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * 0.45 * alpha, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Floating score / combo popups
    for (let i = 0; i < this.popups.length; i++) {
      const pop = this.popups[i];
      const progress = pop.life / pop.maxLife;
      const alpha = progress < 0.7 ? 1 : 1 - (progress - 0.7) / 0.3;
      ctx.save();
      ctx.globalAlpha = Math.max(0, alpha);
      ctx.font = pop.big ? '900 22px system-ui, sans-serif' : '800 17px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(74, 37, 17, 0.85)';
      ctx.strokeText(pop.text, pop.x, pop.y);
      ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, pop.x, pop.y);
      ctx.restore();
    }
  }
}

export function drawFruitGraphic(
  ctx,
  tier,
  x,
  y,
  radius,
  angle = 0,
  scale = 1,
  isBlinking = false,
  highlightRing = false,
  isHovered = false
) {
  const def = FRUITS[tier];
  if (!def) return;

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(scale, scale);

  // Soft radial body gradient
  const grad = ctx.createRadialGradient(
    -radius * 0.3,
    -radius * 0.32,
    radius * 0.12,
    0,
    0,
    radius
  );
  grad.addColorStop(0, def.innerColor);
  grad.addColorStop(0.7, def.bodyColor);
  grad.addColorStop(1, shadeColor(def.bodyColor, -22));

  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.fill();

  // Crisp subtle border
  ctx.lineWidth = Math.max(1.5, radius * 0.05);
  ctx.strokeStyle = 'rgba(74, 37, 17, 0.25)';
  ctx.stroke();

  // Decor inside clipped circle
  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, radius - 0.5, 0, Math.PI * 2);
  ctx.clip();
  _drawDecorInside(ctx, def, radius);
  ctx.restore();

  // Top decorations (stem, leaf, crown)
  _drawTopDecor(ctx, def, radius);

  // Glossy specular shine
  ctx.fillStyle = 'rgba(255, 255, 255, 0.42)';
  ctx.beginPath();
  ctx.ellipse(-radius * 0.34, -radius * 0.36, radius * 0.24, radius * 0.13, -0.55, 0, Math.PI * 2);
  ctx.fill();

  // Expressive kawaii face (for radius >= 12)
  if (radius >= 12) {
    _drawFace(ctx, def, radius, isBlinking);
  }

  // Hammer mode target reticle
  if (highlightRing) {
    const pulse = 1 + 0.06 * Math.sin(performance.now() * 0.012);
    ctx.strokeStyle = isHovered ? '#fde047' : 'rgba(244, 63, 94, 0.78)';
    ctx.lineWidth = isHovered ? 3.5 : 2;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.arc(0, 0, (radius + 3) * pulse, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  ctx.restore();
}

function _drawDecorInside(ctx, def, r) {
  switch (def.decorType) {
    case 'seeds': {
      ctx.fillStyle = 'rgba(254, 240, 138, 0.85)';
      const pts = [
        [-0.45, -0.1], [0.45, -0.05], [-0.55, 0.3], [0.52, 0.28], [0, 0.65]
      ];
      for (const [px, py] of pts) {
        ctx.beginPath();
        ctx.ellipse(px * r, py * r, r * 0.06, r * 0.09, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'kiwi': {
      ctx.fillStyle = '#d9f99d';
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.42, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#365314';
      for (let i = 0; i < 8; i++) {
        const a = (Math.PI * 2 * i) / 8;
        ctx.beginPath();
        ctx.arc(Math.cos(a) * r * 0.56, Math.sin(a) * r * 0.56, r * 0.045, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'orange': {
      ctx.fillStyle = 'rgba(194, 65, 12, 0.22)';
      for (let i = 0; i < 6; i++) {
        const a = (Math.PI * 2 * i) / 6 + 0.3;
        ctx.beginPath();
        ctx.arc(Math.cos(a) * r * 0.68, Math.sin(a) * r * 0.68, r * 0.04, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'coconut': {
      ctx.fillStyle = '#451a03';
      ctx.beginPath();
      ctx.arc(-r * 0.25, -r * 0.55, r * 0.075, 0, Math.PI * 2);
      ctx.arc(0, -r * 0.62, r * 0.075, 0, Math.PI * 2);
      ctx.arc(r * 0.25, -r * 0.55, r * 0.075, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'melon': {
      ctx.strokeStyle = 'rgba(254, 249, 195, 0.55)';
      ctx.lineWidth = r * 0.05;
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath();
        ctx.arc(i * r * 0.35, 0, r * 0.9, -Math.PI * 0.45, Math.PI * 0.45);
        ctx.stroke();
      }
      break;
    }
    case 'watermelon': {
      ctx.strokeStyle = '#064e3b';
      ctx.lineWidth = r * 0.13;
      ctx.lineCap = 'round';
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath();
        const xOff = i * r * 0.34;
        ctx.moveTo(xOff, -r);
        ctx.quadraticCurveTo(xOff + (i % 2 === 0 ? 10 : -10), 0, xOff, r);
        ctx.stroke();
      }
      break;
    }
    default:
      break;
  }
}

function _drawTopDecor(ctx, def, r) {
  if (def.decorType === 'watermelon') {
    // Little golden crown for the king fruit!
    ctx.save();
    ctx.translate(0, -r * 0.88);
    ctx.fillStyle = '#facc15';
    ctx.strokeStyle = '#b45309';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-r * 0.24, r * 0.05);
    ctx.lineTo(-r * 0.28, -r * 0.2);
    ctx.lineTo(-r * 0.1, -r * 0.08);
    ctx.lineTo(0, -r * 0.26);
    ctx.lineTo(r * 0.1, -r * 0.08);
    ctx.lineTo(r * 0.28, -r * 0.2);
    ctx.lineTo(r * 0.24, r * 0.05);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (
    def.decorType === 'stem' ||
    def.decorType === 'apple' ||
    def.decorType === 'orange' ||
    def.decorType === 'peach' ||
    def.decorType === 'seeds'
  ) {
    // Stem
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = Math.max(2, r * 0.09);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.84);
    ctx.quadraticCurveTo(r * 0.08, -r * 1.12, r * 0.18, -r * 1.18);
    ctx.stroke();

    // Green leaf
    ctx.fillStyle = def.accentColor;
    ctx.beginPath();
    ctx.ellipse(r * 0.24, -r * 0.96, r * 0.22, r * 0.11, -0.45, 0, Math.PI * 2);
    ctx.fill();
  }
}

function _drawFace(ctx, def, r, isBlinking) {
  const eyeX = r * 0.28;
  const eyeY = -r * 0.02;
  const eyeR = Math.max(1.8, r * 0.095);

  // Rosy cheeks
  ctx.fillStyle = 'rgba(255, 130, 150, 0.55)';
  ctx.beginPath();
  ctx.ellipse(-r * 0.44, r * 0.14, r * 0.13, r * 0.075, 0, 0, Math.PI * 2);
  ctx.ellipse(r * 0.44, r * 0.14, r * 0.13, r * 0.075, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#3b1c0a';
  ctx.strokeStyle = '#3b1c0a';
  ctx.lineWidth = Math.max(1.4, r * 0.055);
  ctx.lineCap = 'round';

  // Eyes
  const drawEye = (cx, wink = false) => {
    if (isBlinking || wink) {
      ctx.beginPath();
      ctx.arc(cx, eyeY + eyeR * 0.2, eyeR * 0.95, Math.PI * 1.1, Math.PI * 1.9);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(cx, eyeY, eyeR, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(cx - eyeR * 0.28, eyeY - eyeR * 0.28, eyeR * 0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#3b1c0a';
    }
  };

  drawEye(-eyeX, false);
  drawEye(eyeX, def.faceType === 'wink');

  // Mouth
  ctx.beginPath();
  if (def.faceType === 'happy' || def.faceType === 'king') {
    ctx.arc(0, r * 0.15, r * 0.16, 0.1 * Math.PI, 0.9 * Math.PI);
  } else if (def.faceType === 'cool') {
    ctx.moveTo(-r * 0.13, r * 0.18);
    ctx.quadraticCurveTo(0, r * 0.25, r * 0.15, r * 0.14);
  } else {
    ctx.arc(0, r * 0.13, r * 0.12, 0.15 * Math.PI, 0.85 * Math.PI);
  }
  ctx.stroke();
}

function roundRect(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function shadeColor(hex, percent) {
  const num = parseInt(hex.replace('#', ''), 16);
  const amt = Math.round(2.55 * percent);
  const R = Math.max(0, Math.min(255, (num >> 16) + amt));
  const G = Math.max(0, Math.min(255, ((num >> 8) & 0x00ff) + amt));
  const B = Math.max(0, Math.min(255, (num & 0x0000ff) + amt));
  return `#${((1 << 24) + (R << 16) + (G << 8) + B).toString(16).slice(1)}`;
}
