// Realistic Multi-Layer Automotive, City Ambience, Music & 25-Effect Web Audio Engine
// Zero external 404 audio dependencies — pure physics-modeled acoustic & musical synthesis.

import { VehicleBodyType } from '../types';

class SoundManager {
  private ctx: AudioContext | null = null;
  private isMuted: boolean = false;
  private musicEnabled: boolean = true;
  private ambienceEnabled: boolean = true;

  // Continuous sound layers & master gain buses
  private masterBus: GainNode | null = null;
  private sfxBus: GainNode | null = null;
  private musicBus: GainNode | null = null;
  private ambienceBus: GainNode | null = null;
  private masterVolume = 0.85;
  private sfxVolume = 0.9;
  private musicVolume = 0.75;
  private ambienceVolume = 0.75;

  private engineGain: GainNode | null = null;
  private engineOsc1: OscillatorNode | null = null;
  private engineOsc2: OscillatorNode | null = null;
  private engineFilter: BiquadFilterNode | null = null;
  private tireGain: GainNode | null = null;
  private tireFilter: BiquadFilterNode | null = null;
  private cityGain: GainNode | null = null;

  private musicTimer: number | null = null;
  private musicStep = 0;
  private cityEventTimer: number | null = null;
  private continuousStarted = false;
  private lastSkidTime = 0;
  private lastEngineType: VehicleBodyType = 'sedan';

  constructor() {
    try {
      const saved = localStorage.getItem('pizza_sound_muted');
      if (saved !== null) {
        this.isMuted = saved === 'true';
      }
      const savedMusic = localStorage.getItem('pizza_music_enabled');
      if (savedMusic !== null) {
        this.musicEnabled = savedMusic === 'true';
      }
      const savedAmb = localStorage.getItem('pizza_ambience_enabled');
      if (savedAmb !== null) {
        this.ambienceEnabled = savedAmb === 'true';
      }
    } catch {
      this.isMuted = false;
    }
  }

