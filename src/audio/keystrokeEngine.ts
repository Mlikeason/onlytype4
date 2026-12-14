import {
  ensureAudioReady,
  getCrispImpulseBuffer,
  getRunningAudioContext,
  getWhiteNoiseBuffer,
} from './audioContext';

export type KeystrokeProfileId =
  | 'off'
  | 'omm-crisp'
  | 'silver-reed'
  | 'ivory-click'
  | 'bamboo-tick'
  | 'crystal-tap'
  | 'vintage-olivetti'
  | 'remington-heavy'
  | 'underwood-crisp'
  | 'royal-portable'
  | 'hermes-precision';

export interface KeystrokeProfile {
  id: KeystrokeProfileId;
  name: string;
  subtitle: string;
}

export const KEYSTROKE_PROFILES: KeystrokeProfile[] = [
  {
    id: 'omm-crisp',
    name: 'Omm Crisp',
    subtitle: 'Ultra-dry paper click, zero low-end mud',
  },
  {
    id: 'silver-reed',
    name: 'Silver-Reed Snap',
    subtitle: 'Featherlight portable steel bar & ink strike',
  },
  {
    id: 'ivory-click',
    name: 'Ivory Click',
    subtitle: 'Ceramic keycap leaf-spring & clean rebound',
  },
  {
    id: 'bamboo-tick',
    name: 'Bamboo Tick',
    subtitle: 'Zen dry bamboo tap & clear hollow partials',
  },
  {
    id: 'crystal-tap',
    name: 'Crystal Tap',
    subtitle: 'Crisp tactile click with subtle glass pentatonic shimmer',
  },
  {
    id: 'vintage-olivetti',
    name: 'Vintage Olivetti',
    subtitle: 'Crisp mechanical keybar & platen click',
  },
  {
    id: 'remington-heavy',
    name: 'Remington Heavy',
    subtitle: 'Weighty cast-iron strike & carriage catch',
  },
  {
    id: 'underwood-crisp',
    name: 'Underwood No. 5',
    subtitle: 'Sharp steel snap & bright platen clack',
  },
  {
    id: 'royal-portable',
    name: 'Royal Portable',
    subtitle: 'Snappy compact keys & crisp rebound',
  },
  {
    id: 'hermes-precision',
    name: 'Hermes 3000',
    subtitle: 'Swiss-precision glassy click & crisp ping',
  },
];

export function isValidKeystrokeProfile(id: string): id is KeystrokeProfileId {
  return id === 'off' || KEYSTROKE_PROFILES.some((p) => p.id === id);
}

export type KeyKind = 'char' | 'space' | 'enter' | 'backspace';

const CRYSTAL_PENTATONIC_HZ = [2093.0, 2349.32, 2637.02, 3135.96, 3520.0];

class KeystrokeAudioEngine {
  private profile: KeystrokeProfileId = 'omm-crisp';
  private volume = 0.65;
  private muted = false;
  private masterGain: GainNode | null = null;
  private previewTimers: number[] = [];
  private crystalNoteIdx = 0;

  private getOutputBus(ctx: AudioContext): GainNode {
    if (!this.masterGain || this.masterGain.context !== ctx) {
      this.masterGain = ctx.createGain();
      this.masterGain.gain.setValueAtTime(
        this.muted ? 0 : this.volume,
        ctx.currentTime
      );
      this.masterGain.connect(ctx.destination);
    }
    return this.masterGain;
  }

  public setProfile(profileId: KeystrokeProfileId): void {
    this.profile = isValidKeystrokeProfile(profileId)
      ? profileId
      : 'omm-crisp';
  }

