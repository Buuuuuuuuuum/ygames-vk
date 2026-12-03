export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.paused = false;
  }

  _ensureCtx() {
    if (this.muted || this.paused) return null;
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  unlock() {
    this._ensureCtx();
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
    if (this.muted && this.ctx && this.ctx.state === 'running') {
      this.ctx.suspend().catch(() => {});
    } else if (!this.muted && !this.paused && this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  pause() {
    this.paused = true;
    if (this.ctx && this.ctx.state === 'running') {
      this.ctx.suspend().catch(() => {});
    }
  }

  resume() {
    this.paused = false;
    if (!this.muted && this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  _tone(freq, dur = 0.1, type = 'sine', vol = 0.12, delay = 0, endFreq = null) {
    const ctx = this._ensureCtx();
    if (!ctx) return;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), t0 + dur);
    }
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.linearRampToValueAtTime(vol, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  playBrewTap() {
    this._tone(420, 0.06, 'triangle', 0.08, 0, 560);
  }

  playCollect() {
    this._tone(784, 0.08, 'sine', 0.1, 0, 988);
    this._tone(1174, 0.11, 'triangle', 0.09, 0.045, 1318);
  }

  playUpgrade() {
    this._tone(523.25, 0.09, 'triangle', 0.11, 0);
    this._tone(659.25, 0.1, 'triangle', 0.11, 0.05);
    this._tone(783.99, 0.14, 'sine', 0.12, 0.1);
  }

  playManager() {
    this._tone(440, 0.1, 'triangle', 0.1, 0);
    this._tone(554.37, 0.1, 'triangle', 0.1, 0.06);
    this._tone(659.25, 0.12, 'triangle', 0.11, 0.12);
    this._tone(880, 0.22, 'sine', 0.12, 0.18);
  }

  playVip() {
    this._tone(659.25, 0.1, 'sine', 0.1, 0);
    this._tone(987.77, 0.14, 'sine', 0.11, 0.08);
    this._tone(1318.5, 0.18, 'triangle', 0.09, 0.15);
  }

  playBoost() {
    this._tone(392, 0.12, 'sawtooth', 0.06, 0, 784);
    this._tone(784, 0.16, 'triangle', 0.1, 0.08, 1174);
  }

  playPrestige() {
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((n, idx) => {
      this._tone(n, 0.2, 'triangle', 0.11, idx * 0.07);
    });
  }

  playPurchase() {
    this._tone(587.33, 0.09, 'sine', 0.12, 0);
    this._tone(880, 0.11, 'sine', 0.12, 0.06);
    this._tone(1174.66, 0.2, 'triangle', 0.13, 0.12);
  }
}
