const RADIO_STATIONS = [
  { id: 'off', name: 'OFF', tempo: 150, bass: [], lead: [] },
  {
    id: 'synthwave',
    name: 'Synthwave FM',
    tempo: 138,
    wave: 'sawtooth',
    bass: [65.4, 65.4, 77.8, 65.4, 87.3, 87.3, 98.0, 77.8],
    lead: [261.6, 311.1, 392.0, 523.3, 392.0, 311.1, 349.2, 466.2]
  },
  {
    id: 'phonk',
    name: 'Phonk Drift',
    tempo: 118,
    wave: 'square',
    bass: [55.0, 55.0, 65.4, 55.0, 49.0, 55.0, 61.7, 55.0],
    lead: [220.0, 220.0, 261.6, 220.0, 293.7, 261.6, 246.9, 220.0]
  },
  {
    id: 'lofi',
    name: 'Ocean Lo-Fi',
    tempo: 185,
    wave: 'triangle',
    bass: [73.4, 98.0, 87.3, 110.0, 73.4, 98.0, 82.4, 98.0],
    lead: [293.7, 349.2, 440.0, 392.0, 329.6, 392.0, 440.0, 523.3]
  }
];

export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.paused = false;
    this._engineOsc = null;
    this._engineGain = null;
    this.radioStation = 0;
    this._radioStep = 0;
    this._radioTimer = null;
  }

  unlock() {
    if (!this.ctx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (Ctx) this.ctx = new Ctx();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    this._ensureEngineNode();
    this._syncRadioTimer();
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
    this._updateMasterState();
  }

  setPaused(paused) {
    this.paused = Boolean(paused);
    this._updateMasterState();
  }

  _updateMasterState() {
    if (!this.ctx) return;
    if (this.muted || this.paused) {
      if (this._engineGain) {
        this._engineGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.05);
      }
      if (this.paused && this.ctx.state === 'running') {
        this.ctx.suspend().catch(() => {});
      }
    } else if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  _canPlay() {
    return Boolean(this.ctx && !this.muted && !this.paused && this.ctx.state === 'running');
  }

  _ensureEngineNode() {
    if (!this.ctx || this._engineOsc) return;
    try {
      const osc = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.value = 55;
      filter.type = 'lowpass';
      filter.frequency.value = 280;
      gain.gain.value = 0;
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start();
      this._engineOsc = osc;
      this._engineGain = gain;
    } catch {}
  }

  getRadioName() {
    return RADIO_STATIONS[this.radioStation]?.name || 'OFF';
  }

  setRadioStation(idx) {
    this.radioStation = ((idx % RADIO_STATIONS.length) + RADIO_STATIONS.length) % RADIO_STATIONS.length;
    this._radioStep = 0;
    this._syncRadioTimer();
    return { idx: this.radioStation, name: this.getRadioName() };
  }

  cycleRadio() {
    this.unlock();
    return this.setRadioStation(this.radioStation + 1);
  }

  _syncRadioTimer() {
    if (this._radioTimer) {
      clearInterval(this._radioTimer);
      this._radioTimer = null;
    }
    const st = RADIO_STATIONS[this.radioStation];
    if (!st || st.id === 'off') return;
    this._radioTimer = setInterval(() => this._tickRadio(st), st.tempo);
  }

  _tickRadio(st) {
    if (!this._canPlay() || !st.bass.length) return;
    const step = this._radioStep++;
    const now = this.ctx.currentTime;
    const bi = step % st.bass.length;

    // Soft filtered synth bass pulse
    const bOsc = this.ctx.createOscillator();
    const bFilt = this.ctx.createBiquadFilter();
    const bGain = this.ctx.createGain();
    bOsc.type = 'sawtooth';
    bOsc.frequency.value = st.bass[bi];
    bFilt.type = 'lowpass';
    bFilt.frequency.value = 340;
    bGain.gain.setValueAtTime(0.032, now);
    bGain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    bOsc.connect(bFilt);
    bFilt.connect(bGain);
    bGain.connect(this.ctx.destination);
    bOsc.start(now);
    bOsc.stop(now + 0.12);

    // Subtle arpeggio lead every 2nd step
    if (step % 2 === 0 && st.lead.length) {
      const lOsc = this.ctx.createOscillator();
      const lGain = this.ctx.createGain();
      lOsc.type = st.wave || 'triangle';
      lOsc.frequency.value = st.lead[(step >> 1) % st.lead.length];
      lGain.gain.setValueAtTime(0.02, now);
      lGain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      lOsc.connect(lGain);
      lGain.connect(this.ctx.destination);
      lOsc.start(now);
      lOsc.stop(now + 0.17);
    }
  }

  updateEngine(active, speedRatio = 0, isAir = false) {
    if (!this.ctx || !this._engineGain || !this._engineOsc) return;
    const now = this.ctx.currentTime;
    if (!active || this.muted || this.paused || this.ctx.state !== 'running') {
      this._engineGain.gain.setTargetAtTime(0, now, 0.08);
      return;
    }
    const baseFreq = isAir ? 92 : 48;
    const freq = baseFreq + Math.min(1.5, Math.abs(speedRatio)) * (isAir ? 65 : 115);
    this._engineOsc.frequency.setTargetAtTime(freq, now, 0.06);
    this._engineGain.gain.setTargetAtTime(0.03, now, 0.08);
  }

  playShot(weaponId = 'pistol') {
    if (!this._canPlay()) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    if (weaponId === 'railgun') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(920, now);
      osc.frequency.exponentialRampToValueAtTime(160, now + 0.16);
      gain.gain.setValueAtTime(0.14, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.17);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.18);
      return;
    }

    osc.type = weaponId === 'rpg' || weaponId === 'cannon' ? 'triangle' : 'square';
    const startF = weaponId === 'rpg' || weaponId === 'cannon' ? 180 : weaponId === 'shotgun' ? 240 : 420;
    const dur = weaponId === 'rpg' || weaponId === 'cannon' ? 0.28 : 0.09;
    osc.frequency.setValueAtTime(startF, now);
    osc.frequency.exponentialRampToValueAtTime(55, now + dur);
    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.01);
  }

  playExplosion() {
    if (!this._canPlay()) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(125, now);
    osc.frequency.exponentialRampToValueAtTime(24, now + 0.42);
    gain.gain.setValueAtTime(0.22, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.44);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.45);
  }

  playCash() {
    if (!this._canPlay()) return;
    const now = this.ctx.currentTime;
    [660, 880, 1175].forEach((freq, idx) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.05);
      gain.gain.setValueAtTime(0.09, now + idx * 0.05);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.05 + 0.14);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now + idx * 0.05);
      osc.stop(now + idx * 0.05 + 0.15);
    });
  }

  playHorn() {
    if (!this._canPlay()) return;
    const now = this.ctx.currentTime;
    [340, 425].forEach((freq) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.06, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.24);
    });
  }

  playDriftScreech() {
    if (!this._canPlay()) return;
    const nowMs = performance.now();
    if (nowMs - (this._lastScreech || 0) < 380) return;
    this._lastScreech = nowMs;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(980 + Math.random() * 140, now);
    osc.frequency.exponentialRampToValueAtTime(640, now + 0.14);
    gain.gain.setValueAtTime(0.032, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.16);
  }

  playSmash() {
    if (!this._canPlay()) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(160, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.12);
    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.14);
  }

  playNitroPop() {
    if (!this._canPlay()) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(180, now);
    osc.frequency.exponentialRampToValueAtTime(520, now + 0.18);
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.21);
  }
}
