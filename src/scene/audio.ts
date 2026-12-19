// Pentatonic sky-sanctuary scale (C major pentatonic across octaves)
const CHIME_NOTES = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25, 783.99];

export class SkyAudio {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private enabled = false;

  public isEnabled(): boolean {
    return this.enabled;
  }

  public toggle(): boolean {
    if (!this.ctx) {
      this.init();
    }
    this.enabled = !this.enabled;
    if (this.ctx && this.masterGain) {
      if (this.enabled && this.ctx.state === "suspended") {
        this.ctx.resume().catch(() => {});
      }
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(this.enabled ? 0.65 : 0.0, now, 0.35);
      if (this.enabled) {
        this.playChime(5, 0.14);
      }
    }
    return this.enabled;
  }

  private init(): void {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    const masterGain = ctx.createGain();
    masterGain.gain.value = 0;
    masterGain.connect(ctx.destination);

    // Gentle high-altitude breeze via filtered noise loop
    const bufferSize = ctx.sampleRate * 4;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.950 * b2 + white * 0.048;
      data[i] = (b0 + b1 + b2 + white * 0.015) * 0.4;
    }

    const noiseSrc = ctx.createBufferSource();
    noiseSrc.buffer = buffer;
    noiseSrc.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = 340;
    filter.Q.value = 0.65;

    // Subtle LFO modulating breeze pitch
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.09;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 140;
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);
    lfo.start();

    const windGain = ctx.createGain();
    windGain.gain.value = 0.18;

    noiseSrc.connect(filter);
    filter.connect(windGain);
    windGain.connect(masterGain);
    noiseSrc.start();

    this.ctx = ctx;
    this.masterGain = masterGain;
  }

  public playChime(noteIndex?: number, volume = 0.18): void {
    if (!this.enabled || !this.ctx || !this.masterGain) return;
    if (this.ctx.state === "suspended") return;

    const freq =
      CHIME_NOTES[
        noteIndex !== undefined
          ? Math.abs(noteIndex) % CHIME_NOTES.length
          : Math.floor(Math.random() * CHIME_NOTES.length)
      ];
    const now = this.ctx.currentTime;

    // Fundamental + airy harmonic overtone
    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    osc1.type = "sine";
    osc2.type = "triangle";
    osc1.frequency.setValueAtTime(freq, now);
    osc2.frequency.setValueAtTime(freq * 2.002, now);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(volume, now + 0.025);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 2.8);

    const g2 = this.ctx.createGain();
    g2.gain.value = 0.18;

    osc1.connect(g);
    osc2.connect(g2);
    g2.connect(g);
    g.connect(this.masterGain);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + 2.9);
    osc2.stop(now + 2.9);
  }

  public playDiscoveryChord(): void {
    if (!this.enabled) return;
    const notes = [2, 4, 5, 7];
    notes.forEach((n, idx) => {
      setTimeout(() => this.playChime(n, 0.13), idx * 140);
    });
  }

  public dispose(): void {
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
      this.masterGain = null;
    }
  }
}
