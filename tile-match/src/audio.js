export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.paused = false;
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

  _tone(freqStart, freqEnd, duration, type = 'sine', gainPeak = 0.12, delay = 0) {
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
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playTilePick(dockCount = 1) {
    const pitch = 500 + dockCount * 45;
    this._tone(pitch, pitch * 1.32, 0.075, 'sine', 0.11);
    this._tone(pitch * 1.9, pitch * 2.15, 0.05, 'triangle', 0.035, 0.008);
  }

  playSelect() {
    this._tone(640, 860, 0.07, 'sine', 0.1);
  }

  playInvalid() {
    this._tone(185, 125, 0.09, 'triangle', 0.09);
  }

  playMatch(combo = 1) {
    const step = Math.min(7, Math.max(0, combo - 1));
    const root = 523.25 * Math.pow(1.05946, step);
    const chord = [root, root * 1.25, root * 1.5, root * 2];
    chord.forEach((freq, idx) => {
      this._tone(freq, freq * 1.01, 0.24, 'sine', 0.1, idx * 0.038);
      this._tone(freq * 2, freq * 2, 0.14, 'triangle', 0.025, idx * 0.038 + 0.01);
    });
  }

  playBooster() {
    this._tone(587.33, 880, 0.13, 'sine', 0.1, 0);
    this._tone(880, 1174.66, 0.17, 'triangle', 0.075, 0.065);
  }

  playRevive() {
    const notes = [440, 554.37, 659.25, 880];
    notes.forEach((f, idx) => {
      this._tone(f, f * 1.01, 0.22, 'sine', 0.1, idx * 0.05);
    });
  }

  playLose() {
    const notes = [392, 349.23, 293.66];
    notes.forEach((f, idx) => {
      this._tone(f, f * 0.94, 0.2, 'triangle', 0.09, idx * 0.1);
    });
  }

  playLevelWin() {
    const notes = [523.25, 659.25, 783.99, 987.77, 1174.66, 1567.98];
    notes.forEach((f, idx) => {
      this._tone(f, f, 0.34, 'sine', 0.11, idx * 0.075);
      this._tone(f * 1.5, f * 1.5, 0.2, 'triangle', 0.028, idx * 0.075 + 0.02);
    });
  }
}
