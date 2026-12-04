import {
  generateDailyLevel,
  generateLevel,
  isTileBlocked,
  safeShuffleRemaining
} from './levels.js';
import { getTheme } from './themes.js';

const DOCK_CAPACITY = 7;
const RESERVE_CAPACITY = 3;
const COMBO_WINDOW_SEC = 3.6;

function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

function easeOutCubic(x) {
  return 1 - Math.pow(1 - x, 3);
}

function easeOutBack(x) {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
}

function roundedRectPath(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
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

function drawTileIcon(ctx, symbol, cx, cy, size) {
  const r = size * 0.41;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  switch (symbol) {
    case 'sakura': {
      for (let i = 0; i < 5; i++) {
        ctx.save();
        ctx.rotate((i * Math.PI * 2) / 5 - Math.PI / 2);
        const grad = ctx.createRadialGradient(0, -r * 0.35, r * 0.05, 0, -r * 0.45, r * 0.65);
        grad.addColorStop(0, '#fbcfe8');
        grad.addColorStop(0.55, '#f472b6');
        grad.addColorStop(1, '#db2777');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.bezierCurveTo(-r * 0.42, -r * 0.32, -r * 0.42, -r * 0.85, -r * 0.1, -r * 0.92);
        ctx.lineTo(0, -r * 0.76);
        ctx.lineTo(r * 0.1, -r * 0.92);
        ctx.bezierCurveTo(r * 0.42, -r * 0.85, r * 0.42, -r * 0.32, 0, 0);
        ctx.fill();
        ctx.strokeStyle = 'rgba(157, 23, 77, 0.35)';
        ctx.lineWidth = Math.max(1, r * 0.06);
        ctx.stroke();
        ctx.restore();
      }
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f59e0b';
      for (let i = 0; i < 5; i++) {
        const a = (i * Math.PI * 2) / 5;
        ctx.beginPath();
        ctx.arc(Math.cos(a) * r * 0.25, Math.sin(a) * r * 0.25, r * 0.06, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'cherry': {
      // Stems
      ctx.strokeStyle = '#15803d';
      ctx.lineWidth = Math.max(1.8, r * 0.11);
      ctx.beginPath();
      ctx.moveTo(-r * 0.38, r * 0.15);
      ctx.quadraticCurveTo(-r * 0.25, -r * 0.55, r * 0.08, -r * 0.86);
      ctx.moveTo(r * 0.38, r * 0.22);
      ctx.quadraticCurveTo(r * 0.28, -r * 0.45, r * 0.08, -r * 0.86);
      ctx.stroke();

      // Leaf
      ctx.fillStyle = '#22c55e';
      ctx.beginPath();
      ctx.moveTo(r * 0.08, -r * 0.84);
      ctx.quadraticCurveTo(r * 0.58, -r * 0.98, r * 0.62, -r * 0.55);
      ctx.quadraticCurveTo(r * 0.24, -r * 0.5, r * 0.08, -r * 0.84);
      ctx.fill();

      // Two berries
      const berries = [
        { x: -r * 0.38, y: r * 0.34, rad: r * 0.38 },
        { x: r * 0.36, y: r * 0.42, rad: r * 0.36 }
      ];
      for (const b of berries) {
        const g = ctx.createRadialGradient(b.x - b.rad * 0.3, b.y - b.rad * 0.3, b.rad * 0.1, b.x, b.y, b.rad);
        g.addColorStop(0, '#fb7185');
        g.addColorStop(0.45, '#e11d48');
        g.addColorStop(1, '#881337');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.rad, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.68)';
        ctx.beginPath();
        ctx.ellipse(b.x - b.rad * 0.32, b.y - b.rad * 0.32, b.rad * 0.24, b.rad * 0.14, -0.6, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'star': {
      const grad = ctx.createLinearGradient(0, -r, 0, r);
      grad.addColorStop(0, '#fef08a');
      grad.addColorStop(0.55, '#facc15');
      grad.addColorStop(1, '#d97706');
      ctx.fillStyle = grad;
      ctx.strokeStyle = '#b45309';
      ctx.lineWidth = Math.max(1.5, r * 0.09);
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const rad = i % 2 === 0 ? r * 0.95 : r * 0.44;
        const a = (i * Math.PI) / 5 - Math.PI / 2;
        const px = Math.cos(a) * rad;
        const py = Math.sin(a) * rad;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      ctx.beginPath();
      ctx.arc(-r * 0.15, -r * 0.25, r * 0.14, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'moon': {
      const grad = ctx.createLinearGradient(-r, -r, r, r);
      grad.addColorStop(0, '#fef08a');
      grad.addColorStop(0.55, '#fbbf24');
      grad.addColorStop(1, '#d97706');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(-r * 0.08, 0, r * 0.84, 0.35 * Math.PI, 1.65 * Math.PI, false);
      ctx.arc(r * 0.36, -r * 0.06, r * 0.66, 1.5 * Math.PI, 0.5 * Math.PI, true);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#b45309';
      ctx.lineWidth = Math.max(1.3, r * 0.08);
      ctx.stroke();

      // Sparkle star
      ctx.fillStyle = '#38bdf8';
      const sx = r * 0.45;
      const sy = -r * 0.38;
      const sr = r * 0.25;
      ctx.beginPath();
      ctx.moveTo(sx, sy - sr);
      ctx.quadraticCurveTo(sx, sy, sx + sr, sy);
      ctx.quadraticCurveTo(sx, sy, sx, sy + sr);
      ctx.quadraticCurveTo(sx, sy, sx - sr, sy);
      ctx.quadraticCurveTo(sx, sy, sx, sy - sr);
      ctx.fill();
      break;
    }

    case 'gem': {
      const grad = ctx.createLinearGradient(-r * 0.8, -r * 0.7, r * 0.8, r * 0.9);
      grad.addColorStop(0, '#a5f3fc');
      grad.addColorStop(0.45, '#06b6d4');
      grad.addColorStop(1, '#1d4ed8');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(-r * 0.52, -r * 0.66);
      ctx.lineTo(r * 0.52, -r * 0.66);
      ctx.lineTo(r * 0.92, -r * 0.14);
      ctx.lineTo(0, r * 0.88);
      ctx.lineTo(-r * 0.92, -r * 0.14);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#075985';
      ctx.lineWidth = Math.max(1.3, r * 0.08);
      ctx.stroke();

      // Facets
      ctx.fillStyle = 'rgba(255,255,255,0.42)';
      ctx.beginPath();
      ctx.moveTo(-r * 0.34, -r * 0.66);
      ctx.lineTo(r * 0.34, -r * 0.66);
      ctx.lineTo(r * 0.48, -r * 0.14);
      ctx.lineTo(-r * 0.48, -r * 0.14);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = 'rgba(255,255,255,0.5)';
      ctx.lineWidth = Math.max(1, r * 0.06);
      ctx.beginPath();
      ctx.moveTo(-r * 0.92, -r * 0.14);
      ctx.lineTo(r * 0.92, -r * 0.14);
      ctx.moveTo(-r * 0.48, -r * 0.14);
      ctx.lineTo(0, r * 0.88);
      ctx.lineTo(r * 0.48, -r * 0.14);
      ctx.stroke();
      break;
    }

    case 'potion': {
      // Cork
      ctx.fillStyle = '#b45309';
      roundedRectPath(ctx, -r * 0.22, -r * 0.92, r * 0.44, r * 0.26, r * 0.08);
      ctx.fill();

      // Neck & body outline
      const grad = ctx.createRadialGradient(-r * 0.2, r * 0.1, r * 0.08, 0, r * 0.24, r * 0.72);
      grad.addColorStop(0, '#e879f9');
      grad.addColorStop(0.5, '#9333ea');
      grad.addColorStop(1, '#581c87');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(-r * 0.24, -r * 0.68);
      ctx.lineTo(r * 0.24, -r * 0.68);
      ctx.lineTo(r * 0.24, -r * 0.34);
      ctx.bezierCurveTo(r * 0.78, -r * 0.14, r * 0.78, r * 0.84, 0, r * 0.88);
      ctx.bezierCurveTo(-r * 0.78, r * 0.84, -r * 0.78, -r * 0.14, -r * 0.24, -r * 0.34);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#3b0764';
      ctx.lineWidth = Math.max(1.3, r * 0.08);
      ctx.stroke();

      // Glass rim & shine
      ctx.fillStyle = 'rgba(255,255,255,0.65)';
      ctx.beginPath();
      ctx.ellipse(-r * 0.26, r * 0.15, r * 0.12, r * 0.24, -0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f5d0fe';
      ctx.beginPath();
      ctx.arc(r * 0.16, r * 0.4, r * 0.09, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'coin': {
      const grad = ctx.createRadialGradient(-r * 0.25, -r * 0.25, r * 0.1, 0, 0, r * 0.88);
      grad.addColorStop(0, '#fef08a');
      grad.addColorStop(0.55, '#f59e0b');
      grad.addColorStop(1, '#b45309');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.86, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#92400e';
      ctx.lineWidth = Math.max(1.5, r * 0.09);
      ctx.stroke();

      // Inner embossed ring
      ctx.strokeStyle = 'rgba(254, 240, 138, 0.78)';
      ctx.lineWidth = Math.max(1.2, r * 0.07);
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.64, 0, Math.PI * 2);
      ctx.stroke();

      // Classic square hole
      ctx.fillStyle = '#78350f';
      const hole = r * 0.46;
      roundedRectPath(ctx, -hole / 2, -hole / 2, hole, hole, r * 0.06);
      ctx.fill();
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = Math.max(1, r * 0.05);
      ctx.stroke();
      break;
    }

    case 'leaf': {
      ctx.save();
      ctx.rotate(-0.35);
      const grad = ctx.createLinearGradient(-r * 0.6, -r * 0.8, r * 0.6, r * 0.8);
      grad.addColorStop(0, '#86efac');
      grad.addColorStop(0.5, '#10b981');
      grad.addColorStop(1, '#047857');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.92);
      ctx.bezierCurveTo(r * 0.72, -r * 0.42, r * 0.72, r * 0.48, 0, r * 0.72);
      ctx.bezierCurveTo(-r * 0.72, r * 0.48, -r * 0.72, -r * 0.42, 0, -r * 0.92);
      ctx.fill();
      ctx.strokeStyle = '#065f46';
      ctx.lineWidth = Math.max(1.3, r * 0.08);
      ctx.stroke();

      ctx.strokeStyle = '#d1fae5';
      ctx.lineWidth = Math.max(1.3, r * 0.08);
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.68);
      ctx.lineTo(0, r * 0.94);
      ctx.moveTo(0, -r * 0.25);
      ctx.lineTo(-r * 0.28, -r * 0.44);
      ctx.moveTo(0, -r * 0.15);
      ctx.lineTo(r * 0.28, -r * 0.34);
      ctx.moveTo(0, r * 0.15);
      ctx.lineTo(-r * 0.3, -r * 0.04);
      ctx.moveTo(0, r * 0.24);
      ctx.lineTo(r * 0.3, r * 0.05);
      ctx.stroke();
      ctx.restore();
      break;
    }

    case 'sun': {
      ctx.fillStyle = '#fb923c';
      for (let i = 0; i < 8; i++) {
        ctx.save();
        ctx.rotate((i * Math.PI) / 4);
        ctx.beginPath();
        ctx.moveTo(-r * 0.16, -r * 0.52);
        ctx.lineTo(0, -r * 0.96);
        ctx.lineTo(r * 0.16, -r * 0.52);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
      const grad = ctx.createRadialGradient(-r * 0.15, -r * 0.15, r * 0.08, 0, 0, r * 0.56);
      grad.addColorStop(0, '#fef08a');
      grad.addColorStop(0.55, '#f97316');
      grad.addColorStop(1, '#c2410c');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.54, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#9a3412';
      ctx.lineWidth = Math.max(1.2, r * 0.07);
      ctx.stroke();
      break;
    }

    case 'crown': {
      const grad = ctx.createLinearGradient(0, -r * 0.7, 0, r * 0.7);
      grad.addColorStop(0, '#fef08a');
      grad.addColorStop(0.55, '#fbbf24');
      grad.addColorStop(1, '#b45309');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(-r * 0.78, r * 0.56);
      ctx.lineTo(-r * 0.86, -r * 0.34);
      ctx.lineTo(-r * 0.36, r * 0.06);
      ctx.lineTo(0, -r * 0.66);
      ctx.lineTo(r * 0.36, r * 0.06);
      ctx.lineTo(r * 0.86, -r * 0.34);
      ctx.lineTo(r * 0.78, r * 0.56);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#92400e';
      ctx.lineWidth = Math.max(1.4, r * 0.08);
      ctx.stroke();

      // Base band + jewels
      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.arc(0, r * 0.28, r * 0.14, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0ea5e9';
      ctx.beginPath();
      ctx.arc(-r * 0.44, r * 0.32, r * 0.1, 0, Math.PI * 2);
      ctx.arc(r * 0.44, r * 0.32, r * 0.1, 0, Math.PI * 2);
      ctx.fill();

      // Tip pearls
      ctx.fillStyle = '#fef9c3';
      for (const [px, py] of [[-r * 0.86, -r * 0.4], [0, -r * 0.72], [r * 0.86, -r * 0.4]]) {
        ctx.beginPath();
        ctx.arc(px, py, r * 0.1, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'strawberry': {
      const grad = ctx.createRadialGradient(-r * 0.2, -r * 0.1, r * 0.08, 0, r * 0.1, r * 0.86);
      grad.addColorStop(0, '#fb7185');
      grad.addColorStop(0.45, '#ef4444');
      grad.addColorStop(1, '#991b1b');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(0, r * 0.9);
      ctx.bezierCurveTo(r * 0.84, r * 0.45, r * 0.82, -r * 0.48, 0, -r * 0.52);
      ctx.bezierCurveTo(-r * 0.82, -r * 0.48, -r * 0.84, r * 0.45, 0, r * 0.9);
      ctx.fill();
      ctx.strokeStyle = '#7f1d1d';
      ctx.lineWidth = Math.max(1.2, r * 0.07);
      ctx.stroke();

      // Calyx leaves
      ctx.fillStyle = '#22c55e';
      ctx.beginPath();
      ctx.moveTo(-r * 0.48, -r * 0.44);
      ctx.quadraticCurveTo(-r * 0.2, -r * 0.84, 0, -r * 0.62);
      ctx.quadraticCurveTo(r * 0.2, -r * 0.84, r * 0.48, -r * 0.44);
      ctx.quadraticCurveTo(0, -r * 0.28, -r * 0.48, -r * 0.44);
      ctx.fill();

      // Seeds
      ctx.fillStyle = '#fde047';
      const seeds = [
        [-r * 0.28, -r * 0.1], [r * 0.28, -r * 0.1],
        [0, r * 0.14], [-r * 0.24, r * 0.34],
        [r * 0.24, r * 0.34], [0, r * 0.56]
      ];
      for (const [sx, sy] of seeds) {
        ctx.beginPath();
        ctx.ellipse(sx, sy, r * 0.055, r * 0.085, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'shell': {
      const grad = ctx.createLinearGradient(0, -r * 0.8, 0, r * 0.8);
      grad.addColorStop(0, '#fed7aa');
      grad.addColorStop(0.55, '#fb7185');
      grad.addColorStop(1, '#e11d48');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(-r * 0.26, r * 0.72);
      ctx.lineTo(-r * 0.88, 0);
      ctx.bezierCurveTo(-r * 0.82, -r * 0.82, r * 0.82, -r * 0.82, r * 0.88, 0);
      ctx.lineTo(r * 0.26, r * 0.72);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#9f1239';
      ctx.lineWidth = Math.max(1.2, r * 0.075);
      ctx.stroke();

      // Ridges
      ctx.strokeStyle = 'rgba(255, 241, 242, 0.75)';
      ctx.lineWidth = Math.max(1, r * 0.06);
      for (const tx of [-0.52, -0.26, 0, 0.26, 0.52]) {
        ctx.beginPath();
        ctx.moveTo(0, r * 0.62);
        ctx.lineTo(tx * r, -r * 0.52);
        ctx.stroke();
      }

      // Base pearl
      ctx.fillStyle = '#fffbeb';
      ctx.beginPath();
      ctx.arc(0, r * 0.58, r * 0.16, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'lantern': {
      // Tassel & top hook
      ctx.strokeStyle = '#d97706';
      ctx.lineWidth = Math.max(1.5, r * 0.09);
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.92);
      ctx.lineTo(0, -r * 0.66);
      ctx.moveTo(0, r * 0.62);
      ctx.lineTo(0, r * 0.94);
      ctx.stroke();

      // Body
      const grad = ctx.createRadialGradient(0, -r * 0.05, r * 0.08, 0, 0, r * 0.72);
      grad.addColorStop(0, '#fde047');
      grad.addColorStop(0.45, '#f43f5e');
      grad.addColorStop(1, '#9f1239');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 0.66, r * 0.58, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#881337';
      ctx.lineWidth = Math.max(1.2, r * 0.075);
      ctx.stroke();

      // Gold caps
      ctx.fillStyle = '#fbbf24';
      roundedRectPath(ctx, -r * 0.34, -r * 0.68, r * 0.68, r * 0.16, r * 0.06);
      ctx.fill();
      roundedRectPath(ctx, -r * 0.34, r * 0.52, r * 0.68, r * 0.16, r * 0.06);
      ctx.fill();

      // Rib lines
      ctx.strokeStyle = 'rgba(253, 224, 71, 0.55)';
      ctx.lineWidth = Math.max(1, r * 0.055);
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 0.3, r * 0.56, 0, 0, Math.PI * 2);
      ctx.stroke();
      break;
    }

    case 'butterfly': {
      const grad = ctx.createLinearGradient(-r, -r, r, r);
      grad.addColorStop(0, '#38bdf8');
      grad.addColorStop(0.5, '#6366f1');
      grad.addColorStop(1, '#a855f7');
      ctx.fillStyle = grad;

      // Left & right wings
      for (const side of [-1, 1]) {
        ctx.save();
        ctx.scale(side, 1);
        ctx.beginPath();
        ctx.moveTo(r * 0.08, -r * 0.12);
        ctx.bezierCurveTo(r * 0.96, -r * 0.96, r * 1.04, -r * 0.02, r * 0.16, r * 0.14);
        ctx.bezierCurveTo(r * 0.86, r * 0.24, r * 0.72, r * 0.9, r * 0.08, r * 0.42);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#312e81';
        ctx.lineWidth = Math.max(1.1, r * 0.07);
        ctx.stroke();

        ctx.fillStyle = '#fde047';
        ctx.beginPath();
        ctx.arc(r * 0.48, -r * 0.28, r * 0.14, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        ctx.fillStyle = grad;
      }

      // Body & antennae
      ctx.fillStyle = '#1e1b4b';
      roundedRectPath(ctx, -r * 0.09, -r * 0.42, r * 0.18, r * 0.88, r * 0.09);
      ctx.fill();
      ctx.strokeStyle = '#1e1b4b';
      ctx.lineWidth = Math.max(1.2, r * 0.065);
      ctx.beginPath();
      ctx.moveTo(-r * 0.04, -r * 0.4);
      ctx.quadraticCurveTo(-r * 0.24, -r * 0.74, -r * 0.38, -r * 0.68);
      ctx.moveTo(r * 0.04, -r * 0.4);
      ctx.quadraticCurveTo(r * 0.24, -r * 0.74, r * 0.38, -r * 0.68);
      ctx.stroke();
      break;
    }

    case 'clover':
    default: {
      // Stem
      ctx.strokeStyle = '#15803d';
      ctx.lineWidth = Math.max(1.6, r * 0.1);
      ctx.beginPath();
      ctx.moveTo(0, r * 0.2);
      ctx.quadraticCurveTo(r * 0.08, r * 0.68, r * 0.36, r * 0.9);
      ctx.stroke();

      for (let i = 0; i < 4; i++) {
        ctx.save();
        ctx.rotate((i * Math.PI) / 2 + Math.PI / 4);
        const grad = ctx.createRadialGradient(0, -r * 0.36, r * 0.05, 0, -r * 0.42, r * 0.56);
        grad.addColorStop(0, '#86efac');
        grad.addColorStop(0.55, '#22c55e');
        grad.addColorStop(1, '#15803d');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.bezierCurveTo(-r * 0.44, -r * 0.24, -r * 0.44, -r * 0.84, -r * 0.06, -r * 0.78);
        ctx.lineTo(0, -r * 0.64);
        ctx.lineTo(r * 0.06, -r * 0.78);
        ctx.bezierCurveTo(r * 0.44, -r * 0.84, r * 0.44, -r * 0.24, 0, 0);
        ctx.fill();
        ctx.strokeStyle = '#166534';
        ctx.lineWidth = Math.max(1, r * 0.06);
        ctx.stroke();
        ctx.restore();
      }
      break;
    }
  }

  ctx.restore();
}

export class TileMatchGame {
  constructor(canvas, { audio, onHudChange, onLevelWin, onLevelLose, onFirstPick, getLabel } = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.audio = audio;
    this.onHudChange = onHudChange;
    this.onLevelWin = onLevelWin;
    this.onLevelLose = onLevelLose;
    this.onFirstPick = onFirstPick;
    this.getLabel = getLabel || ((k) => k);

    this.level = 1;
    this.isDailyMode = false;
    this.dailyDate = '';
    this.themeId = 'sakura';
    this.showOnboarding = false;
    this.paused = false;

    this.boardTiles = [];
    this.boardBounds = { minCol: 0, maxCol: 3, minRow: 0, maxRow: 2, maxZ: 1 };
    this.dockTiles = [];
    this.reserveSlots = [null, null, null];
    this.undoStack = [];

    this.moves = 0;
    this.comboCount = 1;
    this.comboTimer = 0;
    this.levelScore = 0;
    this.levelWon = false;
    this.levelLost = false;
    this._winTimer = 0;
    this._loseTimer = 0;

    this.hoveredTarget = null; // { kind: 'board'|'reserve', id }
    this.focusedTarget = null; // keyboard focus { kind: 'board'|'reserve', id }
    this.keyboardActive = false;

    this.clearingEffects = [];
    this.magnetFlights = [];
    this.reserveFlights = [];
    this.particles = [];
    this.floatingTexts = [];
    this.ambientMotes = this._createAmbientMotes(22);

    this.width = 360;
    this.height = 520;
    this.dpr = 1;
    this.metrics = {};

    this._rafId = 0;
    this._lastFrame = performance.now();

    this._onPointerDown = this._handlePointerDown.bind(this);
    this._onPointerMove = this._handlePointerMove.bind(this);
    this._onPointerLeave = () => {
      this.hoveredTarget = null;
    };

    this.canvas.addEventListener('pointerdown', this._onPointerDown);
    this.canvas.addEventListener('pointermove', this._onPointerMove);
    this.canvas.addEventListener('pointerleave', this._onPointerLeave);
  }

  _createAmbientMotes(count) {
    const motes = [];
    for (let i = 0; i < count; i++) {
      motes.push({
        x: Math.random(),
        y: Math.random(),
        r: 2 + Math.random() * 4,
        vy: 0.015 + Math.random() * 0.025,
        vx: (Math.random() - 0.5) * 0.015,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 1.4,
        phase: Math.random() * Math.PI * 2
      });
    }
    return motes;
  }

  setTheme(themeId) {
    this.themeId = themeId || 'sakura';
  }

  setShowOnboarding(enabled) {
    this.showOnboarding = Boolean(enabled);
    this._computeMetrics();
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

  _clearTimers() {
    if (this._winTimer) {
      clearTimeout(this._winTimer);
      this._winTimer = 0;
    }
    if (this._loseTimer) {
      clearTimeout(this._loseTimer);
      this._loseTimer = 0;
    }
  }

  _initBoard(tiles) {
    this._clearTimers();
    this.boardTiles = tiles.map((t) => ({
      ...t,
      x: 0,
      y: 0,
      w: 44,
      h: 50,
      shakeUntil: 0,
      shuffleSpin: 0
    }));

    let minCol = Infinity;
    let maxCol = -Infinity;
    let minRow = Infinity;
    let maxRow = -Infinity;
    let maxZ = 0;
    for (const t of this.boardTiles) {
      if (t.col < minCol) minCol = t.col;
      if (t.col + 1 > maxCol) maxCol = t.col + 1;
      if (t.row < minRow) minRow = t.row;
      if (t.row + 1 > maxRow) maxRow = t.row + 1;
      if (t.z > maxZ) maxZ = t.z;
    }
    this.boardBounds = {
      minCol: Number.isFinite(minCol) ? minCol : 0,
      maxCol: Number.isFinite(maxCol) ? maxCol : 3,
      minRow: Number.isFinite(minRow) ? minRow : 0,
      maxRow: Number.isFinite(maxRow) ? maxRow : 2,
      maxZ
    };

    this.dockTiles = [];
    this.reserveSlots = [null, null, null];
    this.undoStack = [];
    this.moves = 0;
    this.comboCount = 1;
    this.comboTimer = 0;
    this.levelScore = 0;
    this.levelWon = false;
    this.levelLost = false;
    this.hoveredTarget = null;
    this.focusedTarget = null;
    this.clearingEffects = [];
    this.magnetFlights = [];
    this.reserveFlights = [];
    this.particles = [];
    this.floatingTexts = [];

    this._computeMetrics();
    this.onHudChange?.();
  }

  loadLevel(levelNum) {
    const data = generateLevel(levelNum);
    this.isDailyMode = false;
    this.dailyDate = '';
    this.level = data.level;
    this._initBoard(data.tiles);
  }

  loadDailyChallenge(dateKey) {
    const data = generateDailyLevel(dateKey);
    this.isDailyMode = true;
    this.dailyDate = data.date;
    this._initBoard(data.tiles);
  }

  restartLevel() {
    if (this.isDailyMode && this.dailyDate) {
      this.loadDailyChallenge(this.dailyDate);
    } else {
      this.loadLevel(this.level);
    }
  }

  getRemainingTileCount() {
    const resCount = this.reserveSlots.filter(Boolean).length;
    return this.boardTiles.length + resCount + this.dockTiles.length;
  }

  getComboMultiplier() {
    return this.comboCount;
  }

  canUndo() {
    return (
      this.undoStack.length > 0 &&
      !this.levelWon &&
      !this.levelLost &&
      this.magnetFlights.length === 0 &&
      this.reserveFlights.length === 0
    );
  }

  performUndo() {
    if (!this.canUndo()) return false;
    this._flushDockFlights();
    const snap = this.undoStack.pop();
    this.boardTiles = snap.boardTiles.map((t) => ({ ...t }));
    this.reserveSlots = snap.reserveSlots.map((r) => (r ? { ...r } : null));
    this.dockTiles = snap.dockTiles.map((d) => ({ ...d, arrived: true, flyT: 1 }));
    this.moves = snap.moves;
    this.comboCount = snap.comboCount;
    this.comboTimer = snap.comboTimer;
    this.levelScore = snap.levelScore;
    this.focusedTarget = null;
    this._computeMetrics();
    this._syncDockTargets(true);
    this.audio?.playBooster();
    this.onHudChange?.();
    return true;
  }

  canMagnet() {
    if (this.levelWon || this.levelLost || this.magnetFlights.length > 0 || this.reserveFlights.length > 0) {
      return false;
    }
    return this._findMagnetTriplePlan() !== null;
  }

  _findMagnetTriplePlan() {
    // 1. Prefer completing a symbol already sitting in dock (count 2 first, then count 1)
    const dockCounts = new Map();
    for (const d of this.dockTiles) {
      dockCounts.set(d.symbol, (dockCounts.get(d.symbol) || 0) + 1);
    }
    const dockSyms = Array.from(dockCounts.keys()).sort((a, b) => dockCounts.get(b) - dockCounts.get(a));

    const pickSources = (sym, need) => {
      const picks = [];
      // Free board tiles first
      const freeBoard = this.boardTiles.filter((t) => t.symbol === sym && !isTileBlocked(t, this.boardTiles));
      for (const t of freeBoard) {
        if (picks.length < need) picks.push({ kind: 'board', tile: t });
      }
      // Reserve rack tiles next
      for (let slot = 0; slot < RESERVE_CAPACITY && picks.length < need; slot++) {
        const r = this.reserveSlots[slot];
        if (r && r.symbol === sym) {
          picks.push({ kind: 'reserve', tile: r, slot });
        }
      }
      // Any remaining blocked board tiles (highest z first)
      if (picks.length < need) {
        const restBoard = this.boardTiles
          .filter((t) => t.symbol === sym && !picks.some((p) => p.kind === 'board' && p.tile === t))
          .sort((a, b) => b.z - a.z);
        for (const t of restBoard) {
          if (picks.length < need) picks.push({ kind: 'board', tile: t });
        }
      }
      return picks.length === need ? picks : null;
    };

    for (const sym of dockSyms) {
      const inDock = dockCounts.get(sym);
      const need = 3 - inDock;
      if (need <= 0) continue;
      const picks = pickSources(sym, need);
      if (picks) {
        return { symbol: sym, fromDockCount: inDock, externalPicks: picks };
      }
    }

    // 2. Otherwise pick a symbol from board/reserve preferring the one with the most free tiles
    const candidateSyms = new Set();
    for (const t of this.boardTiles) candidateSyms.add(t.symbol);
    for (const r of this.reserveSlots) if (r) candidateSyms.add(r.symbol);

    let bestPlan = null;
    let bestFreeScore = -1;
    for (const sym of candidateSyms) {
      const picks = pickSources(sym, 3);
      if (!picks) continue;
      let freeScore = 0;
      for (const p of picks) {
        if (p.kind === 'reserve') freeScore += 2;
        else if (!isTileBlocked(p.tile, this.boardTiles)) freeScore += 2;
      }
      if (freeScore > bestFreeScore) {
        bestFreeScore = freeScore;
        bestPlan = { symbol: sym, fromDockCount: 0, externalPicks: picks };
      }
    }
    return bestPlan;
  }

  performMagnet() {
    if (!this.canMagnet()) return false;
    this._flushDockFlights();
    const plan = this._findMagnetTriplePlan();
    if (!plan) return false;

    this._pushUndoSnapshot();

    const flyingSources = [];
    // Take matching tiles from dock
    for (let i = this.dockTiles.length - 1; i >= 0 && flyingSources.length < plan.fromDockCount; i--) {
      if (this.dockTiles[i].symbol === plan.symbol) {
        const [d] = this.dockTiles.splice(i, 1);
        flyingSources.push({
          symbol: plan.symbol,
          fromX: d.x,
          fromY: d.y,
          fromW: d.w,
          fromH: d.h
        });
      }
    }

    // Take matching tiles from board / reserve
    for (const p of plan.externalPicks) {
      if (p.kind === 'board') {
        const idx = this.boardTiles.indexOf(p.tile);
        if (idx !== -1) {
          const [t] = this.boardTiles.splice(idx, 1);
          flyingSources.push({
            symbol: plan.symbol,
            fromX: t.x,
            fromY: t.y,
            fromW: t.w,
            fromH: t.h
          });
        }
      } else if (p.kind === 'reserve') {
        const r = this.reserveSlots[p.slot];
        if (r) {
          const rect = this._getReserveSlotRect(p.slot);
          this.reserveSlots[p.slot] = null;
          flyingSources.push({
            symbol: plan.symbol,
            fromX: rect.x,
            fromY: rect.y,
            fromW: rect.w,
            fromH: rect.h
          });
        }
      }
    }

    this._syncDockTargets(false);
    const { dockX, dockY, dockW, dockH, dockTileW, dockTileH } = this.metrics;
    const convX = dockX + dockW / 2 - dockTileW / 2;
    const convY = dockY + (dockH - dockTileH) / 2;

    this.magnetFlights.push({
      symbol: plan.symbol,
      t: 0,
      dur: 0.28,
      targetX: convX,
      targetY: convY,
      targetW: dockTileW,
      targetH: dockTileH,
      items: flyingSources
    });

    this.moves += 1;
    this.focusedTarget = null;
    this.audio?.playBooster();
    this.onHudChange?.();
    return true;
  }

  canShuffle() {
    return (
      this.boardTiles.length >= 2 &&
      !this.levelWon &&
      !this.levelLost &&
      this.magnetFlights.length === 0 &&
      this.reserveFlights.length === 0
    );
  }

  performShuffle() {
    if (!this.canShuffle()) return false;
    this._flushDockFlights();
    const next = safeShuffleRemaining(
      this.boardTiles,
      this.dockTiles,
      Date.now() + this.level * 137 + this.moves * 29
    );
    if (!next) return false;

    this._pushUndoSnapshot();
    this.boardTiles = next.map((t) => ({ ...t, shuffleSpin: 1 }));
    this.focusedTarget = null;
    this._computeMetrics();

    const theme = getTheme(this.themeId);
    for (let i = 0; i < this.boardTiles.length; i += 3) {
      const t = this.boardTiles[i];
      this._spawnBurst(
        t.x + t.w / 2,
        t.y + t.h / 2,
        theme.particleColors[i % theme.particleColors.length],
        6
      );
    }

    this.audio?.playBooster();
    this.onHudChange?.();
    return true;
  }

  canRevive() {
    const emptySlots = this.reserveSlots.filter((s) => s === null).length;
    return this.levelLost && emptySlots > 0 && this.dockTiles.length > 0;
  }

  reviveFromLose() {
    if (!this.canRevive()) return false;
    this._flushDockFlights();
    this._clearTimers();

    const emptySlotIndices = [];
    for (let i = 0; i < RESERVE_CAPACITY; i++) {
      if (this.reserveSlots[i] === null) emptySlotIndices.push(i);
    }
    const moveCount = Math.min(3, emptySlotIndices.length, this.dockTiles.length);
    if (moveCount <= 0) return false;

    // Prefer moving singletons out first so any pairs in dock stay together
    const counts = new Map();
    for (const d of this.dockTiles) counts.set(d.symbol, (counts.get(d.symbol) || 0) + 1);
    const indicesToPick = this.dockTiles
      .map((d, idx) => ({ idx, cnt: counts.get(d.symbol) || 1 }))
      .sort((a, b) => a.cnt - b.cnt || a.idx - b.idx)
      .slice(0, moveCount)
      .map((x) => x.idx)
      .sort((a, b) => b - a);

    const picked = [];
    for (const idx of indicesToPick) {
      picked.unshift(this.dockTiles.splice(idx, 1)[0]);
    }

    for (let i = 0; i < picked.length; i++) {
      const item = picked[i];
      const slot = emptySlotIndices[i];
      const rect = this._getReserveSlotRect(slot);
      this.reserveFlights.push({
        t: 0,
        dur: 0.25,
        slot,
        tile: { id: item.id, symbol: item.symbol },
        fromX: item.x,
        fromY: item.y,
        fromW: item.w,
        fromH: item.h,
        toX: rect.x,
        toY: rect.y,
        toW: rect.w,
        toH: rect.h
      });
    }

    this.levelLost = false;
    this.undoStack = [];
    this._syncDockTargets(false);
    this.audio?.playRevive();
    this.onHudChange?.();
    return true;
  }

  resize() {
    const parent = this.canvas.parentElement;
    if (!parent) return;
    const w = Math.max(240, parent.clientWidth);
    const h = Math.max(260, parent.clientHeight);
    this.dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    this.width = w;
    this.height = h;
    this.canvas.width = Math.round(w * this.dpr);
    this.canvas.height = Math.round(h * this.dpr);
    this._computeMetrics();
    this._syncDockTargets(true);
  }

  _computeMetrics() {
    const w = this.width;
    const h = this.height;

    const availDockW = w - 20;
    const slotGap = clamp(Math.round(availDockW * 0.015), 4, 8);
    const dockTileW = clamp(Math.floor((availDockW - 18 - (DOCK_CAPACITY - 1) * slotGap) / DOCK_CAPACITY), 30, 52);
    const dockTileH = Math.round(dockTileW * 1.15);
    const dockPadX = 9;
    const dockPadY = 8;
    const dockW = DOCK_CAPACITY * dockTileW + (DOCK_CAPACITY - 1) * slotGap + dockPadX * 2;
    const dockH = dockTileH + dockPadY * 2;
    const dockX = Math.round((w - dockW) / 2);
    const dockY = Math.round(h - dockH - 10);

    // Reserve Rack sits cleanly right above the dock
    const resGap = clamp(Math.round(slotGap * 1.1), 5, 10);
    const resTileW = clamp(Math.round(dockTileW * 0.92), 28, 46);
    const resTileH = Math.round(resTileW * 1.14);
    const resPadX = 10;
    const resPadY = 6;
    const resW = RESERVE_CAPACITY * resTileW + (RESERVE_CAPACITY - 1) * resGap + resPadX * 2;
    const resH = resTileH + resPadY * 2;
    const resX = Math.round((w - resW) / 2);
    const resY = Math.round(dockY - resH - 10);

    // Board Playfield occupies upper space
    const topPad = this.showOnboarding ? 40 : 14;
    const bottomLimit = resY - 12;
    const playW = Math.max(180, w - 24);
    const playH = Math.max(150, bottomLimit - topPad);

    const { minCol, maxCol, minRow, maxRow, maxZ } = this.boardBounds;
    const spanCols = Math.max(2, maxCol - minCol);
    const spanRows = Math.max(2, maxRow - minRow);

    const maxTileFromW = playW / (spanCols + maxZ * 0.08 + 0.15);
    const maxTileFromH = playH / (spanRows * 1.15 + maxZ * 0.1 + 0.25);
    const tileW = clamp(Math.floor(Math.min(maxTileFromW, maxTileFromH)), 30, 68);
    const tileH = Math.round(tileW * 1.15);
    const tileDepth = clamp(Math.round(tileW * 0.13), 5, 9);
    const zLiftX = Math.max(1.5, tileW * 0.03);
    const zLiftY = Math.max(3.5, tileH * 0.065);

    const gridW = spanCols * tileW;
    const gridH = spanRows * tileH;
    const originX = Math.round((w - gridW) / 2 + (maxZ * zLiftX) * 0.35);
    const originY = Math.round(topPad + (playH - gridH) / 2 + (maxZ * zLiftY) * 0.38);

    this.metrics = {
      slotGap,
      dockTileW,
      dockTileH,
      dockPadX,
      dockPadY,
      dockW,
      dockH,
      dockX,
      dockY,
      resGap,
      resTileW,
      resTileH,
      resPadX,
      resPadY,
      resW,
      resH,
      resX,
      resY,
      tileW,
      tileH,
      tileDepth,
      zLiftX,
      zLiftY,
      originX,
      originY
    };

    for (const t of this.boardTiles) {
      t.w = tileW;
      t.h = tileH;
      t.x = originX + (t.col - minCol) * tileW - t.z * zLiftX;
      t.y = originY + (t.row - minRow) * tileH - t.z * zLiftY;
    }
  }

  _getDockSlotRect(slotIdx) {
    const m = this.metrics;
    return {
      x: m.dockX + m.dockPadX + slotIdx * (m.dockTileW + m.slotGap),
      y: m.dockY + m.dockPadY,
      w: m.dockTileW,
      h: m.dockTileH
    };
  }

  _getReserveSlotRect(slotIdx) {
    const m = this.metrics;
    return {
      x: m.resX + m.resPadX + slotIdx * (m.resTileW + m.resGap),
      y: m.resY + m.resPadY,
      w: m.resTileW,
      h: m.resTileH
    };
  }

  _syncDockTargets(snapImmediate = false) {
    for (let i = 0; i < this.dockTiles.length; i++) {
      const d = this.dockTiles[i];
      const rect = this._getDockSlotRect(i);
      d.targetX = rect.x;
      d.targetY = rect.y;
      d.targetW = rect.w;
      d.targetH = rect.h;
      if (snapImmediate) {
        d.x = rect.x;
        d.y = rect.y;
        d.w = rect.w;
        d.h = rect.h;
        d.flyT = 1;
        d.arrived = true;
      }
    }
  }

  _flushDockFlights() {
    for (const d of this.dockTiles) {
      d.flyT = 1;
      d.arrived = true;
      d.x = d.targetX;
      d.y = d.targetY;
      d.w = d.targetW;
      d.h = d.targetH;
    }
    this._resolveDockMatches();
  }

  _pushUndoSnapshot() {
    this.undoStack.push({
      boardTiles: this.boardTiles.map((t) => ({ ...t })),
      reserveSlots: this.reserveSlots.map((r) => (r ? { ...r } : null)),
      dockTiles: this.dockTiles.map((d) => ({ ...d })),
      moves: this.moves,
      comboCount: this.comboCount,
      comboTimer: this.comboTimer,
      levelScore: this.levelScore
    });
    if (this.undoStack.length > 40) this.undoStack.shift();
  }

  _insertIntoDock(item) {
    // Group adjacent to the last matching symbol in dock
    let insertIdx = this.dockTiles.length;
    for (let i = this.dockTiles.length - 1; i >= 0; i--) {
      if (this.dockTiles[i].symbol === item.symbol) {
        insertIdx = i + 1;
        break;
      }
    }

    // Rebase current slide origins smoothly so shifted tiles glide
    for (const d of this.dockTiles) {
      d.animFromX = d.x;
      d.animFromY = d.y;
      d.animFromW = d.w;
      d.animFromH = d.h;
      if (d.arrived) d.slideT = 0;
    }

    this.dockTiles.splice(insertIdx, 0, item);
    this._syncDockTargets(false);
  }

  _pickBoardTile(tile) {
    if (this.dockTiles.length >= DOCK_CAPACITY) {
      this.audio?.playInvalid();
      return false;
    }

    if (isTileBlocked(tile, this.boardTiles)) {
      tile.shakeUntil = performance.now() + 260;
      this.audio?.playInvalid();
      return false;
    }

    this._pushUndoSnapshot();
    const idx = this.boardTiles.indexOf(tile);
    if (idx === -1) return false;
    this.boardTiles.splice(idx, 1);

    const rect = this._getDockSlotRect(this.dockTiles.length);
    const dockItem = {
      id: tile.id,
      symbol: tile.symbol,
      animFromX: tile.x,
      animFromY: tile.y,
      animFromW: tile.w,
      animFromH: tile.h,
      x: tile.x,
      y: tile.y,
      w: tile.w,
      h: tile.h,
      targetX: rect.x,
      targetY: rect.y,
      targetW: rect.w,
      targetH: rect.h,
      flyT: 0,
      slideT: 1,
      arrived: false
    };

    this._insertIntoDock(dockItem);
    this.moves += 1;
    if (this.moves === 1) {
      this.onFirstPick?.();
    }
    this.audio?.playTilePick(this.dockTiles.length);
    this.onHudChange?.();
    return true;
  }

  _pickReserveTile(slot) {
    const r = this.reserveSlots[slot];
    if (!r) return false;
    if (this.dockTiles.length >= DOCK_CAPACITY) {
      this.audio?.playInvalid();
      return false;
    }

    this._pushUndoSnapshot();
    const srcRect = this._getReserveSlotRect(slot);
    this.reserveSlots[slot] = null;

    const dstRect = this._getDockSlotRect(this.dockTiles.length);
    const dockItem = {
      id: r.id,
      symbol: r.symbol,
      animFromX: srcRect.x,
      animFromY: srcRect.y,
      animFromW: srcRect.w,
      animFromH: srcRect.h,
      x: srcRect.x,
      y: srcRect.y,
      w: srcRect.w,
      h: srcRect.h,
      targetX: dstRect.x,
      targetY: dstRect.y,
      targetW: dstRect.w,
      targetH: dstRect.h,
      flyT: 0,
      slideT: 1,
      arrived: false
    };

    this._insertIntoDock(dockItem);
    this.moves += 1;
    this.audio?.playTilePick(this.dockTiles.length);
    this.onHudChange?.();
    return true;
  }

  _resolveDockMatches() {
    // Check if any symbol has 3 arrived tiles in dock
    const bySym = new Map();
    for (let i = 0; i < this.dockTiles.length; i++) {
      const d = this.dockTiles[i];
      if (!d.arrived) continue;
      if (!bySym.has(d.symbol)) bySym.set(d.symbol, []);
      bySym.get(d.symbol).push(i);
    }

    let matchedAny = false;
    for (const [sym, indices] of bySym.entries()) {
      if (indices.length >= 3) {
        matchedAny = true;
        const tripleIndices = indices.slice(0, 3);
        const removed = [];
        for (let k = tripleIndices.length - 1; k >= 0; k--) {
          removed.unshift(this.dockTiles.splice(tripleIndices[k], 1)[0]);
        }

        // Update combo
        if (this.comboTimer > 0) {
          this.comboCount = Math.min(8, this.comboCount + 1);
        } else {
          this.comboCount = 1;
        }
        this.comboTimer = COMBO_WINDOW_SEC;

        const pts = 30 * this.comboCount;
        this.levelScore += pts;

        const midX = (removed[0].x + removed[2].x + removed[2].w) / 2;
        const midY = removed[1].y + removed[1].h / 2;
        this._spawnTripleMatchEffect(removed, midX, midY, pts, sym);
        this.audio?.playMatch(this.comboCount);
        break;
      }
    }

    if (matchedAny) {
      for (const d of this.dockTiles) {
        d.animFromX = d.x;
        d.animFromY = d.y;
        d.animFromW = d.w;
        d.animFromH = d.h;
        if (d.arrived) d.slideT = 0;
      }
      this._syncDockTargets(false);
      this.onHudChange?.();
    }
  }

  _spawnTripleMatchEffect(tiles, midX, midY, pts, symbol) {
    const theme = getTheme(this.themeId);
    for (const t of tiles) {
      this.clearingEffects.push({
        x: t.x,
        y: t.y,
        w: t.w,
        h: t.h,
        symbol: t.symbol,
        t: 0,
        dur: 0.22
      });
    }

    for (let i = 0; i < 24; i++) {
      const a = (Math.PI * 2 * i) / 24 + Math.random() * 0.3;
      const spd = 70 + Math.random() * 140;
      this.particles.push({
        x: midX,
        y: midY,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 35,
        r: 2.5 + Math.random() * 3.5,
        color: theme.particleColors[i % theme.particleColors.length],
        life: 0,
        maxLife: 0.45 + Math.random() * 0.25,
        ring: false
      });
    }

    this.particles.push({
      x: midX,
      y: midY,
      vx: 0,
      vy: 0,
      r: 14,
      maxR: 62,
      color: theme.selectGlow,
      life: 0,
      maxLife: 0.32,
      ring: true
    });

    const label =
      this.comboCount > 1
        ? `${this.getLabel('comboFloat', { n: this.comboCount })} +${pts}`
        : `+${pts}`;
    this.floatingTexts.push({
      x: midX,
      y: midY - 14,
      vy: -54,
      text: label,
      color: this.comboCount > 1 ? '#fde047' : '#ffffff',
      life: 0,
      maxLife: 0.9
    });
  }

  _spawnBurst(x, y, color, count = 14) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 45 + Math.random() * 95;
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 20,
        r: 2 + Math.random() * 2.5,
        color,
        life: 0,
        maxLife: 0.38 + Math.random() * 0.2,
        ring: false
      });
    }
  }

  _hitTest(px, py) {
    // 1. Check board tiles topmost-first (z desc, row desc, col desc)
    const sortedBoard = this.boardTiles.slice().sort((a, b) => {
      if (a.z !== b.z) return b.z - a.z;
      if (a.row !== b.row) return b.row - a.row;
      return b.col - a.col;
    });

    const pad = 3;
    for (const t of sortedBoard) {
      if (
        px >= t.x - pad &&
        px <= t.x + t.w + pad &&
        py >= t.y - pad &&
        py <= t.y + t.h + this.metrics.tileDepth + pad
      ) {
        return { kind: 'board', tile: t };
      }
    }

    // 2. Check Reserve Rack slots
    for (let slot = 0; slot < RESERVE_CAPACITY; slot++) {
      const r = this.reserveSlots[slot];
      if (!r) continue;
      const rect = this._getReserveSlotRect(slot);
      if (
        px >= rect.x - pad &&
        px <= rect.x + rect.w + pad &&
        py >= rect.y - pad &&
        py <= rect.y + rect.h + 5 + pad
      ) {
        return { kind: 'reserve', slot, tile: r };
      }
    }

    return null;
  }

  _getCanvasCoords(e) {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / Math.max(1, rect.width)) * this.width,
      y: ((e.clientY - rect.top) / Math.max(1, rect.height)) * this.height
    };
  }

  _handlePointerDown(e) {
    if (this.paused || this.levelWon || this.levelLost) return;
    if (this.magnetFlights.length > 0 || this.reserveFlights.length > 0) return;

    this.audio?.unlock();
    this.keyboardActive = false;

    const { x, y } = this._getCanvasCoords(e);
    const hit = this._hitTest(x, y);
    if (!hit) return;

    if (hit.kind === 'board') {
      this._pickBoardTile(hit.tile);
    } else if (hit.kind === 'reserve') {
      this._pickReserveTile(hit.slot);
    }
  }

  _handlePointerMove(e) {
    if (e.pointerType !== 'mouse' || this.paused || this.levelWon || this.levelLost) {
      this.hoveredTarget = null;
      return;
    }
    const { x, y } = this._getCanvasCoords(e);
    const hit = this._hitTest(x, y);
    if (!hit) {
      this.hoveredTarget = null;
      return;
    }
    if (hit.kind === 'board' && !isTileBlocked(hit.tile, this.boardTiles)) {
      this.hoveredTarget = { kind: 'board', id: hit.tile.id };
    } else if (hit.kind === 'reserve') {
      this.hoveredTarget = { kind: 'reserve', id: hit.slot };
    } else {
      this.hoveredTarget = null;
    }
  }

  handleKeyDown(e) {
    if (this.paused || this.levelWon || this.levelLost) return false;
    if (this.magnetFlights.length > 0 || this.reserveFlights.length > 0) return false;

    const dirs = {
      ArrowLeft: [-1, 0],
      KeyA: [-1, 0],
      ArrowRight: [1, 0],
      KeyD: [1, 0],
      ArrowUp: [0, -1],
      KeyW: [0, -1],
      ArrowDown: [0, 1],
      KeyS: [0, 1]
    };

    if (dirs[e.code]) {
      e.preventDefault();
      this.keyboardActive = true;
      this._moveKeyboardFocus(dirs[e.code][0], dirs[e.code][1]);
      return true;
    }

    if (e.code === 'Enter' || e.code === 'Space') {
      e.preventDefault();
      this.keyboardActive = true;
      this.audio?.unlock();
      this._activateKeyboardFocus();
      return true;
    }

    return false;
  }

  _getFocusableTargets() {
    const list = [];
    for (const t of this.boardTiles) {
      if (!isTileBlocked(t, this.boardTiles)) {
        list.push({ kind: 'board', id: t.id, cx: t.x + t.w / 2, cy: t.y + t.h / 2, tile: t });
      }
    }
    for (let slot = 0; slot < RESERVE_CAPACITY; slot++) {
      const r = this.reserveSlots[slot];
      if (r) {
        const rect = this._getReserveSlotRect(slot);
        list.push({ kind: 'reserve', id: slot, cx: rect.x + rect.w / 2, cy: rect.y + rect.h / 2, tile: r });
      }
    }
    return list;
  }

  _moveKeyboardFocus(dx, dy) {
    const targets = this._getFocusableTargets();
    if (!targets.length) {
      this.focusedTarget = null;
      return;
    }

    const current = this.focusedTarget
      ? targets.find((t) => t.kind === this.focusedTarget.kind && t.id === this.focusedTarget.id)
      : null;

    if (!current) {
      targets.sort((a, b) => a.cy - b.cy || a.cx - b.cx);
      this.focusedTarget = { kind: targets[0].kind, id: targets[0].id };
      return;
    }

    let best = null;
    let bestScore = Infinity;
    for (const cand of targets) {
      if (cand === current) continue;
      const vx = cand.cx - current.cx;
      const vy = cand.cy - current.cy;
      const dot = vx * dx + vy * dy;
      if (dot <= 8) continue;
      const perp = Math.abs(vx * dy - vy * dx);
      const score = dot + perp * 2.2;
      if (score < bestScore) {
        bestScore = score;
        best = cand;
      }
    }

    if (best) {
      this.focusedTarget = { kind: best.kind, id: best.id };
    }
  }

  _activateKeyboardFocus() {
    const targets = this._getFocusableTargets();
    if (!targets.length) return;
    let chosen = this.focusedTarget
      ? targets.find((t) => t.kind === this.focusedTarget.kind && t.id === this.focusedTarget.id)
      : null;
    if (!chosen) chosen = targets[0];

    if (chosen.kind === 'board') {
      this._pickBoardTile(chosen.tile);
    } else if (chosen.kind === 'reserve') {
      this._pickReserveTile(chosen.id);
    }

    // Auto-select next available target if focused one was picked
    const nextTargets = this._getFocusableTargets();
    if (nextTargets.length) {
      nextTargets.sort((a, b) => {
        const da = Math.hypot(a.cx - chosen.cx, a.cy - chosen.cy);
        const db = Math.hypot(b.cx - chosen.cx, b.cy - chosen.cy);
        return da - db;
      });
      this.focusedTarget = { kind: nextTargets[0].kind, id: nextTargets[0].id };
    } else {
      this.focusedTarget = null;
    }
  }

  _update(dt, now) {
    // Ambient floating motes / petals
    for (const m of this.ambientMotes) {
      m.y += m.vy * dt;
      m.x += (m.vx + Math.sin(now * 0.001 + m.phase) * 0.01) * dt;
      m.rot += m.vrot * dt;
      if (m.y > 1.05) {
        m.y = -0.05;
        m.x = Math.random();
      }
      if (m.x < -0.05) m.x = 1.05;
      if (m.x > 1.05) m.x = -0.05;
    }

    if (this.paused) return;

    // Shuffle spin decay
    for (const t of this.boardTiles) {
      if (t.shuffleSpin > 0) {
        t.shuffleSpin = Math.max(0, t.shuffleSpin - dt * 3.8);
      }
    }

    // Combo decay
    if (this.comboTimer > 0 && !this.levelWon && !this.levelLost) {
      this.comboTimer = Math.max(0, this.comboTimer - dt);
      if (this.comboTimer === 0 && this.comboCount !== 1) {
        this.comboCount = 1;
        this.onHudChange?.();
      }
    }

    // Update dock tile flights & slides
    let newlyArrived = false;
    for (const d of this.dockTiles) {
      if (!d.arrived) {
        d.flyT = Math.min(1, d.flyT + dt / 0.18);
        const e = easeOutCubic(d.flyT);
        d.x = d.animFromX + (d.targetX - d.animFromX) * e;
        d.y = d.animFromY + (d.targetY - d.animFromY) * e - Math.sin(d.flyT * Math.PI) * 14;
        d.w = d.animFromW + (d.targetW - d.animFromW) * e;
        d.h = d.animFromH + (d.targetH - d.animFromH) * e;
        if (d.flyT >= 1) {
          d.arrived = true;
          d.slideT = 1;
          d.x = d.targetX;
          d.y = d.targetY;
          d.w = d.targetW;
          d.h = d.targetH;
          newlyArrived = true;
        }
      } else if (d.slideT < 1) {
        d.slideT = Math.min(1, d.slideT + dt / 0.14);
        const e = easeOutCubic(d.slideT);
        d.x = d.animFromX + (d.targetX - d.animFromX) * e;
        d.y = d.animFromY + (d.targetY - d.animFromY) * e;
        d.w = d.animFromW + (d.targetW - d.animFromW) * e;
        d.h = d.animFromH + (d.targetH - d.animFromH) * e;
      } else {
        d.x = d.targetX;
        d.y = d.targetY;
        d.w = d.targetW;
        d.h = d.targetH;
      }
    }

    if (newlyArrived) {
      this._resolveDockMatches();
    }

    // Magnet flight animations
    for (let i = this.magnetFlights.length - 1; i >= 0; i--) {
      const mf = this.magnetFlights[i];
      mf.t = Math.min(1, mf.t + dt / mf.dur);
      if (mf.t >= 1) {
        this.magnetFlights.splice(i, 1);
        if (this.comboTimer > 0) {
          this.comboCount = Math.min(8, this.comboCount + 1);
        } else {
          this.comboCount = 1;
        }
        this.comboTimer = COMBO_WINDOW_SEC;
        const pts = 30 * this.comboCount;
        this.levelScore += pts;
        const ghostTiles = mf.items.map(() => ({
          x: mf.targetX,
          y: mf.targetY,
          w: mf.targetW,
          h: mf.targetH,
          symbol: mf.symbol
        }));
        this._spawnTripleMatchEffect(
          ghostTiles,
          mf.targetX + mf.targetW / 2,
          mf.targetY + mf.targetH / 2,
          pts,
          mf.symbol
        );
        this.audio?.playMatch(this.comboCount);
        this.onHudChange?.();
      }
    }

    // Reserve flights (revive)
    for (let i = this.reserveFlights.length - 1; i >= 0; i--) {
      const rf = this.reserveFlights[i];
      rf.t = Math.min(1, rf.t + dt / rf.dur);
      if (rf.t >= 1) {
        this.reserveSlots[rf.slot] = rf.tile;
        this.reserveFlights.splice(i, 1);
        const theme = getTheme(this.themeId);
        this._spawnBurst(rf.toX + rf.toW / 2, rf.toY + rf.toH / 2, theme.particleColors[1], 10);
        this.onHudChange?.();
      }
    }

    // Clearing effects
    for (let i = this.clearingEffects.length - 1; i >= 0; i--) {
      const ce = this.clearingEffects[i];
      ce.t += dt / ce.dur;
      if (ce.t >= 1) this.clearingEffects.splice(i, 1);
    }

    // Particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.particles.splice(i, 1);
        continue;
      }
      if (!p.ring) {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 240 * dt;
      }
    }

    // Floating score/combo texts
    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.life += dt;
      ft.y += ft.vy * dt;
      if (ft.life >= ft.maxLife) {
        this.floatingTexts.splice(i, 1);
      }
    }

    // Win / Lose Checks
    const noPendingFlights =
      this.magnetFlights.length === 0 &&
      this.reserveFlights.length === 0 &&
      this.dockTiles.every((d) => d.arrived);

    if (!this.levelWon && !this.levelLost && noPendingFlights) {
      const reserveHasTiles = this.reserveSlots.some(Boolean);
      if (this.boardTiles.length === 0 && !reserveHasTiles && this.dockTiles.length === 0) {
        this.levelWon = true;
        this._triggerWinCelebration();
      } else if (this.dockTiles.length >= DOCK_CAPACITY && !this._hasAnyDockTriple()) {
        this.levelLost = true;
        this.audio?.playLose();
        this._loseTimer = setTimeout(() => {
          this._loseTimer = 0;
          this.onLevelLose?.({ canRevive: this.canRevive() });
        }, 260);
      }
    }
  }

  _hasAnyDockTriple() {
    const counts = new Map();
    for (const d of this.dockTiles) {
      const next = (counts.get(d.symbol) || 0) + 1;
      if (next >= 3) return true;
      counts.set(d.symbol, next);
    }
    return false;
  }

  _triggerWinCelebration() {
    const theme = getTheme(this.themeId);
    for (let burst = 0; burst < 4; burst++) {
      const bx = this.width * (0.2 + burst * 0.2);
      const by = this.height * (0.25 + (burst % 2) * 0.14);
      this._spawnBurst(bx, by, theme.particleColors[burst % theme.particleColors.length], 18);
    }
    this.audio?.playLevelWin();
    this._winTimer = setTimeout(() => {
      this._winTimer = 0;
      this.onLevelWin?.({
        level: this.level,
        moves: this.moves,
        levelScore: this.levelScore,
        isDailyMode: this.isDailyMode,
        dailyDate: this.dailyDate
      });
    }, 420);
  }

  _drawMahjongTile(ctx, { x, y, w, h, depth = 6, symbol, blocked = false, highlight = false, scale = 1, alpha = 1, theme }) {
    ctx.save();
    ctx.globalAlpha = alpha;

    const cx = x + w / 2;
    const cy = y + h / 2;
    if (scale !== 1) {
      ctx.translate(cx, cy);
      ctx.scale(scale, scale);
      ctx.translate(-cx, -cy);
    }

    const r = Math.max(5, w * 0.16);

    // 1. Soft drop shadow
    ctx.fillStyle = blocked ? 'rgba(0, 0, 0, 0.22)' : 'rgba(0, 0, 0, 0.36)';
    roundedRectPath(ctx, x + 2, y + depth + 3, w, h, r);
    ctx.fill();

    // 2. 3D beveled side/bottom thickness
    const sideGrad = ctx.createLinearGradient(x, y + h * 0.5, x, y + h + depth);
    sideGrad.addColorStop(0, theme.tileSide);
    sideGrad.addColorStop(1, theme.tileSideDark);
    ctx.fillStyle = sideGrad;
    roundedRectPath(ctx, x, y + depth, w, h, r);
    ctx.fill();

    // 3. Top face
    const faceGrad = ctx.createLinearGradient(x, y, x, y + h);
    faceGrad.addColorStop(0, theme.tileTop);
    faceGrad.addColorStop(1, theme.tileBottom);
    ctx.fillStyle = faceGrad;
    roundedRectPath(ctx, x, y, w, h, r);
    ctx.fill();

    // Crisp rim border
    ctx.strokeStyle = highlight ? theme.selectGlow : theme.tileBorder;
    ctx.lineWidth = highlight ? 2.4 : 1.3;
    ctx.stroke();

    // Inner porcelain shine
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
    ctx.lineWidth = 1;
    roundedRectPath(ctx, x + 2, y + 2, w - 4, h - 4, Math.max(3, r - 2));
    ctx.stroke();

    // 4. Procedural vector symbol icon
    ctx.save();
    if (blocked) ctx.globalAlpha = alpha * 0.52;
    drawTileIcon(ctx, symbol, x + w / 2, y + h / 2, Math.min(w, h) * 0.76);
    ctx.restore();

    // 5. Blocked dim veil
    if (blocked) {
      ctx.fillStyle = theme.tileBlockedVeil;
      roundedRectPath(ctx, x, y, w, h + depth, r);
      ctx.fill();
    } else if (highlight) {
      ctx.save();
      ctx.strokeStyle = theme.selectGlow;
      ctx.lineWidth = 2.5;
      ctx.shadowColor = theme.selectGlow;
      ctx.shadowBlur = 10;
      roundedRectPath(ctx, x - 1, y - 1, w + 2, h + 2, r + 1);
      ctx.stroke();
      ctx.restore();
    }

    ctx.restore();
  }

  _render(now) {
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;
    const theme = getTheme(this.themeId);

    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    // 1. Background gradient + subtle ambient glow
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, theme.bgTop);
    bg.addColorStop(0.52, theme.bgMid);
    bg.addColorStop(1, theme.bgBottom);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    const glow = ctx.createRadialGradient(w * 0.5, h * 0.36, 15, w * 0.5, h * 0.36, Math.max(w, h) * 0.6);
    glow.addColorStop(0, theme.ambientGlow);
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);

    // Floating ambient petals/motes
    ctx.fillStyle = theme.ambientColor;
    for (const m of this.ambientMotes) {
      ctx.save();
      ctx.translate(m.x * w, m.y * h);
      ctx.rotate(m.rot);
      ctx.beginPath();
      ctx.ellipse(0, 0, m.r, m.r * 0.58, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 2. Render Mahjong Board Tiles (sorted back-to-front: z asc, row asc, col asc)
    const sortedBoard = this.boardTiles.slice().sort((a, b) => {
      if (a.z !== b.z) return a.z - b.z;
      if (a.row !== b.row) return a.row - b.row;
      return a.col - b.col;
    });

    for (const tile of sortedBoard) {
      const blocked = isTileBlocked(tile, this.boardTiles);
      const isHovered = this.hoveredTarget?.kind === 'board' && this.hoveredTarget.id === tile.id;
      const isFocused = this.keyboardActive && this.focusedTarget?.kind === 'board' && this.focusedTarget.id === tile.id;
      const highlight = !blocked && (isHovered || isFocused);

      let drawX = tile.x;
      let drawY = tile.y;
      let scale = highlight ? 1.04 : 1;
      if (highlight) drawY -= 2.5;

      if (tile.shakeUntil > now) {
        const rem = (tile.shakeUntil - now) / 260;
        drawX += Math.sin(now * 0.065) * 4.5 * rem;
      }
      if (tile.shuffleSpin > 0) {
        scale *= 1 - Math.sin(tile.shuffleSpin * Math.PI) * 0.14;
      }

      this._drawMahjongTile(ctx, {
        x: drawX,
        y: drawY,
        w: tile.w,
        h: tile.h,
        depth: this.metrics.tileDepth,
        symbol: tile.symbol,
        blocked,
        highlight,
        scale,
        theme
      });
    }

    // 3. Render 3-Slot Reserve Rack above the dock
    const m = this.metrics;
    const hasAnyReserve = this.reserveSlots.some(Boolean) || this.reserveFlights.length > 0;
    ctx.save();
    ctx.fillStyle = hasAnyReserve ? theme.reserveBg : 'rgba(255, 255, 255, 0.04)';
    ctx.strokeStyle = hasAnyReserve ? theme.reserveBorder : 'rgba(255, 255, 255, 0.16)';
    ctx.lineWidth = hasAnyReserve ? 2 : 1.2;
    if (!hasAnyReserve) ctx.setLineDash([5, 4]);
    roundedRectPath(ctx, m.resX, m.resY, m.resW, m.resH, 14);
    ctx.fill();
    ctx.stroke();
    ctx.setLineDash([]);

    // Small Reserve label tag centered on top border of rack
    const resLabel = this.getLabel('reserveLabel');
    ctx.font = '800 9px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = hasAnyReserve ? '#fde047' : 'rgba(255, 255, 255, 0.45)';
    ctx.fillText(resLabel, m.resX + m.resW / 2, m.resY - 6);

    for (let slot = 0; slot < RESERVE_CAPACITY; slot++) {
      const rect = this._getReserveSlotRect(slot);
      ctx.fillStyle = hasAnyReserve ? theme.slotBg : 'rgba(255, 255, 255, 0.04)';
      ctx.strokeStyle = hasAnyReserve ? theme.reserveBorder : 'rgba(255, 255, 255, 0.14)';
      ctx.lineWidth = 1.2;
      roundedRectPath(ctx, rect.x, rect.y, rect.w, rect.h, Math.max(5, rect.w * 0.16));
      ctx.fill();
      ctx.stroke();

      const rTile = this.reserveSlots[slot];
      if (rTile) {
        const isHovered = this.hoveredTarget?.kind === 'reserve' && this.hoveredTarget.id === slot;
        const isFocused = this.keyboardActive && this.focusedTarget?.kind === 'reserve' && this.focusedTarget.id === slot;
        const hl = isHovered || isFocused;
        this._drawMahjongTile(ctx, {
          x: rect.x,
          y: rect.y - (hl ? 2 : 0),
          w: rect.w,
          h: rect.h,
          depth: Math.max(4, Math.round(rect.w * 0.12)),
          symbol: rTile.symbol,
          blocked: false,
          highlight: hl,
          scale: hl ? 1.04 : 1,
          theme
        });
      }
    }
    ctx.restore();

    // 4. Render 7-Slot Dock Tray
    const dangerLevel = this.dockTiles.length;
    ctx.save();
    ctx.fillStyle = theme.dockBg;
    if (dangerLevel >= 6) {
      const pulse = 0.65 + 0.35 * Math.sin(now * 0.012);
      ctx.strokeStyle = `rgba(239, 68, 68, ${pulse.toFixed(2)})`;
      ctx.lineWidth = 2.6;
    } else if (dangerLevel === 5) {
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.85)';
      ctx.lineWidth = 2.2;
    } else {
      ctx.strokeStyle = theme.dockBorder;
      ctx.lineWidth = 2;
    }
    roundedRectPath(ctx, m.dockX, m.dockY, m.dockW, m.dockH, 16);
    ctx.fill();
    ctx.stroke();

    for (let i = 0; i < DOCK_CAPACITY; i++) {
      const rect = this._getDockSlotRect(i);
      ctx.fillStyle = theme.slotBg;
      ctx.strokeStyle = theme.slotBorder;
      ctx.lineWidth = 1.2;
      roundedRectPath(ctx, rect.x, rect.y, rect.w, rect.h, Math.max(5, rect.w * 0.16));
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();

    // Draw arrived dock tiles first, then flying dock tiles on top
    for (const d of this.dockTiles) {
      if (!d.arrived) continue;
      this._drawMahjongTile(ctx, {
        x: d.x,
        y: d.y,
        w: d.w,
        h: d.h,
        depth: Math.max(4, Math.round(d.w * 0.12)),
        symbol: d.symbol,
        blocked: false,
        highlight: false,
        theme
      });
    }
    for (const d of this.dockTiles) {
      if (d.arrived) continue;
      this._drawMahjongTile(ctx, {
        x: d.x,
        y: d.y,
        w: d.w,
        h: d.h,
        depth: Math.max(4, Math.round(d.w * 0.12)),
        symbol: d.symbol,
        blocked: false,
        highlight: true,
        scale: 1.05,
        theme
      });
    }

    // 5. Render Reserve Flights (Revive) & Magnet Flights
    for (const rf of this.reserveFlights) {
      const e = easeOutCubic(rf.t);
      const x = rf.fromX + (rf.toX - rf.fromX) * e;
      const y = rf.fromY + (rf.toY - rf.fromY) * e - Math.sin(rf.t * Math.PI) * 18;
      const tw = rf.fromW + (rf.toW - rf.fromW) * e;
      const th = rf.fromH + (rf.toH - rf.fromH) * e;
      this._drawMahjongTile(ctx, {
        x,
        y,
        w: tw,
        h: th,
        depth: 5,
        symbol: rf.tile.symbol,
        highlight: true,
        scale: 1.06,
        theme
      });
    }

    for (const mf of this.magnetFlights) {
      const e = easeOutCubic(mf.t);
      for (const item of mf.items) {
        const x = item.fromX + (mf.targetX - item.fromX) * e;
        const y = item.fromY + (mf.targetY - item.fromY) * e - Math.sin(mf.t * Math.PI) * 28;
        const tw = item.fromW + (mf.targetW - item.fromW) * e;
        const th = item.fromH + (mf.targetH - item.fromH) * e;
        this._drawMahjongTile(ctx, {
          x,
          y,
          w: tw,
          h: th,
          depth: 5,
          symbol: item.symbol,
          highlight: true,
          scale: 1.08,
          theme
        });
      }
    }

    // 6. Triple-Match Clearing Pop Animations
    for (const ce of this.clearingEffects) {
      const e = easeOutBack(Math.min(1, ce.t * 1.15));
      const scale = 1 + e * 0.25;
      const alpha = Math.max(0, 1 - ce.t);
      this._drawMahjongTile(ctx, {
        x: ce.x,
        y: ce.y - ce.t * 12,
        w: ce.w,
        h: ce.h,
        depth: 4,
        symbol: ce.symbol,
        highlight: true,
        scale,
        alpha,
        theme
      });
    }

    // 7. Combo Timer Gauge (subtle glowing bar under dock when combo > 1)
    if (this.comboTimer > 0 && this.comboCount > 1) {
      const pct = clamp(this.comboTimer / COMBO_WINDOW_SEC, 0, 1);
      const barW = m.dockW * 0.6;
      const barX = m.dockX + (m.dockW - barW) / 2;
      const barY = m.dockY + m.dockH + 3;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
      roundedRectPath(ctx, barX, barY, barW, 3.5, 2);
      ctx.fill();
      ctx.fillStyle = '#fde047';
      roundedRectPath(ctx, barX, barY, barW * pct, 3.5, 2);
      ctx.fill();
    }

    // 8. Burst Particles & Shockwaves
    for (const p of this.particles) {
      const prog = p.life / p.maxLife;
      const alpha = Math.max(0, 1 - prog);
      ctx.save();
      ctx.globalAlpha = alpha;
      if (p.ring) {
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 3 * (1 - prog);
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r + (p.maxR - p.r) * easeOutCubic(prog), 0, Math.PI * 2);
        ctx.stroke();
      } else {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r * (1 - prog * 0.45), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // 9. Floating Score / Combo Texts
    for (const ft of this.floatingTexts) {
      const prog = ft.life / ft.maxLife;
      const alpha = prog < 0.2 ? prog / 0.2 : Math.max(0, 1 - (prog - 0.2) / 0.8);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = '900 15px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.7)';
      ctx.lineWidth = 3.5;
      ctx.strokeText(ft.text, ft.x, ft.y);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
      ctx.restore();
    }
  }
}
