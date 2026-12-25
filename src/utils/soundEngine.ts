import type { ComponentId } from '../data/portfolioData';

class HardwareSoundEngine {
  private ctx: AudioContext | null = null;
  public enabled = true;
  private ambientRunning = false;
  private ambientGain: GainNode | null = null;
  private ambientSource: AudioBufferSourceNode | null = null;
  private ambientLfo: OscillatorNode | null = null;
  private chimeTimer: number | null = null;

  public setEnabled(next: boolean) {
    this.enabled = next;
    if (this.ambientGain && this.ctx) {
      const now = this.ctx.currentTime;
      this.ambientGain.gain.cancelScheduledValues(now);
      this.ambientGain.gain.setTargetAtTime(next ? 0.018 : 0.0001, now, 0.25);
    }
  }

  public startWinterAmbience() {
    if (!this.enabled || this.ambientRunning) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    this.ambientRunning = true;

    const src = ctx.createBufferSource();
    src.buffer = this.createNoiseBuffer(ctx, 4.0);
    src.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(340, ctx.currentTime);
    filter.Q.setValueAtTime(1.6, ctx.currentTime);

    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.type = 'sine';
    lfo.frequency.setValueAtTime(0.14, ctx.currentTime);
    lfoGain.gain.setValueAtTime(120, ctx.currentTime);
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, ctx.currentTime);
    gain.gain.setTargetAtTime(0.018, ctx.currentTime, 0.9);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start();
    lfo.start();

    this.ambientSource = src;
    this.ambientLfo = lfo;
    this.ambientGain = gain;

