const PENTATONIC = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25, 783.99, 880.0];

export class SoundManager {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.paused = false;
  }

  unlock() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended' && !this.paused) {
      this.ctx.resume().catch(() => {});
    }
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
  }

  setPaused(paused) {
    this.paused = Boolean(paused);
    if (!this.ctx) return;
    if (this.paused) {
      this.ctx.suspend().catch(() => {});
    } else if (!this.muted) {
      this.ctx.resume().catch(() => {});
    }
  }

  _canPlay() {
    return Boolean(!this.muted && !this.paused && this.ctx && this.ctx.state === 'running');
  }

  playClick() {
    if (!this._canPlay()) return;
    const now = this.ctx.currentTime;
    this._tone(580, 780, 0.05, 'sine', 0.09, now);
  }

  playPickup() {
    if (!this._canPlay()) return;
    const now = this.ctx.currentTime;
    this._tone(340, 520, 0.055, 'sine', 0.1, now);
  }

  playPlace() {
    if (!this._canPlay()) return;
    const now = this.ctx.currentTime;
    this._tone(240, 140, 0.08, 'triangle', 0.15, now);
    this._tone(480, 320, 0.05, 'sine', 0.07, now);
  }

  playClear(lines = 1, streak = 1) {
    if (!this._canPlay()) return;
    const now = this.ctx.currentTime;
    const baseIdx = Math.min(PENTATONIC.length - 3, Math.max(0, streak - 1));
    const count = Math.min(4, Math.max(1, lines + 1));

    for (let i = 0; i < count; i++) {
      const freq = PENTATONIC[Math.min(PENTATONIC.length - 1, baseIdx + i)];
      this._tone(freq, freq * 1.03, 0.2, 'sine', 0.16, now + i * 0.045);
      this._tone(freq * 2, freq * 2.02, 0.12, 'triangle', 0.06, now + i * 0.045);
    }
  }

  playBomb() {
    if (!this._canPlay()) return;
    const now = this.ctx.currentTime;
    this._tone(180, 45, 0.26, 'sawtooth', 0.2, now);
    this._tone(320, 90, 0.18, 'triangle', 0.14, now + 0.02);
  }

  playBolt() {
    if (!this._canPlay()) return;
    const now = this.ctx.currentTime;
    this._tone(960, 280, 0.18, 'sawtooth', 0.14, now);
    this._tone(660, 1080, 0.14, 'sine', 0.12, now + 0.04);
  }

  playReroll() {
    if (!this._canPlay()) return;
    const now = this.ctx.currentTime;
    [392.0, 523.25, 659.25].forEach((f, idx) => {
      this._tone(f, f * 1.05, 0.1, 'sine', 0.11, now + idx * 0.045);
    });
  }

  playWin() {
    if (!this._canPlay()) return;
    const now = this.ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
      this._tone(f, f * 1.02, 0.2, 'sine', 0.14, now + idx * 0.08);
    });
  }

  playPerfectClear() {
    if (!this._canPlay()) return;
    const now = this.ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 987.77, 1174.66, 1567.98];
    notes.forEach((f, idx) => {
      this._tone(f, f * 1.015, 0.28, 'sine', 0.15, now + idx * 0.055);
      this._tone(f * 1.5, f * 1.51, 0.14, 'triangle', 0.05, now + idx * 0.055);
    });
  }

  playGameOver() {
    if (!this._canPlay()) return;
    const now = this.ctx.currentTime;
    [392.0, 349.23, 311.13, 261.63].forEach((f, idx) => {
      this._tone(f, f * 0.96, 0.22, 'triangle', 0.14, now + idx * 0.11);
    });
  }

  _tone(freqStart, freqEnd, duration, type, peakGain, startTime) {
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(30, freqStart), startTime);
    osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqEnd), startTime + duration);

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(peakGain, startTime + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start(startTime);
    osc.stop(startTime + duration + 0.02);
  }
}