  public getProfile(): KeystrokeProfileId {
    return this.profile;
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.masterGain) {
      const ctx = this.masterGain.context;
      this.masterGain.gain.setTargetAtTime(
        this.muted ? 0 : this.volume,
        ctx.currentTime,
        0.015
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
        0.015
      );
    }
  }

  public getVolume(): number {
    return this.volume;
  }

  public play(
    kind: KeyKind = 'char',
    overrideProfile?: KeystrokeProfileId
  ): void | Promise<void> {
    if (this.muted) return;
    const requested = overrideProfile ?? this.profile;
    const active = isValidKeystrokeProfile(requested) ? requested : 'omm-crisp';
    if (active === 'off' || this.volume <= 0.001) return;

    const runningCtx = getRunningAudioContext();
    if (runningCtx) {
      this.triggerSound(runningCtx, kind, active);
      return;
    }

    return ensureAudioReady().then((ctx) => {
      this.triggerSound(ctx, kind, active);
    });
  }

  private triggerSound(
    ctx: AudioContext,
    kind: KeyKind,
    active: Exclude<KeystrokeProfileId, 'off'>
  ): void {
    const out = this.getOutputBus(ctx);
    const jitter = 0.95 + Math.random() * 0.1;

    switch (active) {
      case 'omm-crisp':
        this.playOmmCrisp(ctx, out, kind, jitter);
        break;
      case 'silver-reed':
        this.playSilverReed(ctx, out, kind, jitter);
        break;
      case 'ivory-click':
        this.playIvoryClick(ctx, out, kind, jitter);
        break;
      case 'bamboo-tick':
        this.playBambooTick(ctx, out, kind, jitter);
        break;
      case 'crystal-tap':
        this.playCrystalTap(ctx, out, kind, jitter);
        break;
      case 'vintage-olivetti':
        this.playOlivetti(ctx, out, kind, jitter);
        break;
      case 'remington-heavy':
        this.playRemington(ctx, out, kind, jitter);
        break;
      case 'underwood-crisp':
        this.playUnderwoodCrisp(ctx, out, kind, jitter);
        break;
      case 'royal-portable':
        this.playRoyalPortable(ctx, out, kind, jitter);
        break;
      case 'hermes-precision':
        this.playHermesPrecision(ctx, out, kind, jitter);
        break;
    }
  }

  /**
   * Cancels any queued preview and plays a crisp 5-key typing cadence.
   */
  public preview(profileId: KeystrokeProfileId): void {
    for (const id of this.previewTimers) {
      window.clearTimeout(id);
    }
    this.previewTimers = [];

    if (profileId === 'off') return;
    void this.play('char', profileId);
    this.previewTimers.push(
      window.setTimeout(() => void this.play('char', profileId), 90),
      window.setTimeout(() => void this.play('char', profileId), 175),
      window.setTimeout(() => void this.play('space', profileId), 275),
      window.setTimeout(() => void this.play('enter', profileId), 400)
    );
  }

  private connectWithPan(
    ctx: AudioContext,
    node: AudioNode,
    pan: number,
    out: AudioNode
  ): void {
    if (typeof ctx.createStereoPanner === 'function' && Math.abs(pan) > 0.005) {
      try {
        const panner = ctx.createStereoPanner();
        panner.pan.value = Math.max(-1, Math.min(1, pan));
        node.connect(panner);
        panner.connect(out);
        return;
      } catch {
        // Fallback to direct connection if StereoPanner fails
      }
    }
    node.connect(out);
  }

  private playCrispImpulse(
    ctx: AudioContext,
    out: AudioNode,
    when: number,
    duration: number,
    filterType: BiquadFilterType,
    freq: number,
    q: number,
    gainPeak: number,
    pan = 0
  ): void {
    const src = ctx.createBufferSource();
    src.buffer = getCrispImpulseBuffer(ctx);

    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.value = freq;
    filter.Q.value = q;

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, when);
    g.gain.linearRampToValueAtTime(gainPeak, when + 0.00015);
    g.gain.exponentialRampToValueAtTime(0.0001, when + duration);

    src.connect(filter);
    filter.connect(g);
    this.connectWithPan(ctx, g, pan, out);

    src.start(when);
    src.stop(when + Math.min(0.018, duration + 0.005));
  }

  private playModalPing(
    ctx: AudioContext,
    out: AudioNode,
    when: number,
    freq: number,
    duration: number,
    gainPeak: number,
    type: OscillatorType = 'sine',
    pan = 0
  ): void {
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, when);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, when);
    g.gain.linearRampToValueAtTime(gainPeak, when + 0.0002);
    g.gain.exponentialRampToValueAtTime(0.0001, when + duration);

    osc.connect(g);
    this.connectWithPan(ctx, g, pan, out);

    osc.start(when);
    osc.stop(when + duration + 0.004);
  }

  private playNoiseBurst(
    ctx: AudioContext,
    out: AudioNode,
    when: number,
    duration: number,
    filterType: BiquadFilterType,
    freq: number,
    q: number,
    gainPeak: number
  ): void {
    const src = ctx.createBufferSource();
    src.buffer = getWhiteNoiseBuffer(ctx);
    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.value = freq;
    filter.Q.value = q;

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, when);
    g.gain.linearRampToValueAtTime(gainPeak, when + 0.0003);
    g.gain.exponentialRampToValueAtTime(0.0001, when + duration);

    src.connect(filter);
    filter.connect(g);
    g.connect(out);

    src.start(when, Math.random() * 2.5);
    src.stop(when + duration + 0.01);
  }

  private playOmmCrisp(
    ctx: AudioContext,
    out: GainNode,
    kind: KeyKind,
    jitter: number
  ): void {
    const now = ctx.currentTime;
    const pan = (Math.random() - 0.5) * 0.18;

    if (kind === 'enter') {
      this.playCrispImpulse(ctx, out, now, 0.007, 'bandpass', 3600 * jitter, 2.4, 0.58, pan);
      this.playModalPing(ctx, out, now, 3100 * jitter, 0.008, 0.14, 'sine', pan);
      this.playModalPing(ctx, out, now, 620 * jitter, 0.009, 0.12, 'triangle', pan);
      // Tight dry roller advance tick
      this.playCrispImpulse(ctx, out, now + 0.024, 0.006, 'highpass', 4800 * jitter, 1.8, 0.34, -pan);
      this.playModalPing(ctx, out, now + 0.024, 4600 * jitter, 0.007, 0.08, 'sine', -pan);
      return;
    }

    if (kind === 'space') {
      this.playCrispImpulse(ctx, out, now, 0.008, 'bandpass', 1450 * jitter, 2.2, 0.46, pan);
      this.playCrispImpulse(ctx, out, now, 0.006, 'bandpass', 3100 * jitter, 2.6, 0.28, pan);
      this.playModalPing(ctx, out, now, 760 * jitter, 0.009, 0.12, 'triangle', pan);
      return;
    }

    if (kind === 'backspace') {
      this.playCrispImpulse(ctx, out, now, 0.006, 'highpass', 4800 * jitter, 1.9, 0.44, pan);
      this.playModalPing(ctx, out, now, 5200 * jitter, 0.006, 0.07, 'sine', pan);
      return;
    }

    this.playCrispImpulse(ctx, out, now, 0.007, 'bandpass', 3500 * jitter, 2.6, 0.56, pan);
    this.playModalPing(ctx, out, now, 3400 * jitter, 0.007, 0.11, 'sine', pan);
    this.playModalPing(ctx, out, now, 6200 * jitter, 0.006, 0.07, 'sine', pan);
    this.playModalPing(ctx, out, now, 680 * jitter, 0.008, 0.09, 'triangle', pan);
  }

  private playSilverReed(
    ctx: AudioContext,
    out: GainNode,
    kind: KeyKind,
    jitter: number
  ): void {
    const now = ctx.currentTime;
    const pan = (Math.random() - 0.5) * 0.2;

    if (kind === 'enter') {
      this.playCrispImpulse(ctx, out, now, 0.008, 'highpass', 4400 * jitter, 2.4, 0.54, pan);
      this.playModalPing(ctx, out, now, 4500 * jitter, 0.009, 0.13, 'sine', pan);
      this.playCrispImpulse(ctx, out, now + 0.026, 0.007, 'bandpass', 3100 * jitter, 3.0, 0.36, -pan);
      this.playModalPing(ctx, out, now + 0.026, 2600 * jitter, 0.008, 0.09, 'triangle', -pan);
      return;
    }

    if (kind === 'space') {
      this.playCrispImpulse(ctx, out, now, 0.008, 'bandpass', 2200 * jitter, 2.5, 0.44, pan);
      this.playModalPing(ctx, out, now, 1180 * jitter, 0.008, 0.11, 'triangle', pan);
      return;
    }

    if (kind === 'backspace') {
      this.playCrispImpulse(ctx, out, now, 0.006, 'highpass', 5600 * jitter, 2.2, 0.42, pan);
      return;
    }

    this.playCrispImpulse(ctx, out, now, 0.008, 'bandpass', 2750 * jitter, 2.4, 0.48, pan);
    this.playCrispImpulse(ctx, out, now, 0.006, 'highpass', 5200 * jitter, 2.6, 0.42, pan);
    this.playModalPing(ctx, out, now, 4800 * jitter, 0.008, 0.12, 'sine', pan);
    this.playModalPing(ctx, out, now, 8400 * jitter, 0.007, 0.07, 'sine', pan);
    this.playModalPing(ctx, out, now, 2600 * jitter, 0.009, 0.09, 'triangle', pan);
  }

  private playIvoryClick(
    ctx: AudioContext,
    out: GainNode,
    kind: KeyKind,
    jitter: number
  ): void {
    const now = ctx.currentTime;
    const pan = (Math.random() - 0.5) * 0.16;

    if (kind === 'enter') {
      this.playCrispImpulse(ctx, out, now, 0.006, 'bandpass', 5400 * jitter, 3.0, 0.54, pan);
      this.playModalPing(ctx, out, now, 1850 * jitter, 0.007, 0.16, 'triangle', pan);
      this.playCrispImpulse(ctx, out, now + 0.014, 0.005, 'highpass', 6200 * jitter, 2.2, 0.2, -pan);
      return;
    }

    if (kind === 'space') {
      this.playCrispImpulse(ctx, out, now, 0.007, 'bandpass', 1900 * jitter, 2.5, 0.46, pan);
      this.playModalPing(ctx, out, now, 1100 * jitter, 0.008, 0.14, 'triangle', pan);
      this.playCrispImpulse(ctx, out, now + 0.007, 0.005, 'bandpass', 4200 * jitter, 2.4, 0.14, pan);
      return;
    }

    if (kind === 'backspace') {
      this.playCrispImpulse(ctx, out, now, 0.005, 'bandpass', 5800 * jitter, 2.8, 0.44, pan);
      this.playModalPing(ctx, out, now, 2400 * jitter, 0.006, 0.1, 'sine', pan);
      return;
    }

    this.playCrispImpulse(ctx, out, now, 0.006, 'bandpass', 5600 * jitter, 3.2, 0.52, pan);
    this.playModalPing(ctx, out, now, 1900 * jitter, 0.006, 0.15, 'triangle', pan);
    // Dry tactile leaf-spring rebound (-12 dB)
    this.playCrispImpulse(ctx, out, now + 0.006, 0.005, 'bandpass', 4900 * jitter, 2.6, 0.14, -pan);
  }

  private playBambooTick(
    ctx: AudioContext,
    out: GainNode,
    kind: KeyKind,
    jitter: number
  ): void {
    const now = ctx.currentTime;
    const pan = (Math.random() - 0.5) * 0.2;

    if (kind === 'enter') {
      this.playCrispImpulse(ctx, out, now, 0.008, 'bandpass', 2600 * jitter, 2.8, 0.44, pan);
      this.playModalPing(ctx, out, now, 1220 * jitter, 0.012, 0.2, 'sine', pan);
      this.playModalPing(ctx, out, now, 2650 * jitter, 0.01, 0.11, 'sine', pan);
      this.playModalPing(ctx, out, now + 0.025, 1680 * jitter, 0.009, 0.12, 'sine', -pan);
      return;
    }

    if (kind === 'space') {
      this.playCrispImpulse(ctx, out, now, 0.008, 'bandpass', 1500 * jitter, 2.4, 0.36, pan);
      this.playModalPing(ctx, out, now, 780 * jitter, 0.012, 0.2, 'sine', pan);
      this.playModalPing(ctx, out, now, 1900 * jitter, 0.009, 0.09, 'sine', pan);
      return;
    }

    if (kind === 'backspace') {
      this.playCrispImpulse(ctx, out, now, 0.006, 'bandpass', 3600 * jitter, 2.6, 0.36, pan);
      this.playModalPing(ctx, out, now, 2150 * jitter, 0.008, 0.12, 'sine', pan);
      return;
    }

    this.playCrispImpulse(ctx, out, now, 0.007, 'bandpass', 2900 * jitter, 2.8, 0.4, pan);
    this.playModalPing(ctx, out, now, 1350 * jitter, 0.011, 0.2, 'sine', pan);
    this.playModalPing(ctx, out, now, 2850 * jitter, 0.01, 0.11, 'sine', pan);
    this.playModalPing(ctx, out, now, 5100 * jitter, 0.008, 0.06, 'sine', pan);
  }

  private playCrystalTap(
    ctx: AudioContext,
    out: GainNode,
    kind: KeyKind,
    jitter: number
  ): void {
    const now = ctx.currentTime;
    const pan = (Math.random() - 0.5) * 0.22;

    if (kind === 'enter') {
      const noteA = CRYSTAL_PENTATONIC_HZ[this.crystalNoteIdx % CRYSTAL_PENTATONIC_HZ.length];
      const noteB =
        CRYSTAL_PENTATONIC_HZ[(this.crystalNoteIdx + 2) % CRYSTAL_PENTATONIC_HZ.length];
      this.crystalNoteIdx = (this.crystalNoteIdx + 1) % CRYSTAL_PENTATONIC_HZ.length;
      this.playCrispImpulse(ctx, out, now, 0.006, 'highpass', 4200 * jitter, 2.4, 0.44, pan);
      this.playModalPing(ctx, out, now, noteA, 0.024, 0.09, 'sine', pan);
      this.playCrispImpulse(ctx, out, now + 0.022, 0.005, 'highpass', 4800 * jitter, 2.2, 0.26, -pan);
      this.playModalPing(ctx, out, now + 0.022, noteB, 0.026, 0.08, 'sine', -pan);
      return;
    }

    if (kind === 'space') {
      const baseHz = CRYSTAL_PENTATONIC_HZ[this.crystalNoteIdx % CRYSTAL_PENTATONIC_HZ.length] * 0.75;
      this.playCrispImpulse(ctx, out, now, 0.007, 'bandpass', 2600 * jitter, 2.4, 0.36, pan);
      this.playModalPing(ctx, out, now, baseHz, 0.02, 0.075, 'sine', pan);
      return;
    }

    if (kind === 'backspace') {
      this.playCrispImpulse(ctx, out, now, 0.005, 'highpass', 5200 * jitter, 2.2, 0.36, pan);
      this.playModalPing(ctx, out, now, 3135.96 * jitter, 0.014, 0.06, 'sine', pan);
      return;
    }

    const shimmerHz = CRYSTAL_PENTATONIC_HZ[this.crystalNoteIdx % CRYSTAL_PENTATONIC_HZ.length];
    this.crystalNoteIdx = (this.crystalNoteIdx + 1) % CRYSTAL_PENTATONIC_HZ.length;
    this.playCrispImpulse(ctx, out, now, 0.006, 'highpass', 4200 * jitter, 2.6, 0.46, pan);
    this.playModalPing(ctx, out, now, shimmerHz, 0.022, 0.085, 'sine', pan);
  }

  private playOlivetti(
    ctx: AudioContext,
    out: GainNode,
    kind: KeyKind,
    jitter: number
  ): void {
    const now = ctx.currentTime;

    if (kind === 'enter') {
      // Natural mechanical line-advance lever + subtle roller ratchet
      this.playNoiseBurst(ctx, out, now, 0.028, 'bandpass', 2400 * jitter, 1.5, 0.3);
      this.playNoiseBurst(ctx, out, now + 0.006, 0.036, 'bandpass', 900 * jitter, 1.2, 0.25);
      this.playNoiseBurst(ctx, out, now + 0.028, 0.022, 'bandpass', 1400 * jitter, 1.9, 0.2);

      const body = ctx.createOscillator();
      const bg = ctx.createGain();
      body.type = 'triangle';
      body.frequency.setValueAtTime(210 * jitter, now);
      body.frequency.exponentialRampToValueAtTime(80, now + 0.035);
      bg.gain.setValueAtTime(0.22, now);
      bg.gain.exponentialRampToValueAtTime(0.0001, now + 0.04);
      body.connect(bg);
      bg.connect(out);
      body.start(now);
      body.stop(now + 0.045);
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

  private playRemington(
    ctx: AudioContext,
    out: GainNode,
    kind: KeyKind,
    jitter: number
  ): void {
    const now = ctx.currentTime;

    if (kind === 'enter') {
      // Weighty cast-iron lever press + subtle mechanical catch
      this.playNoiseBurst(ctx, out, now, 0.042, 'bandpass', 1250 * jitter, 1.3, 0.34);
      this.playNoiseBurst(ctx, out, now + 0.032, 0.026, 'bandpass', 850 * jitter, 1.6, 0.24);

      const punch = ctx.createOscillator();
      const pg = ctx.createGain();
      punch.type = 'sine';
      punch.frequency.setValueAtTime(145 * jitter, now);
      punch.frequency.exponentialRampToValueAtTime(48, now + 0.05);
      pg.gain.setValueAtTime(0.32, now);
      pg.gain.exponentialRampToValueAtTime(0.0001, now + 0.055);
      punch.connect(pg);
      pg.connect(out);
      punch.start(now);
      punch.stop(now + 0.06);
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

  private playUnderwoodCrisp(
    ctx: AudioContext,
    out: GainNode,
    kind: KeyKind,
    jitter: number
  ): void {
    const now = ctx.currentTime;

    if (kind === 'enter') {
      // Sharp steel snap + tight platen ratchet click
      this.playNoiseBurst(ctx, out, now, 0.018, 'highpass', 3500 * jitter, 1.5, 0.32);
      this.playNoiseBurst(ctx, out, now + 0.024, 0.018, 'bandpass', 2100 * jitter, 2.2, 0.25);

      const clack = ctx.createOscillator();
      const cg = ctx.createGain();
      clack.type = 'triangle';
      clack.frequency.setValueAtTime(480 * jitter, now);
      clack.frequency.exponentialRampToValueAtTime(150, now + 0.022);
      cg.gain.setValueAtTime(0.2, now);
      cg.gain.exponentialRampToValueAtTime(0.0001, now + 0.025);
      clack.connect(cg);
      cg.connect(out);
      clack.start(now);
      clack.stop(now + 0.028);
      return;
    }

    if (kind === 'space') {
      this.playNoiseBurst(ctx, out, now, 0.024, 'bandpass', 1250 * jitter, 1.7, 0.32);
      const click = ctx.createOscillator();
      const cg = ctx.createGain();
      click.type = 'triangle';
      click.frequency.setValueAtTime(320 * jitter, now);
      click.frequency.exponentialRampToValueAtTime(110, now + 0.022);
      cg.gain.setValueAtTime(0.18, now);
      cg.gain.exponentialRampToValueAtTime(0.0001, now + 0.025);
      click.connect(cg);
      cg.connect(out);
      click.start(now);
      click.stop(now + 0.028);
      return;
    }

    if (kind === 'backspace') {
      this.playNoiseBurst(ctx, out, now, 0.016, 'highpass', 3600 * jitter, 1.4, 0.28);
      return;
    }

    this.playNoiseBurst(ctx, out, now, 0.014, 'highpass', 3800 * jitter, 1.5, 0.36);
    this.playNoiseBurst(ctx, out, now + 0.003, 0.02, 'bandpass', 1850 * jitter, 2.3, 0.26);

    const clack = ctx.createOscillator();
    const g = ctx.createGain();
    clack.type = 'triangle';
    clack.frequency.setValueAtTime(620 * jitter, now);
    clack.frequency.exponentialRampToValueAtTime(185, now + 0.016);
    g.gain.setValueAtTime(0.19, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.018);
    clack.connect(g);
    g.connect(out);
    clack.start(now);
    clack.stop(now + 0.022);
  }

  private playRoyalPortable(
    ctx: AudioContext,
    out: GainNode,
    kind: KeyKind,
    jitter: number
  ): void {
    const now = ctx.currentTime;

    if (kind === 'enter') {
      // Nimble mechanical lever tap + crisp spring settle
      this.playNoiseBurst(ctx, out, now, 0.016, 'bandpass', 2800 * jitter, 2.0, 0.32);
      this.playNoiseBurst(ctx, out, now + 0.022, 0.014, 'highpass', 3800 * jitter, 1.6, 0.22);

      const snap = ctx.createOscillator();
      const sg = ctx.createGain();
      snap.type = 'sine';
      snap.frequency.setValueAtTime(580 * jitter, now);
      snap.frequency.exponentialRampToValueAtTime(190, now + 0.018);
      sg.gain.setValueAtTime(0.17, now);
      sg.gain.exponentialRampToValueAtTime(0.0001, now + 0.022);
      snap.connect(sg);
      sg.connect(out);
      snap.start(now);
      snap.stop(now + 0.025);
      return;
    }

    if (kind === 'space') {
      this.playNoiseBurst(ctx, out, now, 0.02, 'bandpass', 1650 * jitter, 1.8, 0.28);
      this.playNoiseBurst(ctx, out, now + 0.01, 0.016, 'highpass', 2800 * jitter, 1.4, 0.16);
      return;
    }

    if (kind === 'backspace') {
      this.playNoiseBurst(ctx, out, now, 0.014, 'bandpass', 4100 * jitter, 2.0, 0.26);
      return;
    }

    this.playNoiseBurst(ctx, out, now, 0.013, 'bandpass', 2900 * jitter, 2.1, 0.34);
    this.playNoiseBurst(ctx, out, now + 0.008, 0.011, 'highpass', 4400 * jitter, 1.5, 0.22);

    const snap = ctx.createOscillator();
    const sg = ctx.createGain();
    snap.type = 'sine';
    snap.frequency.setValueAtTime(760 * jitter, now);
    snap.frequency.exponentialRampToValueAtTime(240, now + 0.013);
    sg.gain.setValueAtTime(0.15, now);
    sg.gain.exponentialRampToValueAtTime(0.0001, now + 0.015);
    snap.connect(sg);
    sg.connect(out);
    snap.start(now);
    snap.stop(now + 0.018);
  }

  private playHermesPrecision(
    ctx: AudioContext,
    out: GainNode,
    kind: KeyKind,
    jitter: number
  ): void {
    const now = ctx.currentTime;

    if (kind === 'enter') {
      // Articulate precision click + dry roller tick
      this.playNoiseBurst(ctx, out, now, 0.014, 'highpass', 4200 * jitter, 1.8, 0.3);
      this.playNoiseBurst(ctx, out, now + 0.022, 0.015, 'bandpass', 2400 * jitter, 2.4, 0.22);

      const ping = ctx.createOscillator();
      const pg = ctx.createGain();
      ping.type = 'sine';
      ping.frequency.setValueAtTime(1150 * jitter, now);
      ping.frequency.exponentialRampToValueAtTime(520, now + 0.018);
      pg.gain.setValueAtTime(0.13, now);
      pg.gain.exponentialRampToValueAtTime(0.0001, now + 0.02);
      ping.connect(pg);
      pg.connect(out);
      ping.start(now);
      ping.stop(now + 0.024);
      return;
    }

    if (kind === 'space') {
      this.playNoiseBurst(ctx, out, now, 0.018, 'bandpass', 2100 * jitter, 2.2, 0.27);
      return;
    }

    if (kind === 'backspace') {
      this.playNoiseBurst(ctx, out, now, 0.012, 'highpass', 4600 * jitter, 1.8, 0.26);
      return;
    }

    this.playNoiseBurst(ctx, out, now, 0.011, 'highpass', 4500 * jitter, 1.9, 0.34);
    this.playNoiseBurst(ctx, out, now + 0.004, 0.015, 'bandpass', 2200 * jitter, 2.6, 0.22);

    const ping = ctx.createOscillator();
    const pg = ctx.createGain();
    ping.type = 'sine';
    ping.frequency.setValueAtTime(1480 * jitter, now);
    ping.frequency.exponentialRampToValueAtTime(680, now + 0.014);
    pg.gain.setValueAtTime(0.11, now);
    pg.gain.exponentialRampToValueAtTime(0.0001, now + 0.016);
    ping.connect(pg);
    pg.connect(out);
    ping.start(now);
    ping.stop(now + 0.018);
  }
}

export const keystrokeEngine = new KeystrokeAudioEngine();
