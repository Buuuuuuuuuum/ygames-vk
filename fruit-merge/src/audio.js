const PENTATONIC = [
  261.63, // C4
  293.66, // D4
  329.63, // E4
  392.00, // G4
  440.00, // A4
  523.25, // C5
  587.33, // D5
  659.25, // E5
  783.99, // G5
  880.00, // A5
  1046.50 // C6
];

export class SoundManager {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.paused = false;
    this._lastBounceAt = 0;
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
    this._tone(620, 820, 0.055, 'sine', 0.1, now);
  }

  playDrop() {
    if (!this._canPlay()) return;
    const now = this.ctx.currentTime;
    this._tone(420, 190, 0.09, 'sine', 0.14, now);
  }

  playBounce(intensity = 0.5) {
    if (!this._canPlay()) return;
    const perfNow = performance.now();
    if (perfNow - this._lastBounceAt < 65) return;
    this._lastBounceAt = perfNow;

    const gain = Math.min(0.11, Math.max(0.02, intensity * 0.09));
    const now = this.ctx.currentTime;
    this._tone(160 + intensity * 60, 95, 0.06, 'triangle', gain, now);
  }

  playMerge(tier, combo = 1) {
    if (!this._canPlay()) return;
    const now = this.ctx.currentTime;
    const baseFreq = PENTATONIC[Math.min(tier, PENTATONIC.length - 1)];
    const comboMult = Math.pow(2, Math.min(Math.max(0, combo - 1), 6) / 12);
    const freq = baseFreq * comboMult;

    // Marimba-like chime
    this._tone(freq, freq * 1.01, 0.22, 'sine', 0.2, now);
    this._tone(freq * 2, freq * 2.02, 0.12, 'triangle', 0.08, now);
    // Crisp pop transient
    this._tone(freq * 0.65, freq * 1.45, 0.07, 'sine', 0.14, now);
  }

  playHammer() {
    if (!this._canPlay()) return;
    const now = this.ctx.currentTime;
    this._tone(240, 65, 0.16, 'sawtooth', 0.16, now);
    this._tone(520, 180, 0.11, 'square', 0.09, now + 0.02);
  }

  playShake() {
    if (!this._canPlay()) return;
    const now = this.ctx.currentTime;
    for (let i = 0; i < 4; i++) {
      const t = now + i * 0.065;
      this._tone(130 + i * 25, 90, 0.06, 'triangle', 0.12, t);
    }
  }

  playUpgrade() {
    if (!this._canPlay()) return;
    const now = this.ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
      this._tone(f, f * 1.03, 0.14, 'sine', 0.13, now + idx * 0.05);
    });
  }

  playGameOver() {
    if (!this._canPlay()) return;
    const now = this.ctx.currentTime;
    const notes = [392.0, 349.23, 311.13, 261.63];
    notes.forEach((f, idx) => {
      this._tone(f, f * 0.96, 0.22, 'triangle', 0.15, now + idx * 0.12);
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
    gain.gain.linearRampToValueAtTime(peakGain, startTime + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start(startTime);
    osc.stop(startTime + duration + 0.02);
  }
}
