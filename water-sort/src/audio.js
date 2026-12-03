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
    const len = Math.floor(ctx.sampleRate * 0.45);
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this._noiseBuffer = buffer;
    return buffer;
  }

  _tone(freqStart, freqEnd, duration, type = 'sine', gainPeak = 0.14, delay = 0) {
    const ctx = this._ensureCtx();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + duration);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playSelect() {
    this._tone(620, 820, 0.08, 'sine', 0.11);
    this._tone(1240, 1480, 0.06, 'triangle', 0.04, 0.01);
  }

  playDeselect() {
    this._tone(520, 390, 0.07, 'sine', 0.08);
  }

  playInvalid() {
    this._tone(190, 130, 0.09, 'triangle', 0.09);
  }

  playPour(units = 1, dstFillAfter = 1) {
    const ctx = this._ensureCtx();
    if (!ctx) return;

    const count = Math.max(2, units * 2 + 1);
    const dur = 0.18 + units * 0.05;
    const now = ctx.currentTime;

    // Gentle filtered water stream noise
    const src = ctx.createBufferSource();
    src.buffer = this._getNoiseBuffer(ctx);
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = 3.2;
    filter.frequency.setValueAtTime(700, now);
    filter.frequency.exponentialRampToValueAtTime(1350 + dstFillAfter * 120, now + dur);

    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.0001, now);
    nGain.gain.linearRampToValueAtTime(0.065, now + 0.04);
    nGain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    src.connect(filter);
    filter.connect(nGain);
    nGain.connect(ctx.destination);
    src.start(now);
    src.stop(now + dur + 0.02);

    // Rising liquid droplet blips
    const basePitch = 340 + Math.max(0, dstFillAfter - units) * 75;
    for (let i = 0; i < count; i++) {
      const f = basePitch + i * 52;
      this._tone(f * 0.9, f * 1.25, 0.065, 'sine', 0.085, 0.03 + i * (dur / (count + 0.5)));
    }
  }

  playTubeComplete() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, idx) => {
      this._tone(f, f * 1.005, 0.28, 'sine', 0.11, idx * 0.055);
      this._tone(f * 2, f * 2, 0.18, 'triangle', 0.03, idx * 0.055);
    });
  }

  playLevelWin() {
    const notes = [523.25, 659.25, 783.99, 987.77, 1174.66, 1567.98];
    notes.forEach((f, idx) => {
      this._tone(f, f, 0.36, 'sine', 0.11, idx * 0.075);
      this._tone(f * 1.5, f * 1.5, 0.22, 'triangle', 0.025, idx * 0.075 + 0.02);
    });
  }

  playBooster() {
    this._tone(587.33, 880, 0.14, 'sine', 0.11, 0);
    this._tone(880, 1174.66, 0.18, 'triangle', 0.08, 0.07);
  }
}
