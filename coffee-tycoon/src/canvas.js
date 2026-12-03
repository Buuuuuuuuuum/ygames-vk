import { CITY_THEMES, STATIONS } from './stations.js';

const CUSTOMER_STYLES = [
  { coat: '#c2410c', hair: '#29170b', skin: '#f5d0b5' },
  { coat: '#0f766e', hair: '#451a03', skin: '#e6b89c' },
  { coat: '#6d28d9', hair: '#1c1917', skin: '#fde2cf' },
  { coat: '#be185d', hair: '#78350f', skin: '#f1c29b' },
  { coat: '#1d4ed8', hair: '#09090b', skin: '#d89b72' },
  { coat: '#b45309', hair: '#57260b', skin: '#f7d5bd' }
];

export class CafeCanvas {
  constructor(canvas, { onTap, onTipCollect } = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.onTap = onTap;
    this.onTipCollect = onTipCollect;
    this.width = 480;
    this.height = 118;
    this.dpr = 1;

    this.popups = [];
    this.particles = [];
    this.steamPuffs = [];
    this.customers = [];
    this.tipTokens = [];

    this._steamTimer = 0;
    this._spawnCustomerTimer = 0.6;
    this._baristaXRatio = 0.25;
    this._baristaTargetRatio = 0.25;

    this._bindEvents();
    this.resize();
  }

  _bindEvents() {
    this.canvas.addEventListener('pointerdown', (e) => {
      const rect = this.canvas.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;

      // Check clickable tip tokens first
      for (let i = this.tipTokens.length - 1; i >= 0; i--) {
        const tok = this.tipTokens[i];
        const dx = x - tok.x;
        const dy = y - tok.y;
        if (dx * dx + dy * dy <= 28 * 28) {
          this.tipTokens.splice(i, 1);
          this.spawnSparkBurst(tok.x, tok.y, 10, '#fde047');
          this.onTipCollect?.(tok.stationIndex, tok.x, tok.y, false);
          return;
        }
      }

      this.spawnSparkBurst(x, y, 6, '#fbbf24');
      this.onTap?.(x, y);
    });
  }

  resize() {
    const rect = this.canvas.parentElement?.getBoundingClientRect();
    const w = Math.max(260, Math.floor(rect?.width || this.canvas.clientWidth || 480));
    const h = Math.max(88, Math.floor(rect?.height || this.canvas.clientHeight || 118));
    this.dpr = Math.min(2, window.devicePixelRatio || 1);
    this.width = w;
    this.height = h;
    this.canvas.width = Math.floor(w * this.dpr);
    this.canvas.height = Math.floor(h * this.dpr);
  }

  spawnPopup(text, xRatio = null, color = '#fde047') {
    const x = xRatio !== null
      ? Math.max(36, Math.min(this.width - 36, xRatio * this.width))
      : this.width * (0.2 + Math.random() * 0.6);
    const y = this.height * 0.54;
    this.popups.push({
      text,
      x,
      y,
      vy: -34 - Math.random() * 14,
      life: 1.05,
      maxLife: 1.05,
      color
    });
    if (this.popups.length > 28) this.popups.shift();
  }

