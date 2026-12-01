import {
  ensureAudioReady,
  getPinkNoiseBuffer,
  getReverbIR,
  getWhiteNoiseBuffer,
} from './audioContext';

export type KeystrokeProfileId =
  | 'off'
  | 'vintage-olivetti'
  | 'remington-heavy'
  | 'omm-drop'
  | 'wooden-kalimba'
  | 'creamy-thock'
  | 'crisp-clicky'
  | 'pencil-paper'
  | 'zen-chimes';

export interface KeystrokeProfile {
  id: KeystrokeProfileId;
  name: string;
  subtitle: string;
}

export const KEYSTROKE_PROFILES: KeystrokeProfile[] = [
  { id: 'vintage-olivetti', name: 'Vintage Olivetti', subtitle: 'Crisp mechanical keybar & return bell' },
  { id: 'remington-heavy', name: 'Remington Heavy', subtitle: 'Weighty cast-iron strike & brass bell' },
  { id: 'omm-drop', name: 'Omm Droplets', subtitle: 'Organic water-drop pentatonic taps' },
  { id: 'wooden-kalimba', name: 'Wooden Kalimba', subtitle: 'Warm hollow wood & thumb piano' },
  { id: 'creamy-thock', name: 'Soft Mechanical', subtitle: 'Velvety lubed tactile thock' },
  { id: 'crisp-clicky', name: 'Crisp Clicky', subtitle: 'Bright precision click-switch snap' },
  { id: 'pencil-paper', name: 'Pencil & Paper', subtitle: 'Delicate graphite brush on cotton' },
  { id: 'zen-chimes', name: 'Zen Chimes', subtitle: 'Ethereal micro-bells in reverb' },
];

export type KeyKind = 'char' | 'space' | 'enter' | 'backspace';

const PENTATONIC = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25];
const ZEN_SCALE = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];

class KeystrokeAudioEngine {
  private profile: KeystrokeProfileId = 'vintage-olivetti';
  private volume = 0.65;
  private masterGain: GainNode | null = null;
  private reverbNode: ConvolverNode | null = null;
  private noteIndex = 0;

  private getOutputBus(ctx: AudioContext): GainNode {
    if (!this.masterGain || this.masterGain.context !== ctx) {
      this.masterGain = ctx.createGain();
      this.masterGain.gain.setValueAtTime(this.volume, ctx.currentTime);
      this.masterGain.connect(ctx.destination);
    }
    return this.masterGain;
  }

  private getReverb(ctx: AudioContext, out: GainNode): ConvolverNode {
    if (!this.reverbNode || this.reverbNode.context !== ctx) {
      this.reverbNode = ctx.createConvolver();
      this.reverbNode.buffer = getReverbIR(ctx);
      const revGain = ctx.createGain();
      revGain.gain.value = 0.35;
      this.reverbNode.connect(revGain);
      revGain.connect(out);
    }
    return this.reverbNode;
  }

  public setProfile(profileId: KeystrokeProfileId): void {
    this.profile = profileId;
  }

  public getProfile(): KeystrokeProfileId {
    return this.profile;
  }

  public setVolume(vol: number): void {
    this.volume = Math.max(0, Math.min(1, vol));
    if (this.masterGain) {
      const ctx = this.masterGain.context;
      this.masterGain.gain.setTargetAtTime(this.volume, ctx.currentTime, 0.02);
    }
  }

  public getVolume(): number {
    return this.volume;
  }

  public async play(kind: KeyKind = 'char', overrideProfile?: KeystrokeProfileId): Promise<void> {
    const active = overrideProfile ?? this.profile;
    if (active === 'off' || this.volume <= 0.001) return;

    const ctx = await ensureAudioReady();
    const out = this.getOutputBus(ctx);
    const jitter = 0.94 + Math.random() * 0.12;

    switch (active) {
      case 'vintage-olivetti':
        this.playOlivetti(ctx, out, kind, jitter);
        break;
      case 'remington-heavy':
        this.playRemington(ctx, out, kind, jitter);
        break;
      case 'omm-drop':
        this.playOmmDrop(ctx, out, kind, jitter);
        break;
      case 'wooden-kalimba':
        this.playWoodenKalimba(ctx, out, kind, jitter);
        break;
      case 'creamy-thock':
        this.playCreamyThock(ctx, out, kind, jitter);
        break;
      case 'crisp-clicky':
        this.playCrispClicky(ctx, out, kind, jitter);
        break;
      case 'pencil-paper':
        this.playPencilPaper(ctx, out, kind, jitter);
        break;
      case 'zen-chimes':
        this.playZenChimes(ctx, out, kind, jitter);
        break;
    }
  }

