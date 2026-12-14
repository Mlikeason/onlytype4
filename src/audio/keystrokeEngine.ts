import {
  ensureAudioReady,
  getRunningAudioContext,
  getWhiteNoiseBuffer,
} from './audioContext';

export type KeystrokeProfileId =
  | 'off'
  | 'olivetti-crisp'
  | 'olivetti-light'
  | 'olivetti-studio'
  | 'vintage-olivetti';

export interface KeystrokeProfile {
  id: KeystrokeProfileId;
  name: string;
  subtitle: string;
}

export const KEYSTROKE_PROFILES: KeystrokeProfile[] = [
  {
    id: 'olivetti-crisp',
    name: 'Olivetti Crisp',
    subtitle: 'Brighter, tighter mechanical click with crisp release',
  },
  {
    id: 'olivetti-light',
    name: 'Olivetti Light',
    subtitle: 'Featherlight portable snap with fast paper click',
  },
  {
    id: 'olivetti-studio',
    name: 'Olivetti Studio',
    subtitle: 'Sharp dry front edge & tight platen clack',
  },
  {
    id: 'vintage-olivetti',
    name: 'Vintage Olivetti',
    subtitle: 'Classic warm mechanical keybar & platen click',
  },
];

export function isValidKeystrokeProfile(id: string): id is KeystrokeProfileId {
  return id === 'off' || KEYSTROKE_PROFILES.some((p) => p.id === id);
}

export type KeyKind = 'char' | 'space' | 'enter' | 'backspace';

class KeystrokeAudioEngine {
  private profile: KeystrokeProfileId = 'olivetti-crisp';
  private volume = 0.65;
  private muted = false;
  private masterGain: GainNode | null = null;
  private previewTimers: number[] = [];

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
      : 'olivetti-crisp';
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
    const active = isValidKeystrokeProfile(requested)
      ? requested
      : 'olivetti-crisp';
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
    const jitter = 0.94 + Math.random() * 0.12;
    const pan = (Math.random() - 0.5) * 0.16; // Subtle ±0.08 stereo spread

