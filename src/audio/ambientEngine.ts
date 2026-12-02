import {
  ensureAudioReady,
  getBrownNoiseBuffer,
  getPinkNoiseBuffer,
  getReverbIR,
  getWhiteNoiseBuffer,
} from './audioContext';

export type AmbientTrackId =
  | 'off'
  | 'omm-drift'
  | 'midnight-rain'
  | 'distant-ocean'
  | 'night-train'
  | 'alpine-wind'
  | 'warm-hearth'
  | 'crystal-bowls'
  | 'summer-night';

export interface AmbientTrack {
  id: AmbientTrackId;
  name: string;
  subtitle: string;
}

export const AMBIENT_TRACKS: AmbientTrack[] = [
  { id: 'omm-drift', name: 'Omm Drift', subtitle: 'Warm suspended ambient drone' },
  { id: 'midnight-rain', name: 'Midnight Rain', subtitle: 'Soft rain & distant droplets' },
  { id: 'distant-ocean', name: 'Distant Ocean', subtitle: 'Slow rolling surf swells' },
  { id: 'night-train', name: 'Night Train', subtitle: 'Cabin hum & gentle rail cadence' },
  { id: 'alpine-wind', name: 'Alpine Wind', subtitle: 'High mountain breeze sweeps' },
  { id: 'warm-hearth', name: 'Warm Hearth', subtitle: 'Low ember glow & wood crackle' },
  { id: 'crystal-bowls', name: 'Crystal Bowls', subtitle: 'Meditative singing bowl harmonics' },
  { id: 'summer-night', name: 'Summer Night', subtitle: 'Balmy dusk & distant crickets' },
];

interface ActiveSoundGraph {
  bus: GainNode;
  cleanup: () => void;
}

class AmbientAudioEngine {
  private currentTrackId: AmbientTrackId = 'off';
  private volume = 0.55;
  private muted = false;
  private activeGraph: ActiveSoundGraph | null = null;
  private masterGain: GainNode | null = null;
  private switchSeq = 0;

  private ensureMaster(ctx: AudioContext): GainNode {
    if (!this.masterGain) {
      this.masterGain = ctx.createGain();
      this.masterGain.gain.setValueAtTime(
        this.muted ? 0 : this.volume,
        ctx.currentTime
      );
      this.masterGain.connect(ctx.destination);
    }
    return this.masterGain;
  }

  public getCurrentTrack(): AmbientTrackId {
    return this.currentTrackId;
  }

