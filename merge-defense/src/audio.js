export class SoundManager {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.paused = false;
    this._lastShotAt = 0;
    this._lastHitAt = 0;
  }

  unlock() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended' && !this.paused) {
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
      if (this.ctx.state === 'running') {
        this.ctx.suspend().catch(() => {});
      }
    } else if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  _canPlay() {
    return Boolean(this.ctx && !this.muted && !this.paused && this.ctx.state === 'running');
  }

  _tone({
    freq = 440,
    endFreq = null,
    type = 'sine',
    duration = 0.08,
    gain = 0.08,
    delay = 0
  }) {
    if (!this._canPlay()) return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const amp = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq && endFreq > 0) {
      osc.frequency.exponentialRampToValueAtTime(endFreq, now + duration);
    }

    amp.gain.setValueAtTime(0.0001, now);
    amp.gain.linearRampToValueAtTime(gain, now + 0.008);
    amp.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(amp);
    amp.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playClick() {
    this._tone({ freq: 580, endFreq: 420, type: 'triangle', duration: 0.045, gain: 0.05 });
  }

  playBuy() {
    this._tone({ freq: 440, endFreq: 660, type: 'triangle', duration: 0.07, gain: 0.07 });
    this._tone({ freq: 660, endFreq: 880, type: 'sine', duration: 0.09, gain: 0.06, delay: 0.045 });
  }

  playMerge(tier = 2) {
    const base = 360 + Math.min(tier, 12) * 32;
    this._tone({ freq: base, endFreq: base * 1.25, type: 'triangle', duration: 0.09, gain: 0.08 });
    this._tone({ freq: base * 1.25, endFreq: base * 1.5, type: 'sine', duration: 0.13, gain: 0.08, delay: 0.06 });
    this._tone({ freq: base * 1.5, endFreq: base * 2, type: 'sine', duration: 0.16, gain: 0.06, delay: 0.12 });
  }

  playShoot(style = 'arrow') {
    const now = performance.now();
    if (now - this._lastShotAt < 48) return;
    this._lastShotAt = now;

    if (style === 'cannon' || style === 'mortar') {
      this._tone({ freq: 180, endFreq: 55, type: 'sawtooth', duration: 0.09, gain: 0.045 });
    } else if (style === 'laser' || style === 'pierce') {
      this._tone({ freq: 920, endFreq: 340, type: 'sine', duration: 0.06, gain: 0.03 });
    } else if (style === 'chain') {
      this._tone({ freq: 1120, endFreq: 560, type: 'square', duration: 0.045, gain: 0.025 });
    } else {
      this._tone({ freq: 620, endFreq: 280, type: 'triangle', duration: 0.045, gain: 0.028 });
    }
  }

  playCrit() {
    const now = performance.now();
    if (now - this._lastHitAt < 65) return;
    this._lastHitAt = now;
    this._tone({ freq: 880, endFreq: 1320, type: 'triangle', duration: 0.07, gain: 0.045 });
  }

  playEnemyDie(isBoss = false) {
    if (isBoss) {
      this._tone({ freq: 220, endFreq: 65, type: 'sawtooth', duration: 0.35, gain: 0.11 });
      this._tone({ freq: 523, endFreq: 784, type: 'triangle', duration: 0.25, gain: 0.09, delay: 0.12 });
      this._tone({ freq: 784, endFreq: 1046, type: 'sine', duration: 0.3, gain: 0.09, delay: 0.24 });
    } else {
      this._tone({ freq: 310, endFreq: 120, type: 'triangle', duration: 0.07, gain: 0.04 });
    }
  }

  playBastionHit() {
    this._tone({ freq: 150, endFreq: 62, type: 'sawtooth', duration: 0.12, gain: 0.075 });
  }

  playWaveStart(isBossWave = false) {
    if (isBossWave) {
      this._tone({ freq: 196, endFreq: 147, type: 'sawtooth', duration: 0.22, gain: 0.09 });
      this._tone({ freq: 294, endFreq: 220, type: 'sawtooth', duration: 0.26, gain: 0.08, delay: 0.18 });
    } else {
      this._tone({ freq: 440, endFreq: 587, type: 'triangle', duration: 0.1, gain: 0.06 });
      this._tone({ freq: 587, endFreq: 880, type: 'sine', duration: 0.12, gain: 0.05, delay: 0.08 });
    }
  }

  playOrbitalStrike() {
    this._tone({ freq: 1200, endFreq: 95, type: 'sawtooth', duration: 0.42, gain: 0.12 });
    this._tone({ freq: 240, endFreq: 48, type: 'square', duration: 0.48, gain: 0.1, delay: 0.08 });
  }

  playUpgrade() {
    this._tone({ freq: 523, endFreq: 659, type: 'triangle', duration: 0.09, gain: 0.08 });
    this._tone({ freq: 659, endFreq: 1046, type: 'sine', duration: 0.14, gain: 0.08, delay: 0.07 });
  }

  playPurchase() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this._tone({ freq: n, type: 'sine', duration: 0.16, gain: 0.08, delay: idx * 0.065 });
    });
  }

  playRevive() {
    const notes = [392, 523.25, 659.25, 783.99];
    notes.forEach((n, idx) => {
      this._tone({ freq: n, type: 'triangle', duration: 0.18, gain: 0.09, delay: idx * 0.07 });
    });
  }

  playGameOver() {
    this._tone({ freq: 330, endFreq: 220, type: 'sawtooth', duration: 0.22, gain: 0.08 });
    this._tone({ freq: 220, endFreq: 110, type: 'sawtooth', duration: 0.34, gain: 0.08, delay: 0.18 });
  }
}
