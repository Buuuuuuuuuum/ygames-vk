export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.paused = false;
    this._noiseBuffer = null;
  }

  _ensureCtx() {
    if (this.muted || this.paused) return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  unlock() {
    const ctx = this._ensureCtx();
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
    this._syncState();
  }

  setPaused(paused) {
    this.paused = Boolean(paused);
    this._syncState();
  }

  _syncState() {
    if (!this.ctx) return;
    if (this.muted || this.paused) {
      if (this.ctx.state === 'running') {
        this.ctx.suspend().catch(() => {});
      }
    } else if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  _getNoiseBuffer(ctx) {
    if (this._noiseBuffer) return this._noiseBuffer;
    const len = Math.floor(ctx.sampleRate * 0.5);
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this._noiseBuffer = buffer;
    return buffer;
  }

  _tone(freqStart, freqEnd, duration, type = 'sine', gainPeak = 0.13, delay = 0) {
    const ctx = this._ensureCtx();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(40, freqStart), now);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + duration);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  _noiseSweep(freqStart, freqEnd, qVal, duration, gainPeak = 0.09, delay = 0) {
    const ctx = this._ensureCtx();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const src = ctx.createBufferSource();
    src.buffer = this._getNoiseBuffer(ctx);

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = qVal;
    filter.frequency.setValueAtTime(Math.max(60, freqStart), now);
    filter.frequency.exponentialRampToValueAtTime(Math.max(60, freqEnd), now + duration);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
    src.stop(now + duration + 0.02);
  }

  playLaunch(isLaser = false) {
    if (isLaser) {
      this._tone(920, 320, 0.14, 'sawtooth', 0.09);
      this._tone(1320, 680, 0.11, 'sine', 0.08, 0.01);
      return;
    }
    this._noiseSweep(500, 1900, 2.2, 0.11, 0.08);
    this._tone(240, 560, 0.09, 'sine', 0.1);
  }

  playBounce() {
    this._tone(880, 540, 0.055, 'triangle', 0.09);
    this._tone(1340, 960, 0.035, 'sine', 0.05);
  }

  playSnap() {
    this._tone(280, 200, 0.06, 'sine', 0.08);
  }

  playSwap() {
    this._tone(480, 640, 0.055, 'sine', 0.08);
    this._tone(680, 860, 0.055, 'triangle', 0.06, 0.035);
  }

  playSelect() {
    this._tone(620, 820, 0.075, 'sine', 0.1);
  }

  playInvalid() {
    this._tone(200, 140, 0.09, 'triangle', 0.09);
  }

  playPopChain(count = 3, combo = 1) {
    const cap = Math.min(10, Math.max(1, count));
    const comboBoost = Math.min(6, Math.max(0, combo - 1)) * 45;
    for (let i = 0; i < cap; i++) {
      const f = 430 * Math.pow(1.085, i) + comboBoost;
      const d = i * 0.038;
      this._tone(f * 0.85, f * 1.38, 0.09, 'sine', 0.1, d);
      this._tone(f * 1.9, f * 2.2, 0.05, 'triangle', 0.04, d + 0.008);
    }
  }

  playDropPlinks(count = 1) {
    const cap = Math.min(8, Math.max(1, count));
    for (let i = 0; i < cap; i++) {
      const f = 580 + (i % 4) * 115;
      this._tone(f, f * 1.12, 0.1, 'sine', 0.075, 0.04 + i * 0.045);
    }
  }

  playBucketHit(bonus = 50) {
    const f = bonus >= 250 ? 1046.5 : bonus >= 100 ? 880 : 698.46;
    this._tone(f, f * 1.04, 0.16, 'sine', 0.09);
    this._tone(f * 1.5, f * 1.5, 0.1, 'triangle', 0.04, 0.02);
  }

  playFireball() {
    this._tone(160, 42, 0.36, 'sawtooth', 0.14);
    this._tone(110, 40, 0.42, 'sine', 0.16);
    this._noiseSweep(900, 140, 1.1, 0.38, 0.14);
  }

  playRainbow() {
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51];
    notes.forEach((f, idx) => {
      this._tone(f, f * 1.05, 0.18, 'sine', 0.085, idx * 0.035);
    });
  }

  playBooster() {
    this._tone(587.33, 880, 0.13, 'sine', 0.11, 0);
    this._tone(880, 1174.66, 0.16, 'triangle', 0.08, 0.06);
  }

  playLevelWin() {
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98];
    notes.forEach((f, idx) => {
      this._tone(f, f, 0.34, 'sine', 0.11, idx * 0.07);
      this._tone(f * 1.5, f * 1.5, 0.2, 'triangle', 0.03, idx * 0.07 + 0.015);
    });
  }

  playGameOver() {
    const notes = [392.0, 349.23, 311.13, 246.94];
    notes.forEach((f, idx) => {
      this._tone(f, f * 0.96, 0.22, 'triangle', 0.09, idx * 0.09);
    });
  }
}