  public getVolume(): number {
    return this.volume;
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.masterGain) {
      const ctx = this.masterGain.context;
      this.masterGain.gain.setTargetAtTime(
        this.muted ? 0 : this.volume,
        ctx.currentTime,
        0.06
      );
    }
  }

  public setVolume(vol: number): void {
    this.volume = Math.max(0, Math.min(1, vol));
    if (this.masterGain) {
      const ctx = this.masterGain.context;
      this.masterGain.gain.setTargetAtTime(
        this.muted ? 0 : this.volume,
        ctx.currentTime,
        0.08
      );
    }
  }

  public async setTrack(trackId: AmbientTrackId): Promise<void> {
    if (trackId === this.currentTrackId && (trackId === 'off' || this.activeGraph)) {
      return;
    }

    const seq = ++this.switchSeq;
    this.currentTrackId = trackId;

    if (trackId === 'off') {
      this.fadeOutActive(0.8);
      return;
    }

    const ctx = await ensureAudioReady();
    if (seq !== this.switchSeq) {
      return;
    }

    this.fadeOutActive(1.0);
    const master = this.ensureMaster(ctx);
    const graph = this.createTrackGraph(ctx, trackId);
    graph.bus.connect(master);

    const now = ctx.currentTime;
    graph.bus.gain.setValueAtTime(0.0001, now);
    graph.bus.gain.linearRampToValueAtTime(1.0, now + 1.25);

    this.activeGraph = graph;
  }

  private fadeOutActive(fadeSeconds: number): void {
    const old = this.activeGraph;
    if (!old) return;
    this.activeGraph = null;

    const ctx = old.bus.context;
    const now = ctx.currentTime;
    try {
      old.bus.gain.cancelScheduledValues(now);
      old.bus.gain.setValueAtTime(old.bus.gain.value, now);
      old.bus.gain.linearRampToValueAtTime(0.0001, now + fadeSeconds);
    } catch {
      // Ignore scheduling errors if context closed
    }

    window.setTimeout(() => {
      old.cleanup();
      try {
        old.bus.disconnect();
      } catch {
        // Already disconnected
      }
    }, fadeSeconds * 1000 + 120);
  }

  public stop(): void {
    this.switchSeq++;
    this.currentTrackId = 'off';
    this.fadeOutActive(0.4);
  }

  private createTrackGraph(ctx: AudioContext, trackId: Exclude<AmbientTrackId, 'off'>): ActiveSoundGraph {
    switch (trackId) {
      case 'omm-drift':
        return this.buildOmmDrift(ctx);
      case 'midnight-rain':
        return this.buildMidnightRain(ctx);
      case 'distant-ocean':
        return this.buildDistantOcean(ctx);
      case 'night-train':
        return this.buildNightTrain(ctx);
      case 'alpine-wind':
        return this.buildAlpineWind(ctx);
      case 'warm-hearth':
        return this.buildWarmHearth(ctx);
      case 'crystal-bowls':
        return this.buildCrystalBowls(ctx);
      case 'summer-night':
        return this.buildSummerNight(ctx);
    }
  }

  private buildOmmDrift(ctx: AudioContext): ActiveSoundGraph {
    const bus = ctx.createGain();
    const reverb = ctx.createConvolver();
    reverb.buffer = getReverbIR(ctx);

    const wet = ctx.createGain();
    wet.gain.value = 0.55;
    const dry = ctx.createGain();
    dry.gain.value = 0.45;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 460;
    filter.Q.value = 0.7;

    filter.connect(dry);
    filter.connect(reverb);
    reverb.connect(wet);
    dry.connect(bus);
    wet.connect(bus);

    // Slow filter movement
    const lfo = ctx.createOscillator();
    lfo.type = 'sine';
    lfo.frequency.value = 0.045;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 180;
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);
    lfo.start();

    // Warm Cmaj9/sus2 harmonic pad: C2, G2, D3, E3, B3
    const freqs = [65.41, 98.0, 146.83, 164.81, 246.94];
    const oscs: OscillatorNode[] = [];
    const nodes: AudioNode[] = [lfo, lfoGain, filter, reverb, wet, dry];

    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
      osc.frequency.value = f;
      osc.detune.value = (idx - 2) * 3.5;

      const voiceGain = ctx.createGain();
      voiceGain.gain.value = idx === 0 ? 0.14 : 0.065;

      const pan = ctx.createStereoPanner();
      pan.pan.value = (idx - 2) * 0.22;

      // Individual slow amplitude drift
      const ampLfo = ctx.createOscillator();
      ampLfo.frequency.value = 0.03 + idx * 0.011;
      const ampDepth = ctx.createGain();
      ampDepth.gain.value = 0.02;
      ampLfo.connect(ampDepth);
      ampDepth.connect(voiceGain.gain);
      ampLfo.start();

      osc.connect(voiceGain);
      voiceGain.connect(pan);
      pan.connect(filter);
      osc.start();

      oscs.push(osc, ampLfo);
      nodes.push(voiceGain, pan, ampDepth);
    });

    // Subtle air floor
    const pink = ctx.createBufferSource();
    pink.buffer = getPinkNoiseBuffer(ctx);
    pink.loop = true;
    const airFilter = ctx.createBiquadFilter();
    airFilter.type = 'lowpass';
    airFilter.frequency.value = 320;
    const airGain = ctx.createGain();
    airGain.gain.value = 0.05;
    pink.connect(airFilter);
    airFilter.connect(airGain);
    airGain.connect(bus);
    pink.start();

    return {
      bus,
      cleanup: () => {
        oscs.forEach((o) => {
          try { o.stop(); } catch { /* noop */ }
        });
        try { pink.stop(); } catch { /* noop */ }
        nodes.forEach((n) => {
          try { n.disconnect(); } catch { /* noop */ }
        });
      },
    };
  }

  private buildMidnightRain(ctx: AudioContext): ActiveSoundGraph {
    const bus = ctx.createGain();

    // Steady rain curtain (pink noise)
    const pinkSrc = ctx.createBufferSource();
    pinkSrc.buffer = getPinkNoiseBuffer(ctx);
    pinkSrc.loop = true;

    const rainBP = ctx.createBiquadFilter();
    rainBP.type = 'bandpass';
    rainBP.frequency.value = 1350;
    rainBP.Q.value = 0.45;

    const rainGain = ctx.createGain();
    rainGain.gain.value = 0.32;

    pinkSrc.connect(rainBP);
    rainBP.connect(rainGain);
    rainGain.connect(bus);
    pinkSrc.start();

    // Warm low rain wash (brown noise)
    const brownSrc = ctx.createBufferSource();
    brownSrc.buffer = getBrownNoiseBuffer(ctx);
    brownSrc.loop = true;

    const lowLP = ctx.createBiquadFilter();
    lowLP.type = 'lowpass';
    lowLP.frequency.value = 340;
    const lowGain = ctx.createGain();
    lowGain.gain.value = 0.28;

    brownSrc.connect(lowLP);
    lowLP.connect(lowGain);
    lowGain.connect(bus);
    brownSrc.start();

    // Occasional soft water droplets
    const reverb = ctx.createConvolver();
    reverb.buffer = getReverbIR(ctx);
    const dropBus = ctx.createGain();
    dropBus.gain.value = 0.25;
    dropBus.connect(reverb);
    reverb.connect(bus);

    let stopped = false;
    let timerId = 0;

    const scheduleDrop = () => {
      if (stopped) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      const pan = ctx.createStereoPanner();

      const startFreq = 650 + Math.random() * 1400;
      osc.type = 'sine';
      osc.frequency.setValueAtTime(startFreq, now);
      osc.frequency.exponentialRampToValueAtTime(startFreq * 1.35, now + 0.045);

      pan.pan.value = Math.random() * 1.6 - 0.8;
      const peak = 0.025 + Math.random() * 0.035;
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(peak, now + 0.005);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.08);

      osc.connect(g);
      g.connect(pan);
      pan.connect(dropBus);
      osc.start(now);
      osc.stop(now + 0.09);

      timerId = window.setTimeout(scheduleDrop, 260 + Math.random() * 900);
    };
    timerId = window.setTimeout(scheduleDrop, 400);

    return {
      bus,
      cleanup: () => {
        stopped = true;
        window.clearTimeout(timerId);
        try { pinkSrc.stop(); } catch { /* noop */ }
        try { brownSrc.stop(); } catch { /* noop */ }
      },
    };
  }

  private buildDistantOcean(ctx: AudioContext): ActiveSoundGraph {
    const bus = ctx.createGain();

    // Deep ocean bed
    const brown = ctx.createBufferSource();
    brown.buffer = getBrownNoiseBuffer(ctx);
    brown.loop = true;
    const bedLP = ctx.createBiquadFilter();
    bedLP.type = 'lowpass';
    bedLP.frequency.value = 220;
    const bedGain = ctx.createGain();
    bedGain.gain.value = 0.35;
    brown.connect(bedLP);
    bedLP.connect(bedGain);
    bedGain.connect(bus);
    brown.start();

    // Rolling surf waves
    const pink = ctx.createBufferSource();
    pink.buffer = getPinkNoiseBuffer(ctx);
    pink.loop = true;

    const surfFilter = ctx.createBiquadFilter();
    surfFilter.type = 'lowpass';
    surfFilter.frequency.value = 300;
    surfFilter.Q.value = 0.6;

    const surfGain = ctx.createGain();
    surfGain.gain.value = 0.08;

    pink.connect(surfFilter);
    surfFilter.connect(surfGain);
    surfGain.connect(bus);
    pink.start();

    let stopped = false;
    let timerId = 0;

    const triggerWave = () => {
      if (stopped) return;
      const now = ctx.currentTime;
      const rise = 3.4 + Math.random() * 2.0;
      const fall = 5.0 + Math.random() * 2.5;
      const peakGain = 0.34 + Math.random() * 0.14;
      const peakFreq = 950 + Math.random() * 550;

      surfGain.gain.cancelScheduledValues(now);
      surfGain.gain.setValueAtTime(surfGain.gain.value, now);
      surfGain.gain.linearRampToValueAtTime(peakGain, now + rise);
      surfGain.gain.linearRampToValueAtTime(0.06, now + rise + fall);

      surfFilter.frequency.cancelScheduledValues(now);
      surfFilter.frequency.setValueAtTime(surfFilter.frequency.value, now);
      surfFilter.frequency.linearRampToValueAtTime(peakFreq, now + rise);
      surfFilter.frequency.linearRampToValueAtTime(240, now + rise + fall);

      timerId = window.setTimeout(triggerWave, (rise + fall) * 1000);
    };
    triggerWave();

    return {
      bus,
      cleanup: () => {
        stopped = true;
        window.clearTimeout(timerId);
        try { brown.stop(); } catch { /* noop */ }
        try { pink.stop(); } catch { /* noop */ }
      },
    };
  }

  private buildNightTrain(ctx: AudioContext): ActiveSoundGraph {
    const bus = ctx.createGain();

    // Warm cabin rumble
    const brown = ctx.createBufferSource();
    brown.buffer = getBrownNoiseBuffer(ctx);
    brown.loop = true;
    const cabinLP = ctx.createBiquadFilter();
    cabinLP.type = 'lowpass';
    cabinLP.frequency.value = 210;
    const cabinGain = ctx.createGain();
    cabinGain.gain.value = 0.42;
    brown.connect(cabinLP);
    cabinLP.connect(cabinGain);
    cabinGain.connect(bus);
    brown.start();

    // Soft window air hiss
    const pink = ctx.createBufferSource();
    pink.buffer = getPinkNoiseBuffer(ctx);
    pink.loop = true;
    const airBP = ctx.createBiquadFilter();
    airBP.type = 'bandpass';
    airBP.frequency.value = 540;
    airBP.Q.value = 0.8;
    const airGain = ctx.createGain();
    airGain.gain.value = 0.08;
    pink.connect(airBP);
    airBP.connect(airGain);
    airGain.connect(bus);
    pink.start();

    // Gentle rail clack-clack cadence
    let stopped = false;
    let timerId = 0;

    const playClack = (when: number, gainAmt: number, freq: number) => {
      const src = ctx.createBufferSource();
      src.buffer = getWhiteNoiseBuffer(ctx);
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = freq;
      bp.Q.value = 2.4;

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, when);
      g.gain.linearRampToValueAtTime(gainAmt, when + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0001, when + 0.07);

      src.connect(bp);
      bp.connect(g);
      g.connect(bus);
      src.start(when);
      src.stop(when + 0.08);
    };

    const schedulePattern = () => {
      if (stopped) return;
      const now = ctx.currentTime;
      // da-dum ... da-dum
      playClack(now + 0.02, 0.12, 165);
      playClack(now + 0.17, 0.09, 145);
      playClack(now + 0.56, 0.11, 160);
      playClack(now + 0.71, 0.08, 140);
      timerId = window.setTimeout(schedulePattern, 1320);
    };
    schedulePattern();

    return {
      bus,
      cleanup: () => {
        stopped = true;
        window.clearTimeout(timerId);
        try { brown.stop(); } catch { /* noop */ }
        try { pink.stop(); } catch { /* noop */ }
      },
    };
  }

  private buildAlpineWind(ctx: AudioContext): ActiveSoundGraph {
    const bus = ctx.createGain();
    const sources: AudioBufferSourceNode[] = [];
    const lfos: OscillatorNode[] = [];

    const makeVoice = (panVal: number, baseFreq: number, lfoRate: number, maxGain: number) => {
      const src = ctx.createBufferSource();
      src.buffer = getPinkNoiseBuffer(ctx);
      src.loop = true;

      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = baseFreq;
      bp.Q.value = 1.9;

      const g = ctx.createGain();
      g.gain.value = maxGain;

      const pan = ctx.createStereoPanner();
      pan.pan.value = panVal;

      const freqLfo = ctx.createOscillator();
      freqLfo.type = 'sine';
      freqLfo.frequency.value = lfoRate;
      const freqDepth = ctx.createGain();
      freqDepth.gain.value = baseFreq * 0.45;
      freqLfo.connect(freqDepth);
      freqDepth.connect(bp.frequency);

      const ampLfo = ctx.createOscillator();
      ampLfo.type = 'sine';
      ampLfo.frequency.value = lfoRate * 0.73;
      const ampDepth = ctx.createGain();
      ampDepth.gain.value = maxGain * 0.48;
      ampLfo.connect(ampDepth);
      ampDepth.connect(g.gain);

      src.connect(bp);
      bp.connect(g);
      g.connect(pan);
      pan.connect(bus);

      src.start();
      freqLfo.start();
      ampLfo.start();

      sources.push(src);
      lfos.push(freqLfo, ampLfo);
    };

    makeVoice(-0.45, 360, 0.08, 0.24);
    makeVoice(0.45, 520, 0.055, 0.18);

    // Soft low air floor
    const brown = ctx.createBufferSource();
    brown.buffer = getBrownNoiseBuffer(ctx);
    brown.loop = true;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 190;
    const bg = ctx.createGain();
    bg.gain.value = 0.18;
    brown.connect(lp);
    lp.connect(bg);
    bg.connect(bus);
    brown.start();
    sources.push(brown);

    return {
      bus,
      cleanup: () => {
        sources.forEach((s) => {
          try { s.stop(); } catch { /* noop */ }
        });
        lfos.forEach((l) => {
          try { l.stop(); } catch { /* noop */ }
        });
      },
    };
  }

  private buildWarmHearth(ctx: AudioContext): ActiveSoundGraph {
    const bus = ctx.createGain();

    // Warm fire body
    const brown = ctx.createBufferSource();
    brown.buffer = getBrownNoiseBuffer(ctx);
    brown.loop = true;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 260;
    const bodyGain = ctx.createGain();
    bodyGain.gain.value = 0.42;
    brown.connect(lp);
    lp.connect(bodyGain);
    bodyGain.connect(bus);
    brown.start();

    let stopped = false;
    let timerId = 0;

    const scheduleCrackle = () => {
      if (stopped) return;
      const now = ctx.currentTime;
      const isPop = Math.random() > 0.65;

      const src = ctx.createBufferSource();
      src.buffer = getWhiteNoiseBuffer(ctx);

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = isPop ? 1800 + Math.random() * 2400 : 3000 + Math.random() * 3500;
      filter.Q.value = isPop ? 2.5 : 4.0;

      const g = ctx.createGain();
      const peak = isPop ? 0.12 + Math.random() * 0.12 : 0.04 + Math.random() * 0.06;
      const dur = isPop ? 0.032 : 0.015;
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(peak, now + 0.002);
      g.gain.exponentialRampToValueAtTime(0.0001, now + dur);

      const pan = ctx.createStereoPanner();
      pan.pan.value = Math.random() * 1.2 - 0.6;

      src.connect(filter);
      filter.connect(g);
      g.connect(pan);
      pan.connect(bus);

      src.start(now, Math.random() * 2);
      src.stop(now + dur + 0.01);

      timerId = window.setTimeout(scheduleCrackle, 55 + Math.random() * 380);
    };
    timerId = window.setTimeout(scheduleCrackle, 150);

    return {
      bus,
      cleanup: () => {
        stopped = true;
        window.clearTimeout(timerId);
        try { brown.stop(); } catch { /* noop */ }
      },
    };
  }

  private buildCrystalBowls(ctx: AudioContext): ActiveSoundGraph {
    const bus = ctx.createGain();
    const reverb = ctx.createConvolver();
    reverb.buffer = getReverbIR(ctx);

    const wet = ctx.createGain();
    wet.gain.value = 0.7;
    const dry = ctx.createGain();
    dry.gain.value = 0.3;

    reverb.connect(wet);
    wet.connect(bus);
    dry.connect(bus);

    // Pentatonic singing bowl fundamentals
    const bowlFreqs = [174.61, 220.0, 261.63, 293.66, 349.23, 440.0];
    let stopped = false;
    let timerId = 0;

    const ringBowl = () => {
      if (stopped) return;
      const now = ctx.currentTime;
      const base = bowlFreqs[Math.floor(Math.random() * bowlFreqs.length)];
      const pan = ctx.createStereoPanner();
      pan.pan.value = Math.random() * 1.1 - 0.55;
      pan.connect(dry);
      pan.connect(reverb);

      const partials = [
        { mult: 1, amp: 0.11, decay: 7.5 },
        { mult: 2.756, amp: 0.032, decay: 4.5 },
      ];

      partials.forEach((p) => {
        const osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.value = base * p.mult;

        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(p.amp, now + 0.9);
        g.gain.exponentialRampToValueAtTime(0.0001, now + p.decay);

        osc.connect(g);
        g.connect(pan);
        osc.start(now);
        osc.stop(now + p.decay + 0.1);
      });

      timerId = window.setTimeout(ringBowl, 3400 + Math.random() * 3400);
    };

    ringBowl();

    return {
      bus,
      cleanup: () => {
        stopped = true;
        window.clearTimeout(timerId);
      },
    };
  }

  private buildSummerNight(ctx: AudioContext): ActiveSoundGraph {
    const bus = ctx.createGain();

    // Soft dusk air
    const pink = ctx.createBufferSource();
    pink.buffer = getPinkNoiseBuffer(ctx);
    pink.loop = true;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 380;
    const airGain = ctx.createGain();
    airGain.gain.value = 0.14;
    pink.connect(lp);
    lp.connect(airGain);
    airGain.connect(bus);
    pink.start();

    const reverb = ctx.createConvolver();
    reverb.buffer = getReverbIR(ctx);
    const revGain = ctx.createGain();
    revGain.gain.value = 0.35;
    reverb.connect(revGain);
    revGain.connect(bus);

    let stopped = false;
    let timerId = 0;

    const triggerChirp = () => {
      if (stopped) return;
      const now = ctx.currentTime;
      const baseFreq = 3950 + Math.random() * 450;
      const pulses = 3 + Math.floor(Math.random() * 2);
      const pan = ctx.createStereoPanner();
      pan.pan.value = Math.random() * 1.4 - 0.7;
      pan.connect(reverb);
      pan.connect(bus);

      for (let i = 0; i < pulses; i++) {
        const t = now + i * 0.055;
        const osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.value = baseFreq;

        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(0.018, t + 0.008);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.036);

        osc.connect(g);
        g.connect(pan);
        osc.start(t);
        osc.stop(t + 0.045);
      }

      timerId = window.setTimeout(triggerChirp, 650 + Math.random() * 1500);
    };

    timerId = window.setTimeout(triggerChirp, 350);

    return {
      bus,
      cleanup: () => {
        stopped = true;
        window.clearTimeout(timerId);
        try { pink.stop(); } catch { /* noop */ }
      },
    };
  }
}

export const ambientEngine = new AmbientAudioEngine();