    const scheduleChime = () => {
      const delayMs = (16 + Math.random() * 8) * 1000;
      this.chimeTimer = window.setTimeout(() => {
        this.playWinterChime();
        if (this.ambientRunning) scheduleChime();
      }, delayMs);
    };
    scheduleChime();
  }

  private playWinterChime() {
    if (!this.enabled || !this.ctx || this.ctx.state !== 'running') return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const notes = [1760, 2349.32, 2637.02];
    notes.forEach((freq, i) => {
      const t = now + i * 0.14;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(0.007, t + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 1.8);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 1.9);
    });
  }

  public playTornadoWhoosh() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const noise = ctx.createBufferSource();
    noise.buffer = this.createNoiseBuffer(ctx, 0.7);
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(420, now);
    filter.frequency.exponentialRampToValueAtTime(1350, now + 0.28);
    filter.frequency.exponentialRampToValueAtTime(580, now + 0.65);
    filter.Q.setValueAtTime(2.6, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.11, now + 0.14);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.68);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start(now);

    [2637.02, 3135.96].forEach((freq, idx) => {
      const t = now + 0.06 + idx * 0.08;
      const osc = ctx.createOscillator();
      const oGain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      oGain.gain.setValueAtTime(0.0001, t);
      oGain.gain.linearRampToValueAtTime(0.014, t + 0.02);
      oGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.34);
      osc.connect(oGain);
      oGain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.36);
    });
  }

  public playBlowSnow() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Layer 1: Breath gust ("Fffffhhhh!")
    const breath = ctx.createBufferSource();
    breath.buffer = this.createNoiseBuffer(ctx, 0.62);
    const bFilter = ctx.createBiquadFilter();
    bFilter.type = 'bandpass';
    bFilter.frequency.setValueAtTime(780, now);
    bFilter.frequency.exponentialRampToValueAtTime(1480, now + 0.18);
    bFilter.frequency.exponentialRampToValueAtTime(520, now + 0.58);
    bFilter.Q.setValueAtTime(2.0, now);

    const bGain = ctx.createGain();
    bGain.gain.setValueAtTime(0.0001, now);
    bGain.gain.linearRampToValueAtTime(0.095, now + 0.1);
    bGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.6);

    breath.connect(bFilter);
    bFilter.connect(bGain);
    bGain.connect(ctx.destination);
    breath.start(now);

    // Layer 2: Delicate powdery snow scatter rustle
    const powder = ctx.createBufferSource();
    powder.buffer = this.createNoiseBuffer(ctx, 0.55);
    const pFilter = ctx.createBiquadFilter();
    pFilter.type = 'bandpass';
    pFilter.frequency.setValueAtTime(3400, now + 0.07);
    pFilter.frequency.exponentialRampToValueAtTime(4800, now + 0.42);
    pFilter.Q.setValueAtTime(1.4, now + 0.07);

    const pGain = ctx.createGain();
    pGain.gain.setValueAtTime(0.0001, now + 0.06);
    pGain.gain.linearRampToValueAtTime(0.032, now + 0.16);
    pGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.58);

    powder.connect(pFilter);
    pFilter.connect(pGain);
    pGain.connect(ctx.destination);
    powder.start(now + 0.07);
  }

  private ensureContext(): AudioContext | null {
    if (!this.enabled || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private createNoiseBuffer(ctx: AudioContext, durationSec: number): AudioBuffer {
    const sampleRate = ctx.sampleRate;
    const length = Math.floor(sampleRate * durationSec);
    const buffer = ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  public playHoverTick() {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(1650, now);
    osc.frequency.exponentialRampToValueAtTime(620, now + 0.022);

    gain.gain.setValueAtTime(0.028, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.024);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.026);
  }

  public playDipSwitch() {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const noise = ctx.createBufferSource();
    noise.buffer = this.createNoiseBuffer(ctx, 0.04);

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(2400, now);
    filter.Q.setValueAtTime(3.2, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.032);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start(now);

    const osc = ctx.createOscillator();
    const oscGain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(920, now);
    osc.frequency.exponentialRampToValueAtTime(310, now + 0.02);
    oscGain.gain.setValueAtTime(0.04, now);
    oscGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.022);
    osc.connect(oscGain);
    oscGain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.025);
  }

  public playEject(component: ComponentId) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // 1. Metallic latch release click
    const clickNoise = ctx.createBufferSource();
    clickNoise.buffer = this.createNoiseBuffer(ctx, 0.045);
    const clickFilter = ctx.createBiquadFilter();
    clickFilter.type = 'bandpass';
    clickFilter.frequency.setValueAtTime(component.startsWith('ram') ? 3200 : 2100, now);
    clickFilter.Q.setValueAtTime(4.5, now);

    const clickGain = ctx.createGain();
    clickGain.gain.setValueAtTime(0.16, now);
    clickGain.gain.exponentialRampToValueAtTime(0.001, now + 0.035);

    clickNoise.connect(clickFilter);
    clickFilter.connect(clickGain);
    clickGain.connect(ctx.destination);
    clickNoise.start(now);

    // 2. Mechanical slide-out / lift friction
    const slideNoise = ctx.createBufferSource();
    slideNoise.buffer = this.createNoiseBuffer(ctx, 0.16);
    const slideFilter = ctx.createBiquadFilter();
    slideFilter.type = 'bandpass';
    slideFilter.frequency.setValueAtTime(600, now + 0.02);
    slideFilter.frequency.exponentialRampToValueAtTime(1850, now + 0.14);
    slideFilter.Q.setValueAtTime(2.0, now);

    const slideGain = ctx.createGain();
    slideGain.gain.setValueAtTime(0.0001, now);
    slideGain.gain.linearRampToValueAtTime(0.065, now + 0.045);
    slideGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);

    slideNoise.connect(slideFilter);
    slideFilter.connect(slideGain);
    slideGain.connect(ctx.destination);
    slideNoise.start(now + 0.01);

    // 3. Subtle electronic confirmation chirp tailored per component
    const baseFreqMap: Record<ComponentId, number> = {
      cpu: 520,
      'ram-1': 660,
      'ram-2': 720,
      ssd: 580,
      bios: 440,
      cmos: 840,
      'io-email': 760,
      'io-github': 800,
      'io-linkedin': 840,
      'io-resume': 880,
      'io-instagram': 920,
      'io-anon': 780,
      battery: 390,
      fan: 480,
    };

    const osc = ctx.createOscillator();
    const oscGain = ctx.createGain();
    osc.type = 'sine';
    const f0 = baseFreqMap[component];
    osc.frequency.setValueAtTime(f0, now + 0.03);
    osc.frequency.exponentialRampToValueAtTime(f0 * 1.38, now + 0.13);

    oscGain.gain.setValueAtTime(0.0001, now + 0.02);
    oscGain.gain.linearRampToValueAtTime(0.045, now + 0.045);
    oscGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.15);

    osc.connect(oscGain);
    oscGain.connect(ctx.destination);
    osc.start(now + 0.02);
    osc.stop(now + 0.16);
  }

  public playSnapBack(component: ComponentId) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // 1. Reverse slide into socket
    const slideNoise = ctx.createBufferSource();
    slideNoise.buffer = this.createNoiseBuffer(ctx, 0.11);
    const slideFilter = ctx.createBiquadFilter();
    slideFilter.type = 'bandpass';
    slideFilter.frequency.setValueAtTime(1600, now);
    slideFilter.frequency.exponentialRampToValueAtTime(480, now + 0.09);
    slideFilter.Q.setValueAtTime(2.2, now);

    const slideGain = ctx.createGain();
    slideGain.gain.setValueAtTime(0.04, now);
    slideGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.095);

    slideNoise.connect(slideFilter);
    slideFilter.connect(slideGain);
    slideGain.connect(ctx.destination);
    slideNoise.start(now);

    // 2. Crisp mechanical "CLICK-LOCK" seating thud at the end of slide
    const lockTime = now + 0.085;
    const thudOsc = ctx.createOscillator();
    const thudGain = ctx.createGain();
    thudOsc.type = 'triangle';
    thudOsc.frequency.setValueAtTime(component === 'battery' ? 190 : 280, lockTime);
    thudOsc.frequency.exponentialRampToValueAtTime(75, lockTime + 0.055);
    thudGain.gain.setValueAtTime(0.14, lockTime);
    thudGain.gain.exponentialRampToValueAtTime(0.0001, lockTime + 0.06);

    thudOsc.connect(thudGain);
    thudGain.connect(ctx.destination);
    thudOsc.start(lockTime);
    thudOsc.stop(lockTime + 0.065);

    // Metallic clip snap
    const snapNoise = ctx.createBufferSource();
    snapNoise.buffer = this.createNoiseBuffer(ctx, 0.03);
    const snapFilter = ctx.createBiquadFilter();
    snapFilter.type = 'highpass';
    snapFilter.frequency.setValueAtTime(2200, lockTime);
    const snapGain = ctx.createGain();
    snapGain.gain.setValueAtTime(0.15, lockTime);
    snapGain.gain.exponentialRampToValueAtTime(0.001, lockTime + 0.028);

    snapNoise.connect(snapFilter);
    snapFilter.connect(snapGain);
    snapGain.connect(ctx.destination);
    snapNoise.start(lockTime);
  }

  public playBootChime() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const notes = [880, 1174.66];
    notes.forEach((freq, idx) => {
      const start = now + idx * 0.09;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(0.04, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.14);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.15);
    });
  }

  public playRobotCrash() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Punchy metallic crash thud on CPU IHS
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(160, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.16);
    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.19);

    // Metallic clatter noise burst
    const noise = ctx.createBufferSource();
    noise.buffer = this.createNoiseBuffer(ctx, 0.14);
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1400, now);
    filter.Q.setValueAtTime(1.8, now);
    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.14, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
    noise.connect(filter);
    filter.connect(nGain);
    nGain.connect(ctx.destination);
    noise.start(now);
  }

  public playRobotLand() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(210, now);
    osc.frequency.exponentialRampToValueAtTime(68, now + 0.09);
    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.1);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.11);
  }

  public playRobotWave() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Cute Astro-style cheerful 3-note chirp
    const notes = [784, 987.77, 1318.5];
    notes.forEach((freq, idx) => {
      const start = now + idx * 0.075;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.08, start + 0.065);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(0.038, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.09);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.1);
    });
  }

  public playRobotSlap(comboCount: number) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Punchy comic slap / boing pitch rises with combo!
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    const base = 240 + comboCount * 55;
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.exponentialRampToValueAtTime(base * 0.45, now + 0.09);
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.1);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.11);

    const noise = ctx.createBufferSource();
    noise.buffer = this.createNoiseBuffer(ctx, 0.05);
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1800, now);
    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.11, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
    noise.connect(filter);
    filter.connect(nGain);
    nGain.connect(ctx.destination);
    noise.start(now);
  }

  public playRobotKnockback() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Dramatic comic fly-back whistle + crash thud
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(920, now);
    osc.frequency.exponentialRampToValueAtTime(180, now + 0.36);
    gain.gain.setValueAtTime(0.1, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.38);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.4);
  }

  public playRobotStrain() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Cute servo effort whine while prying a hardware component loose
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(320, now);
    osc.frequency.linearRampToValueAtTime(510, now + 0.35);
    osc.frequency.linearRampToValueAtTime(420, now + 0.55);
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(950, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.04, now + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.58);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.6);
  }

  public playScrewTurn() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // 3 crisp metallic ratchet screwdriver clicks
    [0, 0.22, 0.44].forEach((offset, idx) => {
      const t = now + offset;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(1400 + idx * 140, t);
      osc.frequency.exponentialRampToValueAtTime(480, t + 0.055);
      gain.gain.setValueAtTime(0.075, t);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.06);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.065);
    });
  }

  public playWallHit() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Heavy glass/frame bounce thud
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(195, now);
    osc.frequency.exponentialRampToValueAtTime(46, now + 0.14);
    gain.gain.setValueAtTime(0.22, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.17);

    const noise = ctx.createBufferSource();
    noise.buffer = this.createNoiseBuffer(ctx, 0.08);
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1100, now);
    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.16, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.075);
    noise.connect(filter);
    filter.connect(nGain);
    nGain.connect(ctx.destination);
    noise.start(now);
  }

  public playRobotPurr() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Gentle affectionate ascending chime + soft purr
    const notes = [587.33, 739.99, 880];
    notes.forEach((f, i) => {
      const t = now + i * 0.08;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(0.032, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.14);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.15);
    });
  }
}

export const soundEngine = new HardwareSoundEngine();
