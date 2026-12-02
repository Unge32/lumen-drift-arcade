// procedural-soundscape.js — all WebAudio synthesis, zero audio files.
// Pickup blip rises one semitone per combo step; graze shimmer; hit thud; dash whoosh;
// wave-clear arpeggio; game-over descent; low ambient drone. M toggles mute.
export class ProceduralSoundscape {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
    this.droneStarted = false;
  }

  ensureContext() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return true;
    }
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return false;
      this.ctx = new AudioContext();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.5;
      this.master.connect(this.ctx.destination);
      return true;
    } catch (err) {
      return false;
    }
  }

  unlock() {
    if (this.ensureContext()) this.startDrone();
  }

  setMuted(muted) {
    this.muted = muted;
    if (this.master) this.master.gain.value = muted ? 0 : 0.5;
  }

  tone(freq, seconds, type, volume, when = 0) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + when;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0, t0);
    gain.gain.linearRampToValueAtTime(volume, t0 + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + seconds);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(t0);
    osc.stop(t0 + seconds + 0.05);
  }

  noiseBurst(seconds, volume, filterFreq, sweepTo) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime;
    const length = Math.max(1, Math.floor(this.ctx.sampleRate * seconds));
    const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
    const source = this.ctx.createBufferSource();
    source.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(filterFreq, t0);
    if (sweepTo) filter.frequency.exponentialRampToValueAtTime(sweepTo, t0 + seconds);
    filter.Q.value = 1.1;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(volume, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + seconds);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    source.start(t0);
    source.stop(t0 + seconds);
  }

  pickupBlip(combo) {
    if (!this.ensureContext()) return;
    const freq = 660 * Math.pow(2, (combo - 1) / 12);
    this.tone(freq, 0.08, 'sine', 0.35);
  }

  grazeShimmer() {
    if (!this.ensureContext()) return;
    this.tone(1320, 0.12, 'triangle', 0.12);
    this.tone(1760, 0.1, 'triangle', 0.06, 0.03);
  }

  hitThud() {
    if (!this.ensureContext()) return;
    this.tone(90, 0.25, 'sine', 0.5);
    this.noiseBurst(0.2, 0.3, 300);
  }

  dashWhoosh() {
    if (!this.ensureContext()) return;
    this.noiseBurst(0.18, 0.28, 500, 2400);
  }

  waveClearArpeggio() {
    if (!this.ensureContext()) return;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, i) => this.tone(freq, 0.22, 'sine', 0.3, i * 0.09));
  }

  gameOverPhrase() {
    if (!this.ensureContext()) return;
    const notes = [440, 349.23, 293.66, 220];
    notes.forEach((freq, i) => this.tone(freq, 0.4, 'triangle', 0.3, i * 0.28));
  }

  startDrone() {
    if (!this.ctx || this.droneStarted || this.muted) return;
    this.droneStarted = true;
    try {
      const gain = this.ctx.createGain();
      gain.gain.value = 0.05;
      gain.connect(this.master);
      const oscA = this.ctx.createOscillator();
      oscA.type = 'sine';
      oscA.frequency.value = 55;
      oscA.connect(gain);
      oscA.start();
      const oscB = this.ctx.createOscillator();
      oscB.type = 'sine';
      oscB.frequency.value = 82.5;
      oscB.connect(gain);
      oscB.start();
    } catch (err) {
      this.droneStarted = false;
    }
  }
}
