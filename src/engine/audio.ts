import type { SoundCue } from '../types/rpg';

let sharedCtx: AudioContext | null = null;
let userUnlocked = false;

if (typeof window !== 'undefined') {
  const unlock = () => {
    userUnlocked = true;
    if (sharedCtx && sharedCtx.state === 'suspended') {
      void sharedCtx.resume().catch(() => {});
    }
  };
  window.addEventListener('pointerdown', unlock, { passive: true });
  window.addEventListener('keydown', unlock, { passive: true });
}

interface AudioLevels {
  muted: boolean;
  masterVolume: number;
  sfxVolume: number;
}

const currentLevels: AudioLevels = {
  muted: false,
  masterVolume: 0.8,
  sfxVolume: 0.85,
};

export function setAudioLevels(levels: Partial<AudioLevels>): void {
  Object.assign(currentLevels, levels);
}

export function getAudioContext(): AudioContext | null {
  try {
    const win = window as unknown as {
      AudioContext?: typeof AudioContext;
      webkitAudioContext?: typeof AudioContext;
    };
    const AudioCtx = win.AudioContext || win.webkitAudioContext;
    if (!AudioCtx) return null;
    // Evita warning de autoplay antes do primeiro gesto do usuário (exceto em ambiente de teste sem pointerdown)
    if (!sharedCtx && !userUnlocked && typeof navigator !== 'undefined' && navigator.userActivation && !navigator.userActivation.hasBeenActive) {
      return null;
    }
    if (!sharedCtx) {
      sharedCtx = new AudioCtx();
    }
    if (sharedCtx.state === 'suspended' && userUnlocked) {
      void sharedCtx.resume().catch(() => {});
    }
    return sharedCtx;
  } catch {
    return null;
  }
}

export function resetAudioContextForTest(): void {
  sharedCtx = null;
  userUnlocked = true;
}

function effectiveGain(base: number): number {
  if (currentLevels.muted) return 0;
  return Math.max(0, Math.min(1, base * currentLevels.masterVolume * currentLevels.sfxVolume));
}

function playNoiseBurst(
  ctx: AudioContext,
  duration: number,
  filterFreq: number,
  q: number,
  volume: number,
  offset = 0,
): void {
  const sampleRate = ctx.sampleRate || 44100;
  const length = Math.max(1, Math.floor(sampleRate * duration));
  const buffer = ctx.createBuffer(1, length, sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  const source = ctx.createBufferSource();
  source.buffer = buffer;

  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = filterFreq;
  filter.Q.value = q;

  const gain = ctx.createGain();
  const startAt = ctx.currentTime + offset;
  gain.gain.setValueAtTime(volume, startAt);
  gain.gain.exponentialRampToValueAtTime(0.001, startAt + duration);

  source.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  source.start(startAt);
  source.stop(startAt + duration + 0.01);
}

export function playTumbleClick(intensity = 0.7): void {
  const vol = effectiveGain(0.055 * Math.max(0.25, Math.min(1.2, intensity)));
  if (vol <= 0.001) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    const baseFreq = 165 + Math.random() * 140;
    osc.frequency.setValueAtTime(baseFreq, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.55, ctx.currentTime + 0.05);
    gain.gain.setValueAtTime(vol, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.055);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(ctx.currentTime);
    osc.stop(ctx.currentTime + 0.06);
  } catch {
    // Ignore audio errors on restricted devices
  }
}

