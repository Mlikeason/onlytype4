/**
 * Shared singleton Web Audio context, cached noise buffers, and synthetic reverb IR.
 */

let sharedCtx: AudioContext | null = null;
let whiteNoiseBuffer: AudioBuffer | null = null;
let pinkNoiseBuffer: AudioBuffer | null = null;
let brownNoiseBuffer: AudioBuffer | null = null;
let reverbIRBuffer: AudioBuffer | null = null;
let crispImpulseBuffer: AudioBuffer | null = null;

export function getAudioContext(): AudioContext {
  if (!sharedCtx) {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    try {
      sharedCtx = new AudioCtx({ latencyHint: 'interactive' });
    } catch {
      sharedCtx = new AudioCtx();
    }
  }
  return sharedCtx;
}

export function getRunningAudioContext(): AudioContext | null {
  return sharedCtx && sharedCtx.state === 'running' ? sharedCtx : null;
}

export async function ensureAudioReady(): Promise<AudioContext> {
  const ctx = getAudioContext();
  if (ctx.state === 'suspended') {
    await ctx.resume();
  }
  return ctx;
}

export function getWhiteNoiseBuffer(ctx: AudioContext): AudioBuffer {
  if (whiteNoiseBuffer && whiteNoiseBuffer.sampleRate === ctx.sampleRate) {
    return whiteNoiseBuffer;
  }
  const length = ctx.sampleRate * 4;
  const buffer = ctx.createBuffer(2, length, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const data = buffer.getChannelData(ch);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
  }
  whiteNoiseBuffer = buffer;
  return buffer;
}

export function getPinkNoiseBuffer(ctx: AudioContext): AudioBuffer {
  if (pinkNoiseBuffer && pinkNoiseBuffer.sampleRate === ctx.sampleRate) {
    return pinkNoiseBuffer;
  }
  const length = ctx.sampleRate * 4;
  const buffer = ctx.createBuffer(2, length, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const data = buffer.getChannelData(ch);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.085;
      b6 = white * 0.115926;
    }
  }
  pinkNoiseBuffer = buffer;
  return buffer;
}

export function getBrownNoiseBuffer(ctx: AudioContext): AudioBuffer {
  if (brownNoiseBuffer && brownNoiseBuffer.sampleRate === ctx.sampleRate) {
    return brownNoiseBuffer;
  }
  const length = ctx.sampleRate * 4;
  const buffer = ctx.createBuffer(2, length, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const data = buffer.getChannelData(ch);
    let lastOut = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      lastOut = (lastOut + 0.02 * white) / 1.02;
      data[i] = lastOut * 3.2;
    }
  }
  brownNoiseBuffer = buffer;
  return buffer;
}

/**
 * Generates a smooth stereo synthetic reverb impulse response (~2.8s decay).
 */
export function getReverbIR(ctx: AudioContext): AudioBuffer {
  if (reverbIRBuffer && reverbIRBuffer.sampleRate === ctx.sampleRate) {
    return reverbIRBuffer;
  }
  const duration = 2.8;
  const length = Math.floor(ctx.sampleRate * duration);
  const buffer = ctx.createBuffer(2, length, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const data = buffer.getChannelData(ch);
    let lp = 0;
    for (let i = 0; i < length; i++) {
      const t = i / length;
      const env = Math.pow(1 - t, 2.6);
      const raw = (Math.random() * 2 - 1) * env;
      // Gently darken tail for warmth
      lp = lp * 0.65 + raw * 0.35;
      data[i] = lp;
    }
  }
  reverbIRBuffer = buffer;
  return buffer;
}

/**
 * Generates an ~18ms crisp dry mechanical contact transient impulse
 * (immediate sample-0 peak decaying over 1.8ms with micro high-frequency texture).
 */
export function getCrispImpulseBuffer(ctx: AudioContext): AudioBuffer {
  if (crispImpulseBuffer && crispImpulseBuffer.sampleRate === ctx.sampleRate) {
    return crispImpulseBuffer;
  }
  const length = Math.max(128, Math.floor(ctx.sampleRate * 0.018));
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  const tauSamples = ctx.sampleRate * 0.0018;
  for (let i = 0; i < length; i++) {
    const env = Math.exp(-i / tauSamples);
    if (i === 0) {
      data[i] = 1.0;
    } else if (i === 1) {
      data[i] = -0.82;
    } else {
      const microTexture = Math.random() * 2 - 1;
      data[i] = microTexture * env;
    }
  }
  crispImpulseBuffer = buffer;
  return buffer;
}