    switch (active) {
      case 'olivetti-crisp':
        this.playOlivettiCrisp(ctx, out, kind, jitter, pan);
        break;
      case 'olivetti-light':
        this.playOlivettiLight(ctx, out, kind, jitter, pan);
        break;
      case 'olivetti-studio':
        this.playOlivettiStudio(ctx, out, kind, jitter, pan);
        break;
      case 'vintage-olivetti':
        this.playVintageOlivetti(ctx, out, kind, jitter, pan);
        break;
    }
  }

  /**
   * Cancels any queued preview and plays a crisp 4-key typing cadence + Enter.
   */
  public preview(profileId: KeystrokeProfileId): void {
    for (const id of this.previewTimers) {
      window.clearTimeout(id);
    }
    this.previewTimers = [];

    if (profileId === 'off') return;
    void this.play('char', profileId);
    this.previewTimers.push(
      window.setTimeout(() => void this.play('char', profileId), 95),
      window.setTimeout(() => void this.play('char', profileId), 185),
      window.setTimeout(() => void this.play('space', profileId), 285),
      window.setTimeout(() => void this.play('enter', profileId), 410)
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
        // Fallback to direct connection
      }
    }
    node.connect(out);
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
    pan = 0
  ): void {
    const src = ctx.createBufferSource();
    src.buffer = getWhiteNoiseBuffer(ctx);
    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.value = freq;
    filter.Q.value = q;

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, when);
    g.gain.linearRampToValueAtTime(gainPeak, when + 0.00025);
    g.gain.exponentialRampToValueAtTime(0.0001, when + duration);

    src.connect(filter);
    filter.connect(g);
    this.connectWithPan(ctx, g, pan, out);

    src.start(when, Math.random() * 2.5);
    src.stop(when + duration + 0.008);
  }

  private playDampedBody(
    ctx: AudioContext,
    out: AudioNode,
    when: number,
    startFreq: number,
    endFreq: number,
    duration: number,
    gainPeak: number,
    pan = 0
  ): void {
    const body = ctx.createOscillator();
    const bg = ctx.createGain();
    body.type = 'triangle';
    body.frequency.setValueAtTime(startFreq, when);
    body.frequency.exponentialRampToValueAtTime(endFreq, when + duration);
    bg.gain.setValueAtTime(0.0001, when);
    bg.gain.linearRampToValueAtTime(gainPeak, when + 0.0003);
    bg.gain.exponentialRampToValueAtTime(0.0001, when + duration);
    body.connect(bg);
    this.connectWithPan(ctx, bg, pan, out);
    body.start(when);
    body.stop(when + duration + 0.005);
  }

  private playOlivettiCrisp(
    ctx: AudioContext,
    out: GainNode,
    kind: KeyKind,
    jitter: number,
    pan: number
  ): void {
    const now = ctx.currentTime;

    if (kind === 'enter') {
      this.playNoiseBurst(ctx, out, now, 0.017, 'bandpass', 3200 * jitter, 1.8, 0.34, pan);
      this.playNoiseBurst(ctx, out, now + 0.003, 0.019, 'bandpass', 1250 * jitter, 1.5, 0.24, pan);
      this.playDampedBody(ctx, out, now, 280 * jitter, 105, 0.019, 0.16, pan);
      // Clean crisp roller catch tick
      this.playNoiseBurst(ctx, out, now + 0.025, 0.014, 'bandpass', 2200 * jitter, 2.0, 0.22, -pan);
      return;
    }

    if (kind === 'space') {
      this.playNoiseBurst(ctx, out, now, 0.024, 'bandpass', 1100 * jitter, 1.6, 0.32, pan);
      this.playNoiseBurst(ctx, out, now + 0.003, 0.014, 'bandpass', 2500 * jitter, 1.9, 0.18, pan);
      this.playDampedBody(ctx, out, now, 195 * jitter, 88, 0.02, 0.17, pan);
      return;
    }

    if (kind === 'backspace') {
      this.playNoiseBurst(ctx, out, now, 0.015, 'highpass', 3300 * jitter, 1.5, 0.26, pan);
      return;
    }

    this.playNoiseBurst(ctx, out, now, 0.015, 'bandpass', 3300 * jitter, 1.9, 0.36, pan);
    this.playNoiseBurst(ctx, out, now + 0.002, 0.018, 'bandpass', 1350 * jitter, 1.5, 0.22, pan);
    this.playDampedBody(ctx, out, now, 310 * jitter, 115, 0.017, 0.13, pan);
  }

  private playOlivettiLight(
    ctx: AudioContext,
    out: GainNode,
    kind: KeyKind,
    jitter: number,
    pan: number
  ): void {
    const now = ctx.currentTime;

    if (kind === 'enter') {
      this.playNoiseBurst(ctx, out, now, 0.013, 'bandpass', 3800 * jitter, 2.0, 0.32, pan);
      this.playDampedBody(ctx, out, now, 340 * jitter, 135, 0.014, 0.12, pan);
      this.playNoiseBurst(ctx, out, now + 0.022, 0.011, 'bandpass', 2700 * jitter, 2.1, 0.2, -pan);
      return;
    }

    if (kind === 'space') {
      this.playNoiseBurst(ctx, out, now, 0.018, 'bandpass', 1450 * jitter, 1.8, 0.29, pan);
      this.playDampedBody(ctx, out, now, 230 * jitter, 105, 0.015, 0.13, pan);
      return;
    }

    if (kind === 'backspace') {
      this.playNoiseBurst(ctx, out, now, 0.012, 'highpass', 3900 * jitter, 1.6, 0.25, pan);
      return;
    }

    this.playNoiseBurst(ctx, out, now, 0.011, 'bandpass', 3900 * jitter, 2.0, 0.34, pan);
    this.playNoiseBurst(ctx, out, now + 0.002, 0.013, 'bandpass', 1700 * jitter, 1.7, 0.19, pan);
    this.playDampedBody(ctx, out, now, 370 * jitter, 145, 0.012, 0.1, pan);
  }

  private playOlivettiStudio(
    ctx: AudioContext,
    out: GainNode,
    kind: KeyKind,
    jitter: number,
    pan: number
  ): void {
    const now = ctx.currentTime;

    if (kind === 'enter') {
      this.playNoiseBurst(ctx, out, now, 0.011, 'highpass', 4000 * jitter, 1.8, 0.26, pan);
      this.playNoiseBurst(ctx, out, now, 0.017, 'bandpass', 2300 * jitter, 2.1, 0.3, pan);
      this.playDampedBody(ctx, out, now, 255 * jitter, 98, 0.02, 0.17, pan);
      this.playNoiseBurst(ctx, out, now + 0.025, 0.014, 'bandpass', 1750 * jitter, 2.2, 0.22, -pan);
      return;
    }

    if (kind === 'space') {
      this.playNoiseBurst(ctx, out, now, 0.022, 'bandpass', 980 * jitter, 1.7, 0.31, pan);
      this.playNoiseBurst(ctx, out, now, 0.011, 'highpass', 2900 * jitter, 1.8, 0.16, pan);
      this.playDampedBody(ctx, out, now, 180 * jitter, 82, 0.02, 0.17, pan);
      return;
    }

    if (kind === 'backspace') {
      this.playNoiseBurst(ctx, out, now, 0.012, 'highpass', 4100 * jitter, 1.8, 0.27, pan);
      return;
    }

    this.playNoiseBurst(ctx, out, now, 0.009, 'highpass', 4200 * jitter, 1.8, 0.26, pan);
    this.playNoiseBurst(ctx, out, now, 0.016, 'bandpass', 2400 * jitter, 2.2, 0.3, pan);
    this.playNoiseBurst(ctx, out, now + 0.003, 0.019, 'bandpass', 1150 * jitter, 1.6, 0.2, pan);
    this.playDampedBody(ctx, out, now, 270 * jitter, 100, 0.018, 0.14, pan);
  }

  private playVintageOlivetti(
    ctx: AudioContext,
    out: GainNode,
    kind: KeyKind,
    jitter: number,
    pan: number
  ): void {
    const now = ctx.currentTime;

    if (kind === 'enter') {
      this.playNoiseBurst(ctx, out, now, 0.028, 'bandpass', 2400 * jitter, 1.5, 0.3, pan);
      this.playNoiseBurst(ctx, out, now + 0.006, 0.036, 'bandpass', 900 * jitter, 1.2, 0.25, pan);
      this.playNoiseBurst(ctx, out, now + 0.028, 0.022, 'bandpass', 1400 * jitter, 1.9, 0.2, -pan);
      this.playDampedBody(ctx, out, now, 210 * jitter, 80, 0.035, 0.22, pan);
      return;
    }

    if (kind === 'space') {
      this.playNoiseBurst(ctx, out, now, 0.045, 'bandpass', 620 * jitter, 1.4, 0.34, pan);
      this.playDampedBody(ctx, out, now, 145 * jitter, 65, 0.04, 0.24, pan);
      return;
    }

    if (kind === 'backspace') {
      this.playNoiseBurst(ctx, out, now, 0.026, 'highpass', 2400 * jitter, 1.2, 0.24, pan);
      return;
    }

    this.playNoiseBurst(ctx, out, now, 0.025, 'bandpass', 2600 * jitter, 1.6, 0.32, pan);
    this.playNoiseBurst(ctx, out, now + 0.005, 0.035, 'bandpass', 950 * jitter, 1.2, 0.22, pan);
    this.playDampedBody(ctx, out, now, 260 * jitter, 95, 0.025, 0.16, pan);
  }
}

export const keystrokeEngine = new KeystrokeAudioEngine();