export function playSoundCue(cue: SoundCue): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;

    if (cue === 'tumble') {
      [0, 0.14, 0.32, 0.56, 0.86, 1.24].forEach((offset, idx) => {
        const vol = effectiveGain(0.06 * Math.max(0.35, 1 - idx * 0.1));
        if (vol <= 0.001) return;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(175 + (idx % 3) * 55, now + offset);
        gain.gain.setValueAtTime(vol, now + offset);
        gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.06);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + offset);
        osc.stop(now + offset + 0.065);
      });
      return;
    }

    if (cue === 'step') {
      const vol = effectiveGain(0.065);
      if (vol <= 0.001) return;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(415, now);
      gain.gain.setValueAtTime(vol, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.17);
      return;
    }

    if (cue === 'success' || cue === 'crit') {
      const notes = cue === 'crit' ? [330, 440, 554, 659, 880] : [330, 440, 523];
      const vol = effectiveGain(cue === 'crit' ? 0.085 : 0.075);
      if (vol <= 0.001) return;
      notes.forEach((freq, i) => {
        const offset = i * 0.1;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = cue === 'crit' ? 'triangle' : 'sine';
        osc.frequency.setValueAtTime(freq, now + offset);
        gain.gain.setValueAtTime(vol, now + offset);
        gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.25);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + offset);
        osc.stop(now + offset + 0.26);
      });
      return;
    }

    if (cue === 'fail') {
      const vol = effectiveGain(0.045);
      if (vol <= 0.001) return;
      [240, 185].forEach((freq, i) => {
        const offset = i * 0.15;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(freq, now + offset);
        gain.gain.setValueAtTime(vol, now + offset);
        gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.24);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + offset);
        osc.stop(now + offset + 0.26);
      });
      return;
    }

    if (cue === 'metal') {
      const vol = effectiveGain(0.065);
      if (vol <= 0.001) return;
      [880, 1318, 2110].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = i === 0 ? 'square' : 'sine';
        osc.frequency.setValueAtTime(freq, now);
        osc.frequency.exponentialRampToValueAtTime(freq * 0.92, now + 0.18);
        gain.gain.setValueAtTime(vol / (i + 1.5), now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.23);
      });
      return;
    }

    if (cue === 'leather') {
      const vol = effectiveGain(0.09);
      if (vol <= 0.001) return;
      playNoiseBurst(ctx, 0.11, 620, 1.4, vol);
      return;
    }

    if (cue === 'potion') {
      const vol = effectiveGain(0.07);
      if (vol <= 0.001) return;
      [340, 480, 620].forEach((freq, i) => {
        const offset = i * 0.075;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + offset);
        osc.frequency.exponentialRampToValueAtTime(freq * 1.4, now + offset + 0.06);
        gain.gain.setValueAtTime(vol, now + offset);
        gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.09);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + offset);
        osc.stop(now + offset + 0.1);
      });
      return;
    }

    if (cue === 'coins') {
      const vol = effectiveGain(0.065);
      if (vol <= 0.001) return;
      [1560, 2093, 2637].forEach((freq, i) => {
        const offset = i * 0.05;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + offset);
        gain.gain.setValueAtTime(vol, now + offset);
        gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.14);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + offset);
        osc.stop(now + offset + 0.15);
      });
      return;
    }

    if (cue === 'pageTurn') {
      const vol = effectiveGain(0.055);
      if (vol <= 0.001) return;
      playNoiseBurst(ctx, 0.18, 1850, 0.85, vol);
      return;
    }

    if (cue === 'fanfare') {
      const vol = effectiveGain(0.085);
      if (vol <= 0.001) return;
      [
        { f: 262, t: 0, d: 0.22 },
        { f: 330, t: 0.12, d: 0.22 },
        { f: 392, t: 0.24, d: 0.25 },
        { f: 523, t: 0.38, d: 0.55 },
        { f: 659, t: 0.38, d: 0.55 },
      ].forEach(({ f, t, d }) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(f, now + t);
        gain.gain.setValueAtTime(vol, now + t);
        gain.gain.exponentialRampToValueAtTime(0.001, now + t + d);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + t);
        osc.stop(now + t + d + 0.02);
      });
      return;
    }

    if (cue === 'damageHit') {
      const vol = effectiveGain(0.14);
      if (vol <= 0.001) return;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(125, now);
      osc.frequency.exponentialRampToValueAtTime(38, now + 0.24);
      gain.gain.setValueAtTime(vol, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.3);
      playNoiseBurst(ctx, 0.09, 280, 1.1, vol * 0.45);
    }
  } catch {
    // Ignore audio errors
  }
}
