const SCALE_FREQS = [
  523.25, // C5
  587.33, // D5
  659.25, // E5
  783.99, // G5
  880.0,  // A5
  1046.5, // C6
  1174.66,// D6
  1318.51,// E6
  1567.98 // G6
];

export class SoundManager {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this._suspended = false;
  }

  _ensureContext() {
    if (this.muted) return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended' && !this._suspended) {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  unlock() {
    this._ensureContext();
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
    if (this.muted && this.ctx && this.ctx.state === 'running') {
      this.ctx.suspend().catch(() => {});
    } else if (!this.muted && this.ctx && this.ctx.state === 'suspended' && !this._suspended) {
      this.ctx.resume().catch(() => {});
    }
  }

  pause() {
    this._suspended = true;
    if (this.ctx && this.ctx.state === 'running') {
      this.ctx.suspend().catch(() => {});
    }
  }

  resume() {
    this._suspended = false;
    if (!this.muted && this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  _tone({ freq = 520, freqEnd = null, type = 'sine', duration = 0.1, gain = 0.12, delay = 0 } = {}) {
    const ctx = this._ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (freqEnd) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + duration);
    }

    amp.gain.setValueAtTime(0.0001, now);
    amp.gain.linearRampToValueAtTime(gain, now + 0.012);
    amp.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(amp);
    amp.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playNote(stepIndex = 0) {
    const freq = SCALE_FREQS[Math.min(SCALE_FREQS.length - 1, Math.max(0, stepIndex))];
    this._tone({
      freq,
      type: 'triangle',
      duration: 0.11,
      gain: 0.14
    });
  }

  playBacktrack() {
    this._tone({
      freq: 360,
      freqEnd: 290,
      type: 'sine',
      duration: 0.07,
      gain: 0.08
    });
  }

  playWordFound() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, idx) => {
      this._tone({
        freq: f,
        type: 'triangle',
        duration: 0.18,
        gain: 0.12,
        delay: idx * 0.045
      });
    });
  }

  playBonusWord() {
    const notes = [659.25, 880.0, 1174.66, 1318.51];
    notes.forEach((f, idx) => {
      this._tone({
        freq: f,
        type: 'sine',
        duration: 0.16,
        gain: 0.11,
        delay: idx * 0.04
      });
    });
  }

  playHint() {
    this._tone({ freq: 783.99, type: 'sine', duration: 0.14, gain: 0.11, delay: 0 });
    this._tone({ freq: 1174.66, type: 'sine', duration: 0.18, gain: 0.11, delay: 0.06 });
  }

  playCoin() {
    this._tone({ freq: 987.77, type: 'sine', duration: 0.09, gain: 0.12, delay: 0 });
    this._tone({ freq: 1318.51, type: 'sine', duration: 0.16, gain: 0.12, delay: 0.055 });
  }

  playMiss() {
    this._tone({
      freq: 210,
      freqEnd: 150,
      type: 'sine',
      duration: 0.11,
      gain: 0.09
    });
  }

  playTap() {
    this._tone({
      freq: 620,
      freqEnd: 460,
      type: 'sine',
      duration: 0.05,
      gain: 0.07
    });
  }

  playLevelWin() {
    const fanfare = [
      { f: 523.25, d: 0.16, t: 0 },
      { f: 659.25, d: 0.16, t: 0.08 },
      { f: 783.99, d: 0.16, t: 0.16 },
      { f: 1046.5, d: 0.34, t: 0.25 },
      { f: 880.0, d: 0.14, t: 0.42 },
      { f: 1046.5, d: 0.42, t: 0.54 }
    ];
    for (const n of fanfare) {
      this._tone({
        freq: n.f,
        type: 'triangle',
        duration: n.d,
        gain: 0.13,
        delay: n.t
      });
    }
  }
}
