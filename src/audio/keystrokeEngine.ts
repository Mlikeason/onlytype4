import { ensureAudioReady, getWhiteNoiseBuffer } from './audioContext';

export type KeystrokeProfileId =
  | 'off'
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

class KeystrokeAudioEngine {
  private profile: KeystrokeProfileId = 'vintage-olivetti';
  private volume = 0.65;
  private muted = false;
  private masterGain: GainNode | null = null;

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
      : 'vintage-olivetti';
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
        0.02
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
        0.02
      );
    }
  }

  public getVolume(): number {
    return this.volume;
  }

  public async play(
    kind: KeyKind = 'char',
    overrideProfile?: KeystrokeProfileId
  ): Promise<void> {
    if (this.muted) return;
    const requested = overrideProfile ?? this.profile;
    const active = isValidKeystrokeProfile(requested)
      ? requested
      : 'vintage-olivetti';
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
    g.gain.linearRampToValueAtTime(gainPeak, when + 0.0015);
    g.gain.exponentialRampToValueAtTime(0.0001, when + duration);

    src.connect(filter);
    filter.connect(g);
    g.connect(out);

    src.start(when, Math.random() * 2.5);
    src.stop(when + duration + 0.01);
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