  /**
   * Plays a crisp 3-tap + Enter preview when selecting a typewriter sound.
   */
  public async preview(profileId: KeystrokeProfileId): Promise<void> {
    if (profileId === 'off') return;
    await this.play('char', profileId);
    window.setTimeout(() => void this.play('char', profileId), 115);
    window.setTimeout(() => void this.play('space', profileId), 230);
    window.setTimeout(() => void this.play('enter', profileId), 360);
  }

  private playNoiseBurst(
    ctx: AudioContext,
    out: AudioNode,
    when: number,
    duration: number,
    filterType: BiquadFilterType,
    freq: number,
    q: number,
    gainPeak: number,
    usePink = false
  ): void {
    const src = ctx.createBufferSource();
    src.buffer = usePink ? getPinkNoiseBuffer(ctx) : getWhiteNoiseBuffer(ctx);
    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.value = freq;
    filter.Q.value = q;

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, when);
    g.gain.linearRampToValueAtTime(gainPeak, when + 0.002);
    g.gain.exponentialRampToValueAtTime(0.0001, when + duration);

    src.connect(filter);
    filter.connect(g);
    g.connect(out);

    src.start(when, Math.random() * 2.5);
    src.stop(when + duration + 0.01);
  }

  private playOlivetti(ctx: AudioContext, out: GainNode, kind: KeyKind, jitter: number): void {
    const now = ctx.currentTime;

    if (kind === 'enter') {
      // Metallic carriage return zip + classic bell ding!
      this.playNoiseBurst(ctx, out, now, 0.11, 'bandpass', 1400, 1.8, 0.25);
      const bell1 = ctx.createOscillator();
      const bell2 = ctx.createOscillator();
      const g = ctx.createGain();
      bell1.type = 'sine';
      bell2.type = 'sine';
      bell1.frequency.value = 2180 * jitter;
      bell2.frequency.value = 4390 * jitter;

      g.gain.setValueAtTime(0.0001, now + 0.02);
      g.gain.linearRampToValueAtTime(0.16, now + 0.024);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.55);

      bell1.connect(g);
      bell2.connect(g);
      g.connect(out);
      bell1.start(now + 0.02);
      bell2.start(now + 0.02);
      bell1.stop(now + 0.58);
      bell2.stop(now + 0.58);
      return;
    }

    if (kind === 'space') {
      this.playNoiseBurst(ctx, out, now, 0.045, 'bandpass', 620 * jitter, 1.4, 0.34);
      const thump = ctx.createOscillator();
      const tg = ctx.createGain();
      thump.type = 'triangle';
      thump.frequency.setValueAtTime(145 * jitter, now);
      thump.frequency.exponentialRampToValueAtTime(65, now + 0.04);
      tg.gain.setValueAtTime(0.24, now);
      tg.gain.exponentialRampToValueAtTime(0.0001, now + 0.045);
      thump.connect(tg);
      tg.connect(out);
      thump.start(now);
      thump.stop(now + 0.05);
      return;
    }

    if (kind === 'backspace') {
      this.playNoiseBurst(ctx, out, now, 0.026, 'highpass', 2400 * jitter, 1.2, 0.24);
      return;
    }

    // Standard mechanical keybar strike + platen snap
    this.playNoiseBurst(ctx, out, now, 0.025, 'bandpass', 2600 * jitter, 1.6, 0.32);
    this.playNoiseBurst(ctx, out, now + 0.005, 0.035, 'bandpass', 950 * jitter, 1.2, 0.22);
    const body = ctx.createOscillator();
    const bg = ctx.createGain();
    body.type = 'triangle';
    body.frequency.setValueAtTime(260 * jitter, now);
    body.frequency.exponentialRampToValueAtTime(95, now + 0.025);
    bg.gain.setValueAtTime(0.16, now);
    bg.gain.exponentialRampToValueAtTime(0.0001, now + 0.028);
    body.connect(bg);
    bg.connect(out);
    body.start(now);
    body.stop(now + 0.032);
  }

  private playRemington(ctx: AudioContext, out: GainNode, kind: KeyKind, jitter: number): void {
    const now = ctx.currentTime;

    if (kind === 'enter') {
      this.playNoiseBurst(ctx, out, now, 0.14, 'bandpass', 950, 1.5, 0.3);
      const bell = ctx.createOscillator();
      const harmonic = ctx.createOscillator();
      const g = ctx.createGain();
      bell.type = 'sine';
      harmonic.type = 'sine';
      bell.frequency.value = 1760 * jitter;
      harmonic.frequency.value = 3520 * jitter;

      g.gain.setValueAtTime(0.0001, now + 0.025);
      g.gain.linearRampToValueAtTime(0.18, now + 0.03);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.65);

      bell.connect(g);
      harmonic.connect(g);
      g.connect(out);
      bell.start(now + 0.025);
      harmonic.start(now + 0.025);
      bell.stop(now + 0.68);
      harmonic.stop(now + 0.68);
      return;
    }

    const basePitch = kind === 'space' ? 110 : kind === 'backspace' ? 210 : 175;
    this.playNoiseBurst(
      ctx,
      out,
      now,
      kind === 'space' ? 0.055 : 0.04,
      'bandpass',
      (kind === 'space' ? 480 : 1450) * jitter,
      1.3,
      0.38
    );

    const punch = ctx.createOscillator();
    const pg = ctx.createGain();
    punch.type = 'sine';
    punch.frequency.setValueAtTime(basePitch * jitter, now);
    punch.frequency.exponentialRampToValueAtTime(52, now + 0.045);
    pg.gain.setValueAtTime(0.32, now);
    pg.gain.exponentialRampToValueAtTime(0.0001, now + 0.05);
    punch.connect(pg);
    pg.connect(out);
    punch.start(now);
    punch.stop(now + 0.055);
  }

  private playOmmDrop(ctx: AudioContext, out: GainNode, kind: KeyKind, jitter: number): void {
    const now = ctx.currentTime;
    const rev = this.getReverb(ctx, out);

    if (kind === 'enter') {
      // Ascending gentle two-note ripple
      [392.0, 523.25].forEach((freq, idx) => {
        const t = now + idx * 0.065;
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, t);
        osc.frequency.exponentialRampToValueAtTime(freq * 1.06, t + 0.08);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(0.14, t + 0.008);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
        osc.connect(g);
        g.connect(out);
        g.connect(rev);
        osc.start(t);
        osc.stop(t + 0.24);
      });
      return;
    }

    const note =
      kind === 'space'
        ? 196.0
        : kind === 'backspace'
          ? 246.94
          : PENTATONIC[this.noteIndex++ % PENTATONIC.length];

    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(note * jitter, now);
    osc.frequency.exponentialRampToValueAtTime(note * jitter * 1.18, now + 0.045);

    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(kind === 'space' ? 0.13 : 0.16, now + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);

    osc.connect(g);
    g.connect(out);
    g.connect(rev);
    osc.start(now);
    osc.stop(now + 0.12);
  }

  private playWoodenKalimba(ctx: AudioContext, out: GainNode, kind: KeyKind, jitter: number): void {
    const now = ctx.currentTime;
    const rev = this.getReverb(ctx, out);

    if (kind === 'enter') {
      [261.63, 329.63, 392.0].forEach((freq, i) => {
        const t = now + i * 0.035;
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.value = freq;
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(0.11, t + 0.006);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.25);
        osc.connect(g);
        g.connect(out);
        g.connect(rev);
        osc.start(t);
        osc.stop(t + 0.27);
      });
      return;
    }

    const freq =
      kind === 'space'
        ? 164.81
        : kind === 'backspace'
          ? 220.0
          : PENTATONIC[this.noteIndex++ % PENTATONIC.length];

    this.playNoiseBurst(ctx, out, now, 0.015, 'bandpass', 900 * jitter, 3.0, 0.14);

    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.value = freq * jitter;

    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.18, now + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);

    osc.connect(g);
    g.connect(out);
    g.connect(rev);
    osc.start(now);
    osc.stop(now + 0.16);
  }

  private playCreamyThock(ctx: AudioContext, out: GainNode, kind: KeyKind, jitter: number): void {
    const now = ctx.currentTime;

    const pitch = kind === 'space' ? 135 : kind === 'enter' ? 165 : kind === 'backspace' ? 235 : 205;
    const filterFreq = kind === 'space' ? 380 : kind === 'enter' ? 460 : 580;

    this.playNoiseBurst(ctx, out, now, 0.032, 'lowpass', filterFreq * jitter, 1.5, 0.28, true);

    const thock = ctx.createOscillator();
    const g = ctx.createGain();
    thock.type = 'sine';
    thock.frequency.setValueAtTime(pitch * jitter, now);
    thock.frequency.exponentialRampToValueAtTime(72, now + 0.038);

    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.32, now + 0.003);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.045);

    thock.connect(g);
    g.connect(out);
    thock.start(now);
    thock.stop(now + 0.05);
  }

  private playCrispClicky(ctx: AudioContext, out: GainNode, kind: KeyKind, jitter: number): void {
    const now = ctx.currentTime;

    const snapFreq = kind === 'space' ? 1900 : kind === 'enter' ? 2500 : 3400;
    this.playNoiseBurst(ctx, out, now, 0.018, 'bandpass', snapFreq * jitter, 2.2, 0.3);

    const click = ctx.createOscillator();
    const cg = ctx.createGain();
    click.type = 'square';
    click.frequency.setValueAtTime((kind === 'space' ? 620 : 1100) * jitter, now);
    click.frequency.exponentialRampToValueAtTime(220, now + 0.014);

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 3200;

    cg.gain.setValueAtTime(0.14, now);
    cg.gain.exponentialRampToValueAtTime(0.0001, now + 0.018);

    click.connect(lp);
    lp.connect(cg);
    cg.connect(out);
    click.start(now);
    click.stop(now + 0.022);
  }

  private playPencilPaper(ctx: AudioContext, out: GainNode, kind: KeyKind, jitter: number): void {
    const now = ctx.currentTime;

    if (kind === 'enter') {
      // Soft page turn / hand shift
      this.playNoiseBurst(ctx, out, now, 0.095, 'bandpass', 1200 * jitter, 0.8, 0.16, true);
      return;
    }

    const dur = kind === 'space' ? 0.045 : 0.032;
    const freq = (kind === 'backspace' ? 2800 : 2100) * jitter;
    this.playNoiseBurst(ctx, out, now, dur, 'bandpass', freq, 1.1, 0.2, true);
  }

  private playZenChimes(ctx: AudioContext, out: GainNode, kind: KeyKind, jitter: number): void {
    const now = ctx.currentTime;
    const rev = this.getReverb(ctx, out);

    if (kind === 'enter') {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = 392.0;
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.14, now + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.9);
      osc.connect(g);
      g.connect(out);
      g.connect(rev);
      osc.start(now);
      osc.stop(now + 0.95);
      return;
    }

    const freq =
      kind === 'space'
        ? 329.63
        : kind === 'backspace'
          ? 440.0
          : ZEN_SCALE[this.noteIndex++ % ZEN_SCALE.length];

    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = freq * (0.99 + (jitter - 1) * 0.1);

    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.09, now + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.36);

    osc.connect(g);
    g.connect(out);
    g.connect(rev);
    osc.start(now);
    osc.stop(now + 0.4);
  }
}

export const keystrokeEngine = new KeystrokeAudioEngine();