  private createNoiseBuffer(ctx: AudioContext, seconds: number, kind: 'white' | 'pink' | 'brown' = 'pink'): AudioBuffer {
    const length = Math.floor(ctx.sampleRate * seconds);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0, lastOut = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      if (kind === 'white') {
        data[i] = white * 0.6;
      } else if (kind === 'brown') {
        lastOut = (lastOut + 0.025 * white) / 1.025;
        data[i] = lastOut * 3.2;
      } else {
        b0 = 0.99765 * b0 + white * 0.099046;
        b1 = 0.96300 * b1 + white * 0.2965164;
        b2 = 0.57000 * b2 + white * 1.0526913;
        data[i] = (b0 + b1 + b2 + white * 0.1848) * 0.16;
      }
    }
    return buffer;
  }

  private ensureContext(): AudioContext | null {
    if (this.isMuted) return null;
    try {
      if (!this.ctx) {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      if (!this.continuousStarted) {
        this.startContinuousLayers(this.ctx);
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  private startContinuousLayers(ctx: AudioContext) {
    if (this.continuousStarted) return;
    this.continuousStarted = true;

    try {
      this.masterBus = ctx.createGain();
      this.masterBus.gain.value = this.masterVolume;
      this.masterBus.connect(ctx.destination);

      this.sfxBus = ctx.createGain();
      this.sfxBus.gain.value = this.sfxVolume;
      this.sfxBus.connect(this.masterBus);

      this.musicBus = ctx.createGain();
      this.musicBus.gain.value = this.musicVolume;
      this.musicBus.connect(this.masterBus);

      this.ambienceBus = ctx.createGain();
      this.ambienceBus.gain.value = this.ambienceVolume;
      this.ambienceBus.connect(this.masterBus);

      // Layer 1: Realistic Multi-Harmonic Vehicle Engine Loop
      this.engineOsc1 = ctx.createOscillator();
      this.engineOsc2 = ctx.createOscillator();
      this.engineFilter = ctx.createBiquadFilter();
      this.engineGain = ctx.createGain();

      this.engineOsc1.type = 'sawtooth';
      this.engineOsc2.type = 'triangle';
      this.engineOsc1.frequency.value = 54;
      this.engineOsc2.frequency.value = 108;

      this.engineFilter.type = 'lowpass';
      this.engineFilter.frequency.value = 260;
      this.engineFilter.Q.value = 2.2;

      this.engineGain.gain.value = 0.0001;

      this.engineOsc1.connect(this.engineFilter);
      this.engineOsc2.connect(this.engineFilter);
      this.engineFilter.connect(this.engineGain);
      this.engineGain.connect(this.sfxBus);

      this.engineOsc1.start();
      this.engineOsc2.start();

      // Layer 2: Asphalt Road & Wind Noise Loop
      const roadSource = ctx.createBufferSource();
      roadSource.buffer = this.createNoiseBuffer(ctx, 2.5, 'brown');
      roadSource.loop = true;

      this.tireFilter = ctx.createBiquadFilter();
      this.tireFilter.type = 'bandpass';
      this.tireFilter.frequency.value = 380;
      this.tireFilter.Q.value = 1.1;

      this.tireGain = ctx.createGain();
      this.tireGain.gain.value = 0.0001;

      roadSource.connect(this.tireFilter);
      this.tireFilter.connect(this.tireGain);
      this.tireGain.connect(this.sfxBus);
      roadSource.start();

      // Layer 3: Realistic Urban City Ambience Bed
      const citySource = ctx.createBufferSource();
      citySource.buffer = this.createNoiseBuffer(ctx, 4.0, 'pink');
      citySource.loop = true;

      const cityFilter = ctx.createBiquadFilter();
      cityFilter.type = 'lowpass';
      cityFilter.frequency.value = 340;

      this.cityGain = ctx.createGain();
      this.cityGain.gain.value = 0.0001;

      citySource.connect(cityFilter);
      cityFilter.connect(this.cityGain);
      this.cityGain.connect(this.ambienceBus);
      citySource.start();

      // Layer 4: Modern City Pop / Synth-Funk Cruising Music Loop
      this.startMusicSequencer();
      this.startCityAtmosphereEvents();
    } catch {
      // ignore if audio creation blocked
    }
  }

  private getDest(channel: 'sfx' | 'music' | 'ambience'): AudioNode | null {
    if (!this.ctx) return null;
    if (channel === 'music' && this.musicBus) return this.musicBus;
    if (channel === 'ambience' && this.ambienceBus) return this.ambienceBus;
    if (channel === 'sfx' && this.sfxBus) return this.sfxBus;
    return this.masterBus || this.ctx.destination;
  }

  public setVolumes(masterPct: number, sfxPct: number, musicPct: number, ambiencePct: number) {
    this.masterVolume = Math.max(0, Math.min(1, masterPct / 100));
    this.sfxVolume = Math.max(0, Math.min(1, sfxPct / 100));
    this.musicVolume = Math.max(0, Math.min(1, musicPct / 100));
    this.ambienceVolume = Math.max(0, Math.min(1, ambiencePct / 100));

    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    this.masterBus?.gain.setTargetAtTime(this.masterVolume, now, 0.04);
    this.sfxBus?.gain.setTargetAtTime(this.sfxVolume, now, 0.04);
    this.musicBus?.gain.setTargetAtTime(this.musicVolume, now, 0.04);
    this.ambienceBus?.gain.setTargetAtTime(this.ambienceVolume, now, 0.04);
  }

  private startMusicSequencer() {
    if (this.musicTimer !== null) return;
    // Smooth 116 BPM Urban Synth-Funk / City Pop progression (Fmaj7 -> Em7 -> Dm7 -> G13)
    const bassLine = [87.31, 0, 87.31, 130.81, 82.41, 0, 123.47, 82.41, 73.42, 0, 110.0, 73.42, 98.0, 0, 123.47, 146.83];
    const chordRoots = [
      [261.63, 329.63, 440.0], // Fmaj7 upper
      [246.94, 293.66, 392.0], // Em7 upper
      [261.63, 329.63, 392.0], // Dm9 upper
      [293.66, 349.23, 440.0]  // G13 upper
    ];
    const leadMelody = [523.25, 0, 659.25, 587.33, 523.25, 0, 493.88, 0, 440.0, 0, 523.25, 587.33, 659.25, 0, 587.33, 493.88];

    this.musicTimer = window.setInterval(() => {
      if (this.isMuted || !this.musicEnabled || !this.ctx || this.ctx.state !== 'running') return;
      const ctx = this.ctx;
      const now = ctx.currentTime;
      const step = this.musicStep % 16;
      this.musicStep++;

      try {
        // Warm funk bass note
        const musicOut = this.getDest('music') || ctx.destination;
        const bassFreq = bassLine[step];
        if (bassFreq > 0) {
          const osc = ctx.createOscillator();
          const f = ctx.createBiquadFilter();
          const g = ctx.createGain();
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(bassFreq, now);
          f.type = 'lowpass';
          f.frequency.setValueAtTime(420, now);
          f.frequency.exponentialRampToValueAtTime(160, now + 0.18);
          g.gain.setValueAtTime(0.032, now);
          g.gain.exponentialRampToValueAtTime(0.0005, now + 0.21);
          osc.connect(f);
          f.connect(g);
          g.connect(musicOut);
          osc.start(now);
          osc.stop(now + 0.22);
        }

        // Electric Rhodes pad chord on beat 0 & beat 8
        if (step % 4 === 0) {
          const chord = chordRoots[Math.floor(step / 4) % chordRoots.length];
          chord.forEach((freq) => {
            const osc = ctx.createOscillator();
            const g = ctx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(freq, now);
            g.gain.setValueAtTime(0.014, now);
            g.gain.exponentialRampToValueAtTime(0.0004, now + 0.55);
            osc.connect(g);
            g.connect(musicOut);
            osc.start(now);
            osc.stop(now + 0.58);
          });
        }

        // Crisp City Synth Lead melody
        const lead = leadMelody[step];
        if (lead > 0) {
          const osc = ctx.createOscillator();
          const g = ctx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(lead, now);
          g.gain.setValueAtTime(0.015, now);
          g.gain.exponentialRampToValueAtTime(0.0004, now + 0.16);
          osc.connect(g);
          g.connect(musicOut);
          osc.start(now);
          osc.stop(now + 0.18);
        }

        // Tight urban hi-hat shimmer on off-beats
        if (step % 2 === 1) {
          const hat = ctx.createBufferSource();
          hat.buffer = this.createNoiseBuffer(ctx, 0.04, 'white');
          const hp = ctx.createBiquadFilter();
          hp.type = 'highpass';
          hp.frequency.value = 6500;
          const g = ctx.createGain();
          g.gain.setValueAtTime(0.012, now);
          g.gain.exponentialRampToValueAtTime(0.0005, now + 0.035);
          hat.connect(hp);
          hp.connect(g);
          g.connect(musicOut);
          hat.start(now);
        }
      } catch {
        // ignore
      }
    }, 258); // ~116 BPM eighth-note grid
  }

  private startCityAtmosphereEvents() {
    if (this.cityEventTimer !== null) return;
    this.cityEventTimer = window.setInterval(() => {
      if (this.isMuted || !this.ambienceEnabled || !this.ctx || this.ctx.state !== 'running') return;
      const roll = Math.random();
      if (roll < 0.32) {
        // Subtle distant city crosswalk chirp
        this.playCrosswalkChirp();
      } else if (roll < 0.52) {
        // Distant passing urban traffic whoosh
        this.playDistantTrafficPass();
      } else if (roll < 0.66) {
        // Faint far-off city siren echo
        this.playDistantCitySiren();
      }
    }, 5200);
  }

  /**
   * Live telemetry update called smoothly every engine HUD tick while driving
   */
  public updateDrivingTelemetry(
    isDriving: boolean,
    speedKmh: number,
    isAccelerating: boolean,
    isBrakingOrDrifting: boolean,
    vehicleType: VehicleBodyType = 'sedan'
  ) {
    this.lastEngineType = vehicleType;
    if (this.isMuted || !this.ctx || !this.engineGain || !this.engineOsc1 || !this.engineOsc2 || !this.engineFilter || !this.tireGain || !this.cityGain) {
      return;
    }

    const now = this.ctx.currentTime;
    if (!isDriving) {
      this.engineGain.gain.setTargetAtTime(0.0001, now, 0.08);
      this.tireGain.gain.setTargetAtTime(0.0001, now, 0.08);
      this.cityGain.gain.setTargetAtTime(this.ambienceEnabled ? 0.016 : 0.0001, now, 0.2);
      return;
    }

    // Engine character by vehicle class
    let baseFreq = 52;
    let harmonicRatio = 2.0;
    if (vehicleType === 'muscle') {
      baseFreq = 40;
      harmonicRatio = 1.5;
    } else if (vehicleType === 'scooter') {
      baseFreq = 78;
      harmonicRatio = 2.0;
    } else if (vehicleType === 'supercar') {
      baseFreq = 64;
      harmonicRatio = 2.5;
    } else if (vehicleType === 'van' || vehicleType === 'pickup' || vehicleType === 'suv') {
      baseFreq = 45;
      harmonicRatio = 1.75;
    }

    const rpmRatio = Math.min(1.4, speedKmh / 120);
    const freq = baseFreq + rpmRatio * 95 + (isAccelerating ? 12 : 0);
    this.engineOsc1.frequency.setTargetAtTime(freq, now, 0.05);
    this.engineOsc2.frequency.setTargetAtTime(freq * harmonicRatio, now, 0.05);
    this.engineFilter.frequency.setTargetAtTime(isAccelerating ? 420 + rpmRatio * 550 : 240 + rpmRatio * 220, now, 0.06);
    this.engineGain.gain.setTargetAtTime(isAccelerating ? 0.052 : 0.025, now, 0.06);

    // Asphalt tire rolling & wind rush
    const speedNorm = Math.min(1, speedKmh / 160);
    this.tireGain.gain.setTargetAtTime(speedNorm * 0.042, now, 0.08);
    if (this.tireFilter) {
      this.tireFilter.frequency.setTargetAtTime(280 + speedNorm * 620, now, 0.08);
    }

    // City ambience bed
    this.cityGain.gain.setTargetAtTime(this.ambienceEnabled ? 0.024 : 0.0001, now, 0.15);

    // Trigger tire screech when hard braking / drifting at speed
    if (isBrakingOrDrifting && speedKmh > 48 && performance.now() - this.lastSkidTime > 420) {
      this.lastSkidTime = performance.now();
      this.playBrakeScreech();
    }
  }

  public stopDrivingLoops() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    this.engineGain?.gain.setTargetAtTime(0.0001, now, 0.08);
    this.tireGain?.gain.setTargetAtTime(0.0001, now, 0.08);
  }

  public toggleMute(): boolean {
    this.isMuted = !this.isMuted;
    try {
      localStorage.setItem('pizza_sound_muted', String(this.isMuted));
    } catch {
      // ignore
    }
    if (this.isMuted) {
      if (this.ctx) {
        const now = this.ctx.currentTime;
        this.engineGain?.gain.setTargetAtTime(0.0001, now, 0.03);
        this.tireGain?.gain.setTargetAtTime(0.0001, now, 0.03);
        this.cityGain?.gain.setTargetAtTime(0.0001, now, 0.03);
      }
    } else {
      this.ensureContext();
      this.playClick();
    }
    return this.isMuted;
  }

  public toggleMusic(): boolean {
    this.musicEnabled = !this.musicEnabled;
    try {
      localStorage.setItem('pizza_music_enabled', String(this.musicEnabled));
    } catch {
      // ignore
    }
    this.playClick();
    return this.musicEnabled;
  }

  public toggleAmbience(): boolean {
    this.ambienceEnabled = !this.ambienceEnabled;
    try {
      localStorage.setItem('pizza_ambience_enabled', String(this.ambienceEnabled));
    } catch {
      // ignore
    }
    if (this.ctx && this.cityGain) {
      this.cityGain.gain.setTargetAtTime(this.ambienceEnabled && !this.isMuted ? 0.022 : 0.0001, this.ctx.currentTime, 0.1);
    }
    this.playClick();
    return this.ambienceEnabled;
  }

  public getMuted(): boolean {
    return this.isMuted;
  }

  public getMusicEnabled(): boolean {
    return this.musicEnabled;
  }

  public getAmbienceEnabled(): boolean {
    return this.ambienceEnabled;
  }

  // --- 25 Distinct Realistic Sound Effects ---

  /** #5 Tactile dashboard mechanical switch click */
  public playClick() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(2100, now);
      filter.Q.setValueAtTime(2.5, now);
      osc.type = 'sine';
      osc.frequency.setValueAtTime(760, now);
      osc.frequency.exponentialRampToValueAtTime(140, now + 0.035);
      gain.gain.setValueAtTime(0.11, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.038);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.getDest('sfx') || ctx.destination);
      osc.start(now);
      osc.stop(now + 0.042);
    } catch {
      // ignore
    }
  }

  /** #6 Ignition starter crank + engine catch roar */
  public playStartEngine() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      for (let i = 0; i < 3; i++) {
        const t = now + i * 0.085;
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(95, t);
        osc.frequency.linearRampToValueAtTime(125, t + 0.05);
        g.gain.setValueAtTime(0.08, t);
        g.gain.exponentialRampToValueAtTime(0.002, t + 0.07);
        osc.connect(g);
        g.connect(this.getDest('sfx') || ctx.destination);
        osc.start(t);
        osc.stop(t + 0.075);
      }
      const roar = ctx.createOscillator();
      const roarFilter = ctx.createBiquadFilter();
      const roarGain = ctx.createGain();
      roar.type = 'sawtooth';
      roar.frequency.setValueAtTime(65, now + 0.24);
      roar.frequency.exponentialRampToValueAtTime(185, now + 0.42);
      roar.frequency.exponentialRampToValueAtTime(75, now + 0.72);
      roarFilter.type = 'lowpass';
      roarFilter.frequency.setValueAtTime(550, now + 0.24);
      roarGain.gain.setValueAtTime(0.14, now + 0.24);
      roarGain.gain.exponentialRampToValueAtTime(0.001, now + 0.74);
      roar.connect(roarFilter);
      roarFilter.connect(roarGain);
      roarGain.connect(ctx.destination);
      roar.start(now + 0.24);
      roar.stop(now + 0.76);
    } catch {
      // ignore
    }
  }

  /** #7 Dual-tone realistic car horn */
  public playHorn() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      [349.23, 440.0].forEach((freq) => {
        const osc = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        const gain = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(freq, now);
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(1050, now);
        filter.Q.setValueAtTime(1.2, now);
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(0.13, now + 0.025);
        gain.gain.setValueAtTime(0.13, now + 0.22);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
        osc.connect(filter);
        filter.connect(gain);
        gain.connect(this.getDest('sfx') || ctx.destination);
        osc.start(now);
        osc.stop(now + 0.36);
      });
    } catch {
      // ignore
    }
  }

  /** #8 Tire screech on asphalt */
  public playBrakeScreech() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const noise = ctx.createBufferSource();
      noise.buffer = this.createNoiseBuffer(ctx, 0.35, 'white');
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1850 + Math.random() * 250, now);
      bp.Q.setValueAtTime(6.5, now);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.075, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
      noise.connect(bp);
      bp.connect(gain);
      gain.connect(this.getDest('sfx') || ctx.destination);
      noise.start(now);
    } catch {
      // ignore
    }
  }

  /** #9 Metallic bumper / wall thud collision */
  public playCollision() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const thud = ctx.createOscillator();
      const thudG = ctx.createGain();
      thud.type = 'triangle';
      thud.frequency.setValueAtTime(135, now);
      thud.frequency.exponentialRampToValueAtTime(34, now + 0.16);
      thudG.gain.setValueAtTime(0.22, now);
      thudG.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
      thud.connect(thudG);
      thudG.connect(this.getDest('sfx') || ctx.destination);
      thud.start(now);
      thud.stop(now + 0.19);

      const crunch = ctx.createBufferSource();
      crunch.buffer = this.createNoiseBuffer(ctx, 0.14, 'pink');
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(900, now);
      const cg = ctx.createGain();
      cg.gain.setValueAtTime(0.14, now);
      cg.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
      crunch.connect(lp);
      lp.connect(cg);
      cg.connect(this.getDest('sfx') || ctx.destination);
      crunch.start(now);
    } catch {
      // ignore
    }
  }

  /** #10 Pressurized Nitrous / Turbo jet surge */
  public playNitroBoost() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const jet = ctx.createBufferSource();
      jet.buffer = this.createNoiseBuffer(ctx, 0.65, 'pink');
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(400, now);
      bp.frequency.exponentialRampToValueAtTime(2200, now + 0.45);
      bp.Q.setValueAtTime(2.0, now);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.16, now);
      gain.gain.exponentialRampToValueAtTime(0.002, now + 0.62);
      jet.connect(bp);
      bp.connect(gain);
      gain.connect(this.getDest('sfx') || ctx.destination);
      jet.start(now);

      const whine = ctx.createOscillator();
      const wg = ctx.createGain();
      whine.type = 'sine';
      whine.frequency.setValueAtTime(280, now);
      whine.frequency.exponentialRampToValueAtTime(920, now + 0.45);
      wg.gain.setValueAtTime(0.06, now);
      wg.gain.exponentialRampToValueAtTime(0.001, now + 0.5);
      whine.connect(wg);
      wg.connect(this.getDest('sfx') || ctx.destination);
      whine.start(now);
      whine.stop(now + 0.52);
    } catch {
      // ignore
    }
  }

  /** #11 Transmission gear shift clunk + turbo flutter */
  public playGearShift() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(210, now);
      osc.frequency.exponentialRampToValueAtTime(75, now + 0.055);
      g.gain.setValueAtTime(0.08, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
      osc.connect(g);
      g.connect(this.getDest('sfx') || ctx.destination);
      osc.start(now);
      osc.stop(now + 0.065);
    } catch {
      // ignore
    }
  }

  /** #12 Headlight relay switch click */
  public playHeadlights() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      [0, 0.04].forEach((offset, idx) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'square';
        osc.frequency.setValueAtTime(idx === 0 ? 1150 : 1450, now + offset);
        g.gain.setValueAtTime(0.05, now + offset);
        g.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.025);
        osc.connect(g);
        g.connect(this.getDest('sfx') || ctx.destination);
        osc.start(now + offset);
        osc.stop(now + offset + 0.03);
      });
    } catch {
      // ignore
    }
  }

  /** #13 Camera mode shutter snap */
  public playCameraSwitch() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const noise = ctx.createBufferSource();
      noise.buffer = this.createNoiseBuffer(ctx, 0.04, 'white');
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.09, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.035);
      noise.connect(g);
      g.connect(this.getDest('sfx') || ctx.destination);
      noise.start(now);
    } catch {
      // ignore
    }
  }

  /** #14 Street golden coin chime */
  public playCoinPickup() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      [1318.5, 1975.5].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + i * 0.055);
        g.gain.setValueAtTime(0.11, now + i * 0.055);
        g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.055 + 0.22);
        osc.connect(g);
        g.connect(this.getDest('sfx') || ctx.destination);
        osc.start(now + i * 0.055);
        osc.stop(now + i * 0.055 + 0.24);
      });
    } catch {
      // ignore
    }
  }

  /** #15 Roadside powerup (Nitro / Repair / Fuel) ascending chime */
  public playPowerupPickup() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now + i * 0.05);
        g.gain.setValueAtTime(0.1, now + i * 0.05);
        g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.05 + 0.16);
        osc.connect(g);
        g.connect(this.getDest('sfx') || ctx.destination);
        osc.start(now + i * 0.05);
        osc.stop(now + i * 0.05 + 0.18);
      });
    } catch {
      // ignore
    }
  }

  /** #16 Speed camera radar flash */
  public playSpeedTrapFlash() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      [1760, 2349].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + i * 0.06);
        g.gain.setValueAtTime(0.1, now + i * 0.06);
        g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.06 + 0.09);
        osc.connect(g);
        g.connect(this.getDest('sfx') || ctx.destination);
        osc.start(now + i * 0.06);
        osc.stop(now + i * 0.06 + 0.1);
      });
    } catch {
      // ignore
    }
  }

  /** #17 Pizzeria shop entrance bell */
  public playDoorChime() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      [987.77, 783.99].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + i * 0.14);
        g.gain.setValueAtTime(0.1, now + i * 0.14);
        g.gain.exponentialRampToValueAtTime(0.0005, now + i * 0.14 + 0.35);
        osc.connect(g);
        g.connect(this.getDest('sfx') || ctx.destination);
        osc.start(now + i * 0.14);
        osc.stop(now + i * 0.14 + 0.38);
      });
    } catch {
      // ignore
    }
  }

  /** #18 Hot kitchen oven timer ding when loading order */
  public playOvenReady() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const bell = ctx.createOscillator();
      const g = ctx.createGain();
      bell.type = 'sine';
      bell.frequency.setValueAtTime(2637, now);
      g.gain.setValueAtTime(0.13, now);
      g.gain.exponentialRampToValueAtTime(0.0005, now + 0.45);
      bell.connect(g);
      g.connect(this.getDest('sfx') || ctx.destination);
      bell.start(now);
      bell.stop(now + 0.48);
    } catch {
      // ignore
    }
  }

  /** #19 Cash register till & coin cascade for delivery success */
  public playSuccess() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const thud = ctx.createOscillator();
      const thudGain = ctx.createGain();
      thud.type = 'triangle';
      thud.frequency.setValueAtTime(140, now);
      thud.frequency.exponentialRampToValueAtTime(40, now + 0.06);
      thudGain.gain.setValueAtTime(0.14, now);
      thudGain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
      thud.connect(thudGain);
      thudGain.connect(this.getDest('sfx') || ctx.destination);
      thud.start(now);
      thud.stop(now + 0.07);

      [2093.0, 3135.96].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + 0.03);
        gain.gain.setValueAtTime(0.15 / (idx + 1), now + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.0005, now + 0.45);
        osc.connect(gain);
        gain.connect(this.getDest('sfx') || ctx.destination);
        osc.start(now + 0.03);
        osc.stop(now + 0.48);
      });

      [0.12, 0.18, 0.24].forEach((t, i) => {
        const coinOsc = ctx.createOscillator();
        const coinGain = ctx.createGain();
        coinOsc.type = 'sine';
        coinOsc.frequency.setValueAtTime([4200, 4800, 3900][i], now + t);
        coinGain.gain.setValueAtTime(0.07, now + t);
        coinGain.gain.exponentialRampToValueAtTime(0.001, now + t + 0.08);
        coinOsc.connect(coinGain);
        coinGain.connect(this.getDest('sfx') || ctx.destination);
        coinOsc.start(now + t);
        coinOsc.stop(now + t + 0.09);
      });
    } catch {
      // ignore
    }
  }

  /** #20 Mission expired low horn & warning tone */
  public playFail() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      [349.23, 277.18].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const filter = ctx.createBiquadFilter();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(freq, now + i * 0.18);
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(950, now + i * 0.18);
        gain.gain.setValueAtTime(0.12, now + i * 0.18);
        gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.18 + 0.24);
        osc.connect(filter);
        filter.connect(gain);
        gain.connect(this.getDest('sfx') || ctx.destination);
        osc.start(now + i * 0.18);
        osc.stop(now + i * 0.18 + 0.26);
      });
    } catch {
      // ignore
    }
  }

  /** #21 Fuel pump pressurized flow + nozzle click */
  public playRefuel() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const noise = ctx.createBufferSource();
      noise.buffer = this.createNoiseBuffer(ctx, 0.4, 'pink');
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(320, now);
      filter.frequency.exponentialRampToValueAtTime(850, now + 0.35);
      filter.Q.setValueAtTime(2.5, now);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.16, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.38);
      noise.connect(filter);
      filter.connect(gain);
      gain.connect(this.getDest('sfx') || ctx.destination);
      noise.start(now);

      const click = ctx.createOscillator();
      const clickGain = ctx.createGain();
      click.type = 'triangle';
      click.frequency.setValueAtTime(1200, now + 0.36);
      click.frequency.exponentialRampToValueAtTime(200, now + 0.41);
      clickGain.gain.setValueAtTime(0.14, now + 0.36);
      clickGain.gain.exponentialRampToValueAtTime(0.001, now + 0.41);
      click.connect(clickGain);
      clickGain.connect(this.getDest('sfx') || ctx.destination);
      click.start(now + 0.36);
      click.stop(now + 0.42);
    } catch {
      // ignore
    }
  }

  /** #22 Pneumatic air impact wrench ratchet */
  public playRepair() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      for (let i = 0; i < 4; i++) {
        const clickTime = now + i * 0.07;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'square';
        osc.frequency.setValueAtTime(280 + i * 40, clickTime);
        gain.gain.setValueAtTime(0.11, clickTime);
        gain.gain.exponentialRampToValueAtTime(0.001, clickTime + 0.04);
        osc.connect(gain);
        gain.connect(this.getDest('sfx') || ctx.destination);
        osc.start(clickTime);
        osc.stop(clickTime + 0.05);
      }
    } catch {
      // ignore
    }
  }

  /** #23 Dealership new car unlock celebration */
  public playUnlockVehicle() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.playStartEngine();
    try {
      const now = ctx.currentTime;
      [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(f, now + 0.08 + idx * 0.08);
        g.gain.setValueAtTime(0.09, now + 0.08 + idx * 0.08);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.45 + idx * 0.08);
        osc.connect(g);
        g.connect(this.getDest('sfx') || ctx.destination);
        osc.start(now + 0.08 + idx * 0.08);
        osc.stop(now + 0.48 + idx * 0.08);
      });
    } catch {
      // ignore
    }
  }

  /** #24 Pedestrian / customer friendly greeting whistle */
  public playPedestrianGreet() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(1100, now);
      osc.frequency.exponentialRampToValueAtTime(1650, now + 0.14);
      g.gain.setValueAtTime(0.06, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      osc.connect(g);
      g.connect(this.getDest('ambience') || ctx.destination);
      osc.start(now);
      osc.stop(now + 0.18);
    } catch {
      // ignore
    }
  }

  /** #25 City ambient events (crosswalk chirp, distant traffic pass, far city siren) */
  private playCrosswalkChirp() {
    const ctx = this.ctx;
    if (!ctx || this.isMuted || !this.ambienceEnabled) return;
    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(2400, now);
      osc.frequency.exponentialRampToValueAtTime(1750, now + 0.06);
      g.gain.setValueAtTime(0.015, now);
      g.gain.exponentialRampToValueAtTime(0.0004, now + 0.08);
      osc.connect(g);
      g.connect(this.getDest('ambience') || ctx.destination);
      osc.start(now);
      osc.stop(now + 0.09);
    } catch {
      // ignore
    }
  }

  private playDistantTrafficPass() {
    const ctx = this.ctx;
    if (!ctx || this.isMuted || !this.ambienceEnabled) return;
    try {
      const now = ctx.currentTime;
      const n = ctx.createBufferSource();
      n.buffer = this.createNoiseBuffer(ctx, 0.9, 'brown');
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(240, now);
      lp.frequency.linearRampToValueAtTime(520, now + 0.4);
      lp.frequency.linearRampToValueAtTime(180, now + 0.85);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.002, now);
      g.gain.linearRampToValueAtTime(0.024, now + 0.4);
      g.gain.exponentialRampToValueAtTime(0.0005, now + 0.88);
      n.connect(lp);
      lp.connect(g);
      g.connect(this.getDest('ambience') || ctx.destination);
      n.start(now);
    } catch {
      // ignore
    }
  }

  private playDistantCitySiren() {
    const ctx = this.ctx;
    if (!ctx || this.isMuted || !this.ambienceEnabled) return;
    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const lp = ctx.createBiquadFilter();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.linearRampToValueAtTime(760, now + 0.55);
      osc.frequency.linearRampToValueAtTime(500, now + 1.15);
      lp.type = 'lowpass';
      lp.frequency.value = 900;
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.014, now + 0.35);
      g.gain.exponentialRampToValueAtTime(0.0004, now + 1.18);
      osc.connect(lp);
      lp.connect(g);
      g.connect(this.getDest('ambience') || ctx.destination);
      osc.start(now);
      osc.stop(now + 1.2);
    } catch {
      // ignore
    }
  }

  /** #26 Car door open/shut mechanical latch + thump */
  public playCarDoor() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const thud = ctx.createOscillator();
      const thudG = ctx.createGain();
      thud.type = 'triangle';
      thud.frequency.setValueAtTime(160, now);
      thud.frequency.exponentialRampToValueAtTime(48, now + 0.09);
      thudG.gain.setValueAtTime(0.16, now);
      thudG.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
      thud.connect(thudG);
      thudG.connect(this.getDest('sfx') || ctx.destination);
      thud.start(now);
      thud.stop(now + 0.11);

      const latch = ctx.createOscillator();
      const lg = ctx.createGain();
      latch.type = 'square';
      latch.frequency.setValueAtTime(1450, now + 0.03);
      latch.frequency.exponentialRampToValueAtTime(620, now + 0.065);
      lg.gain.setValueAtTime(0.05, now + 0.03);
      lg.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
      latch.connect(lg);
      lg.connect(this.getDest('sfx') || ctx.destination);
      latch.start(now + 0.03);
      latch.stop(now + 0.075);
    } catch {
      // ignore
    }
  }

  /** #27 Concrete sidewalk footstep tap */
  public playFootstep() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const step = ctx.createBufferSource();
      step.buffer = this.createNoiseBuffer(ctx, 0.05, 'brown');
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(420 + Math.random() * 140, now);
      bp.Q.setValueAtTime(1.5, now);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.08, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
      step.connect(bp);
      bp.connect(g);
      g.connect(this.getDest('sfx') || ctx.destination);
      step.start(now);
    } catch {
      // ignore
    }
  }

  public getLastEngineType(): VehicleBodyType {
    return this.lastEngineType;
  }
}

export const soundManager = new SoundManager();
