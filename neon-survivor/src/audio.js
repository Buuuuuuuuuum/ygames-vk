const GEM_SCALE = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];

export class SoundManager {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.paused = false;
    this._lastShootAt = 0;
    this._lastHitAt = 0;
    this._lastGemAt = 0;
    this._gemStep = 0;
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
    this._tone(600, 820, 0.045, 'sine', 0.08, now);
  }

  playBuy() {
    if (!this._canPlay()) return;
    const now = this.ctx.currentTime;
    this._tone(523.25, 659.25, 0.08, 'triangle', 0.12, now);
    this._tone(783.99, 1046.5, 0.13, 'sine', 0.12, now + 0.06);
  }

  playShoot() {
    if (!this._canPlay()) return;
    const now = this.ctx.currentTime;
    if (now - this._lastShootAt < 0.055) return;
    this._lastShootAt = now;
    this._tone(740, 260, 0.055, 'triangle', 0.045, now);
  }

  playHit() {
    if (!this._canPlay()) return;
    const now = this.ctx.currentTime;
    if (now - this._lastHitAt < 0.05) return;
    this._lastHitAt = now;
    this._tone(210, 95, 0.04, 'square', 0.035, now);
  }

  playKill() {
    if (!this._canPlay()) return;
    const now = this.ctx.currentTime;
    this._tone(360, 140, 0.08, 'sawtooth', 0.055, now);
  }

  playGem() {
    if (!this._canPlay()) return;
    const now = this.ctx.currentTime;
    if (now - this._lastGemAt < 0.045) return;
    if (now - this._lastGemAt > 0.45) {
      this._gemStep = 0;
    } else {
      this._gemStep = (this._gemStep + 1) % GEM_SCALE.length;
    }
    this._lastGemAt = now;
    const f = GEM_SCALE[this._gemStep];
    this._tone(f, f * 1.12, 0.075, 'sine', 0.065, now);
  }

  playGold() {
    if (!this._canPlay()) return;
    const now = this.ctx.currentTime;
    this._tone(987.77, 1318.51, 0.09, 'sine', 0.09, now);
  }

  playPulse() {
    if (!this._canPlay()) return;
    const now = this.ctx.currentTime;
    this._tone(160, 55, 0.22, 'sawtooth', 0.11, now);
    this._tone(320, 120, 0.16, 'sine', 0.08, now);
  }

  playLightning() {
    if (!this._canPlay()) return;
    const now = this.ctx.currentTime;
    this._tone(1150, 320, 0.12, 'sawtooth', 0.08, now);
    this._tone(880, 1400, 0.08, 'square', 0.04, now + 0.03);
  }

  playHurt() {
    if (!this._canPlay()) return;
    const now = this.ctx.currentTime;
    this._tone(150, 65, 0.12, 'sawtooth', 0.11, now);
  }

  playLevelUp() {
    if (!this._canPlay()) return;
    const now = this.ctx.currentTime;
    [440, 554.37, 659.25, 880].forEach((f, i) => {
      this._tone(f, f * 1.03, 0.16, 'sine', 0.11, now + i * 0.055);
    });
  }

  playBossAlert() {
    if (!this._canPlay()) return;
    const now = this.ctx.currentTime;
    this._tone(140, 220, 0.22, 'sawtooth', 0.13, now);
    this._tone(140, 260, 0.28, 'sawtooth', 0.13, now + 0.24);
  }

  playRevive() {
    if (!this._canPlay()) return;
    const now = this.ctx.currentTime;
    [392, 523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      this._tone(f, f * 1.04, 0.2, 'triangle', 0.12, now + i * 0.05);
    });
  }

  playGameOver() {
    if (!this._canPlay()) return;
    const now = this.ctx.currentTime;
    [392.0, 329.63, 277.18, 220.0].forEach((f, i) => {
      this._tone(f, f * 0.94, 0.2, 'triangle', 0.12, now + i * 0.1);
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
    gain.gain.linearRampToValueAtTime(peakGain, startTime + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start(startTime);
    osc.stop(startTime + duration + 0.02);
  }
}