  spawnSparkBurst(x, y, count = 8, color = '#fbbf24') {
    for (let i = 0; i < count; i++) {
      const ang = -Math.PI * Math.random();
      const spd = 28 + Math.random() * 58;
      this.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 12,
        r: 2 + Math.random() * 2.5,
        life: 0.55 + Math.random() * 0.25,
        maxLife: 0.8,
        color
      });
    }
    if (this.particles.length > 80) {
      this.particles.splice(0, this.particles.length - 80);
    }
  }

  spawnMilestoneCelebration(index, label) {
    const count = STATIONS.length;
    const slotRatio = (index + 0.5) / count;
    const x = slotRatio * this.width;
    const y = this.height * 0.5;
    this.spawnPopup(label, slotRatio, '#4ade80');
    this.spawnSparkBurst(x, y, 16, '#fde047');
    this.spawnSparkBurst(x, y - 8, 10, '#4ade80');
  }

  spawnStationCollect(index, text) {
    const count = STATIONS.length;
    const slotRatio = (index + 0.5) / count;
    this._baristaTargetRatio = slotRatio;

    const x = slotRatio * this.width;
    const y = this.height * 0.58;
    this.spawnPopup(text, slotRatio, '#fde047');
    this.spawnSparkBurst(x, y, 5, '#fbbf24');

    // Serve matching waiting customer (or earliest waiting customer)
    let servedCustomer = this.customers.find((c) => c.state === 'waiting' && c.stationIndex === index);
    if (!servedCustomer) {
      servedCustomer = this.customers.find((c) => c.state === 'waiting');
    }
    if (servedCustomer) {
      servedCustomer.state = 'served';
      servedCustomer.happyTimer = 0.65;
      this.spawnSparkBurst(servedCustomer.x, this.height * 0.72, 6, '#fda4af');
      this.spawnPopup('💛', servedCustomer.x / Math.max(1, this.width), '#fda4af');
      this._spawnTipToken(servedCustomer.x, this.height * 0.74, index);
    }
  }

  _spawnTipToken(x, y, stationIndex) {
    if (this.tipTokens.length >= 4) return;
    this.tipTokens.push({
      x: Math.max(24, Math.min(this.width - 24, x)),
      y,
      stationIndex,
      age: 0,
      ttl: 5.0
    });
  }

  _spawnCustomer(stations) {
    const unlockedIndices = [];
    for (let i = 0; i < stations.length; i++) {
      if (stations[i] && stations[i].level > 0) unlockedIndices.push(i);
    }
    if (unlockedIndices.length === 0) return;

    const stationIndex = unlockedIndices[Math.floor(Math.random() * unlockedIndices.length)];
    const fromLeft = Math.random() < 0.5;
    const slotX = ((stationIndex + 0.5) / STATIONS.length) * this.width;
    const targetX = Math.max(30, Math.min(this.width - 30, slotX + (Math.random() - 0.5) * 18));
    const exitX = fromLeft ? -26 : this.width + 26;
    const style = CUSTOMER_STYLES[Math.floor(Math.random() * CUSTOMER_STYLES.length)];

    this.customers.push({
      x: fromLeft ? -24 : this.width + 24,
      targetX,
      exitX,
      speed: 44 + Math.random() * 18,
      stationIndex,
      orderIcon: STATIONS[stationIndex].icon,
      style,
      state: 'entering',
      waitTime: 0,
      happyTimer: 0,
      walkPhase: Math.random() * Math.PI * 2
    });
  }

  update(dt, stations) {
    // Barista glides toward latest active station
    this._baristaXRatio += (this._baristaTargetRatio - this._baristaXRatio) * Math.min(1, dt * 4.5);

    // Spawn cozy cafe customers
    this._spawnCustomerTimer -= dt;
    if (this._spawnCustomerTimer <= 0) {
      if (this.customers.length < 3) {
        this._spawnCustomer(stations);
      }
      this._spawnCustomerTimer = 1.9 + Math.random() * 1.4;
    }

    // Update customers
    for (let i = this.customers.length - 1; i >= 0; i--) {
      const c = this.customers[i];
      c.walkPhase += dt * 10;

      if (c.state === 'entering') {
        const dx = c.targetX - c.x;
        const step = c.speed * dt;
        if (Math.abs(dx) <= step) {
          c.x = c.targetX;
          c.state = 'waiting';
          c.waitTime = 0;
        } else {
          c.x += Math.sign(dx) * step;
        }
      } else if (c.state === 'waiting') {
        c.waitTime += dt;
        // Keep lively flow even if a specific station hasn't finished yet
        if (c.waitTime >= 11) {
          c.state = 'leaving';
        }
      } else if (c.state === 'served') {
        c.happyTimer -= dt;
        if (c.happyTimer <= 0) {
          c.state = 'leaving';
        }
      } else if (c.state === 'leaving') {
        const dx = c.exitX - c.x;
        const step = (c.speed * 1.15) * dt;
        if (Math.abs(dx) <= step) {
          this.customers.splice(i, 1);
          continue;
        }
        c.x += Math.sign(dx) * step;
      }
    }

    // Update tip tokens (auto-collect if player is idle)
    for (let i = this.tipTokens.length - 1; i >= 0; i--) {
      const tok = this.tipTokens[i];
      tok.age += dt;
      if (tok.age >= tok.ttl) {
        this.tipTokens.splice(i, 1);
        this.onTipCollect?.(tok.stationIndex, tok.x, tok.y, true);
      }
    }

    // Steam puffs above unlocked active stations
    this._steamTimer += dt;
    if (this._steamTimer >= 0.24) {
      this._steamTimer = 0;
      const count = STATIONS.length;
      for (let i = 0; i < stations.length; i++) {
        const st = stations[i];
        if (!st || st.level <= 0) continue;
        if (st.brewing || st.managerHired || st.ready) {
          if (Math.random() < 0.55) {
            const sx = ((i + 0.5) / count) * this.width + (Math.random() - 0.5) * 8;
            this.steamPuffs.push({
              x: sx,
              y: this.height * 0.48,
              vx: (Math.random() - 0.5) * 8,
              vy: -16 - Math.random() * 10,
              r: 2.5 + Math.random() * 2.5,
              life: 1.0,
              maxLife: 1.0
            });
          }
        }
      }
      if (this.steamPuffs.length > 42) {
        this.steamPuffs.splice(0, this.steamPuffs.length - 42);
      }
    }

    for (let i = this.steamPuffs.length - 1; i >= 0; i--) {
      const p = this.steamPuffs[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.steamPuffs.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt + Math.sin(p.life * 6) * 5 * dt;
      p.y += p.vy * dt;
      p.r += 3 * dt;
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 120 * dt;
    }

    for (let i = this.popups.length - 1; i >= 0; i--) {
      const p = this.popups[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.popups.splice(i, 1);
        continue;
      }
      p.y += p.vy * dt;
      p.vy *= 0.96;
    }
  }

  _drawCustomer(ctx, c, floorY, tSec) {
    const walkBob = (c.state === 'entering' || c.state === 'leaving')
      ? Math.abs(Math.sin(c.walkPhase)) * 3
      : (c.state === 'served' ? Math.abs(Math.sin(tSec * 14)) * 5 : 0);

    const x = c.x;
    const baseY = floorY - walkBob;

    ctx.save();
    // Soft floor shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
    ctx.beginPath();
    ctx.ellipse(x, floorY + 1, 9, 3, 0, 0, Math.PI * 2);
    ctx.fill();

    // Torso / coat
    ctx.fillStyle = c.style.coat;
    ctx.beginPath();
    ctx.roundRect(x - 7, baseY - 17, 14, 15, 5);
    ctx.fill();

    // Head
    ctx.fillStyle = c.style.skin;
    ctx.beginPath();
    ctx.arc(x, baseY - 22, 6.2, 0, Math.PI * 2);
    ctx.fill();

    // Hair / cap
    ctx.fillStyle = c.style.hair;
    ctx.beginPath();
    ctx.arc(x, baseY - 24, 6.4, Math.PI, Math.PI * 2);
    ctx.fill();

    // Eyes
    ctx.fillStyle = '#1c1917';
    ctx.beginPath();
    ctx.arc(x - 2, baseY - 22, 1, 0, Math.PI * 2);
    ctx.arc(x + 2, baseY - 22, 1, 0, Math.PI * 2);
    ctx.fill();

    // Speech Order Bubble when waiting at counter
    if (c.state === 'waiting') {
      const floatY = baseY - 39 + Math.sin(tSec * 4 + c.walkPhase) * 1.5;
      ctx.fillStyle = '#fffbeb';
      ctx.strokeStyle = '#d97706';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(x - 12, floatY - 10, 24, 18, 7);
      ctx.fill();
      ctx.stroke();

      // Bubble pointer
      ctx.beginPath();
      ctx.moveTo(x - 3, floatY + 8);
      ctx.lineTo(x + 3, floatY + 8);
      ctx.lineTo(x, floatY + 12);
      ctx.closePath();
      ctx.fill();

      ctx.font = '12px "Segoe UI Emoji", "Apple Color Emoji", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(c.orderIcon, x, floatY - 0.5);
    }

    ctx.restore();
  }

  render(nowMs, { stations, cityIndex, x2ProfitActive }) {
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;
    const theme = CITY_THEMES[cityIndex % CITY_THEMES.length];
    const tSec = nowMs * 0.001;

    ctx.save();
    ctx.scale(this.dpr, this.dpr);

    // Wall backdrop
    const bgGrad = ctx.createLinearGradient(0, 0, 0, h);
    bgGrad.addColorStop(0, theme.skyTop);
    bgGrad.addColorStop(0.66, theme.skyBottom);
    bgGrad.addColorStop(1, '#261309');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, w, h);

    // Subtle arched cafe windows
    const winPositions = [0.22, 0.5, 0.78];
    for (let i = 0; i < winPositions.length; i++) {
      const wx = w * winPositions[i];
      const ww = Math.min(68, w * 0.15);
      const wh = h * 0.44;
      const wy = h * 0.12;

      ctx.save();
      ctx.beginPath();
      ctx.roundRect(wx - ww / 2, wy, ww, wh, [ww / 2, ww / 2, 4, 4]);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.36)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(253, 230, 138, 0.15)';
      ctx.lineWidth = 1.8;
      ctx.stroke();

      ctx.fillStyle = 'rgba(253, 224, 71, 0.42)';
      ctx.fillRect(wx - ww * 0.25, wy + wh * 0.35, 3.5, 3.5);
      ctx.fillRect(wx + ww * 0.12, wy + wh * 0.24, 3, 3);
      ctx.fillRect(wx - ww * 0.04, wy + wh * 0.5, 3.5, 3.5);
      ctx.restore();
    }

    // Hanging Edison pendant lights
    const lampCount = 4;
    for (let i = 0; i < lampCount; i++) {
      const lx = ((i + 0.5) / lampCount) * w;
      const sway = Math.sin(tSec * 1.4 + i * 1.3) * 2.2;
      const ly = 16 + (i % 2) * 4;

      const halo = ctx.createRadialGradient(lx + sway, ly + 4, 2, lx + sway, ly + 4, 30);
      halo.addColorStop(0, x2ProfitActive ? 'rgba(250, 204, 21, 0.48)' : 'rgba(251, 191, 36, 0.26)');
      halo.addColorStop(1, 'rgba(251, 191, 36, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(lx + sway, ly + 4, 30, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#1f120b';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(lx, 0);
      ctx.lineTo(lx + sway, ly);
      ctx.stroke();

      ctx.fillStyle = '#57331f';
      ctx.beginPath();
      ctx.moveTo(lx + sway - 8, ly + 4);
      ctx.lineTo(lx + sway + 8, ly + 4);
      ctx.lineTo(lx + sway + 4, ly - 3);
      ctx.lineTo(lx + sway - 4, ly - 3);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#fde68a';
      ctx.beginPath();
      ctx.arc(lx + sway, ly + 5, 3, 0, Math.PI * 2);
      ctx.fill();
    }

    // Barista behind counter
    const counterY = h * 0.64;
    const bx = Math.max(24, Math.min(w - 24, this._baristaXRatio * w));
    const by = counterY - 4 + Math.sin(tSec * 4) * 1.2;
    ctx.fillStyle = '#3f200f';
    ctx.beginPath();
    ctx.roundRect(bx - 7, by - 14, 14, 14, 4);
    ctx.fill();
    ctx.fillStyle = '#fef3c7';
    ctx.fillRect(bx - 4, by - 10, 8, 9);
    ctx.fillStyle = '#f5d0b5';
    ctx.beginPath();
    ctx.arc(bx, by - 19, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#78350f';
    ctx.beginPath();
    ctx.roundRect(bx - 6, by - 25, 12, 4, 2);
    ctx.fill();

    // Steam puffs
    for (const p of this.steamPuffs) {
      const alpha = Math.max(0, (p.life / p.maxLife) * 0.28);
      ctx.fillStyle = `rgba(255, 248, 238, ${alpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Wooden cafe counter & lower walkway floor
    const floorY = h * 0.94;
    const counterGrad = ctx.createLinearGradient(0, counterY, 0, h * 0.78);
    counterGrad.addColorStop(0, '#8c4f2b');
    counterGrad.addColorStop(0.5, '#6b381b');
    counterGrad.addColorStop(1, '#4b2511');
    ctx.fillStyle = counterGrad;
    ctx.fillRect(0, counterY, w, h * 0.16);

    ctx.fillStyle = '#d99a5b';
    ctx.fillRect(0, counterY, w, 2.5);

    // Cafe floor strip where customers walk
    ctx.fillStyle = '#2d160a';
    ctx.fillRect(0, h * 0.8, w, h * 0.2);

    // 9 Station visual props on the counter
    const count = STATIONS.length;
    const fontSize = Math.max(14, Math.min(20, Math.floor(w / 22)));
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    for (let i = 0; i < count; i++) {
      const def = STATIONS[i];
      const st = stations[i];
      const unlocked = st && st.level > 0;
      const sx = ((i + 0.5) / count) * w;
      const sy = counterY - 10;
      const bob = unlocked && (st.brewing || st.managerHired)
        ? Math.sin(tSec * 5 + i) * 1.8
        : 0;

      ctx.fillStyle = unlocked ? 'rgba(251, 191, 36, 0.25)' : 'rgba(255, 255, 255, 0.07)';
      ctx.beginPath();
      ctx.ellipse(sx, counterY - 1, 12, 3.5, 0, 0, Math.PI * 2);
      ctx.fill();

      if (unlocked) {
        if (st.ready) {
          const pulse = 0.24 + 0.2 * Math.sin(tSec * 6 + i);
          ctx.fillStyle = `rgba(253, 224, 71, ${pulse.toFixed(2)})`;
          ctx.beginPath();
          ctx.arc(sx, sy + bob, 13, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.font = `${fontSize}px "Segoe UI Emoji", "Apple Color Emoji", sans-serif`;
        ctx.fillText(def.icon, sx, sy + bob);

        if (st.managerHired) {
          ctx.fillStyle = '#22c55e';
          ctx.beginPath();
          ctx.arc(sx + 9, sy - 8, 3.3, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#fff';
          ctx.lineWidth = 1;
          ctx.stroke();
        }
      } else {
        ctx.fillStyle = 'rgba(255, 240, 220, 0.26)';
        ctx.font = '700 11px system-ui, sans-serif';
        ctx.fillText('?', sx, sy);
      }
    }

    // Animated customers walking & waiting in front of the counter
    for (const c of this.customers) {
      this._drawCustomer(ctx, c, floorY, tSec);
    }

    // Clickable golden tip tokens on counter
    for (const tok of this.tipTokens) {
      const bobY = tok.y + Math.sin(tSec * 7 + tok.x) * 2.5;
      ctx.save();
      ctx.fillStyle = 'rgba(253, 224, 71, 0.32)';
      ctx.beginPath();
      ctx.arc(tok.x, bobY, 12, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#fbbf24';
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(tok.x, bobY, 7.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#78350f';
      ctx.font = '900 9px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('$', tok.x, bobY + 0.5);
      ctx.restore();
    }

    // Sparks
    for (const p of this.particles) {
      const alpha = Math.max(0, p.life / p.maxLife);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Floating +coins popups
    ctx.font = '800 13px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    for (const pop of this.popups) {
      const alpha = Math.min(1, (pop.life / pop.maxLife) * 1.4);
      ctx.globalAlpha = alpha;
      ctx.lineWidth = 3;
      ctx.strokeStyle = 'rgba(23, 11, 6, 0.85)';
      ctx.strokeText(pop.text, pop.x, pop.y);
      ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, pop.x, pop.y);
    }
    ctx.globalAlpha = 1;

    ctx.restore();
  }
}
