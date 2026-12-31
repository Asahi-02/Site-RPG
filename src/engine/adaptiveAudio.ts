import { DICE_SKIN_UNLOCKS } from '../data/scenariosMeta';
import type { AudioProfile, DamageElement, GameMode } from '../types/expansion';
import { getAudioContext } from './audio';

let currentProfile: AudioProfile = 'full';
let currentMusicGain: GainNode | null = null;
let currentMusicOscs: OscillatorNode[] = [];
let activeTrack: string = 'off';
let hapticsEnabled = true;

export function setAdaptiveAudioConfig(profile: AudioProfile, haptics: boolean): void {
  currentProfile = profile;
  hapticsEnabled = haptics;
  if (profile !== 'full') {
    stopMusicTrack();
  }
}

export function triggerHaptic(pattern: number | number[]): void {
  if (!hapticsEnabled) return;
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(pattern);
    }
  } catch {
    // ignore on unsupported platforms
  }
}

export function stopMusicTrack(): void {
  if (!currentMusicGain) return;
  try {
    const ctx = currentMusicGain.context;
    currentMusicGain.gain.cancelScheduledValues(ctx.currentTime);
    currentMusicGain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.35);
    const oldOscs = currentMusicOscs;
    const oldGain = currentMusicGain;
    window.setTimeout(() => {
      oldOscs.forEach((o) => {
        try {
          o.stop();
        } catch {
          // ignore
        }
      });
      try {
        oldGain.disconnect();
      } catch {
        // ignore
      }
    }, 1500);
  } catch {
    // ignore
  }
  currentMusicGain = null;
  currentMusicOscs = [];
  activeTrack = 'off';
}

export function switchAdaptiveMusic(mode: GameMode, isBoss: boolean, volume = 0.25, muted = false): void {
  const track = isBoss ? 'boss' : mode;
  if (muted || currentProfile !== 'full' || volume <= 0.01) {
    stopMusicTrack();
    return;
  }
  if (activeTrack === track) return;
  stopMusicTrack();

  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const master = ctx.createGain();
    master.gain.setValueAtTime(0.0001, ctx.currentTime);
    master.connect(ctx.destination);

    const freqs =
      track === 'boss'
        ? [55, 82.4, 110, 130.8]
        : track === 'tactical'
          ? [110, 146.8, 164.8]
          : track === 'camp'
            ? [130.8, 196, 246.9]
            : track === 'city'
              ? [146.8, 220, 293.6]
              : [98, 146.8, 196];

    const oscs: OscillatorNode[] = [];
    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      const filter = ctx.createBiquadFilter();
      osc.type = track === 'boss' ? 'sawtooth' : idx === 0 ? 'sine' : 'triangle';
      osc.frequency.value = f;
      filter.type = 'lowpass';
      filter.frequency.value = track === 'boss' ? 320 : track === 'tactical' ? 420 : 280;
      g.gain.value = 0.09 / (idx + 1);
      osc.connect(filter);
      filter.connect(g);
      g.connect(master);
      osc.start();
      oscs.push(osc);
    });

    master.gain.setTargetAtTime(Math.min(0.18, volume * 0.16), ctx.currentTime, 0.5);
    currentMusicGain = master;
    currentMusicOscs = oscs;
    activeTrack = track;
  } catch {
    // ignore
  }
}

export function setMusicDucking(ducked: boolean): void {
  if (!currentMusicGain) return;
  try {
    const ctx = currentMusicGain.context;
    currentMusicGain.gain.setTargetAtTime(ducked ? 0.018 : 0.08, ctx.currentTime, 0.15);
  } catch {
    // ignore
  }
}

export function playElementSound(element: DamageElement): void {
  if (currentProfile === 'quiet') return;
  const ctx = getAudioContext();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    const map: Record<DamageElement, { type: OscillatorType; f1: number; f2: number }> = {
      fisico: { type: 'triangle', f1: 180, f2: 75 },
      cortante: { type: 'sawtooth', f1: 720, f2: 190 },
      perfurante: { type: 'triangle', f1: 980, f2: 320 },
      fogo: { type: 'sawtooth', f1: 240, f2: 90 },
      gelo: { type: 'sine', f1: 1480, f2: 880 },
      raio: { type: 'square', f1: 1200, f2: 260 },
      veneno: { type: 'triangle', f1: 310, f2: 150 },
      sagrado: { type: 'sine', f1: 587, f2: 880 },
      sombrio: { type: 'sawtooth', f1: 140, f2: 52 },
    };
    const cfg = map[element] || map.fisico;
    osc.type = cfg.type;
    osc.frequency.setValueAtTime(cfg.f1, now);
    osc.frequency.exponentialRampToValueAtTime(cfg.f2, now + 0.18);
    g.gain.setValueAtTime(0.06, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.21);
  } catch {
    // ignore
  }
}

export function playFootstepTerrain(terrain: string): void {
  if (currentProfile === 'quiet') return;
  const ctx = getAudioContext();
  if (!ctx) return;
  try {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = terrain === 'water' ? 'sine' : 'triangle';
    const base = terrain === 'stone' || terrain === 'pillar' ? 320 : terrain === 'water' ? 460 : 150;
    osc.frequency.setValueAtTime(base, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(base * 0.55, ctx.currentTime + 0.06);
    g.gain.setValueAtTime(0.04, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.07);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.08);
  } catch {
    // ignore
  }
}

export function playSkinDiceSignature(skinKey: string): void {
  if (currentProfile === 'quiet') return;
  const ctx = getAudioContext();
  if (!ctx) return;
  const pitch = DICE_SKIN_UNLOCKS[skinKey]?.soundPitch || 1;
  try {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = skinKey === 'arcane' || skinKey === 'celestial' ? 'sine' : 'triangle';
    osc.frequency.setValueAtTime(240 * pitch, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(160 * pitch, ctx.currentTime + 0.09);
    g.gain.setValueAtTime(0.055, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.1);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.11);
  } catch {
    // ignore
  }
}

export function playUnlockHarp(): void {
  if (currentProfile === 'quiet') return;
  const ctx = getAudioContext();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    [523, 659, 784, 1046, 1318].forEach((f, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now + i * 0.08);
      g.gain.setValueAtTime(0.07, now + i * 0.08);
      g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.08 + 0.45);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now + i * 0.08);
      osc.stop(now + i * 0.08 + 0.48);
    });
  } catch {
    // ignore
  }
}

export function playHeartbeat(): void {
  if (currentProfile === 'quiet') return;
  const ctx = getAudioContext();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    [0, 0.22].forEach((off) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(72, now + off);
      osc.frequency.exponentialRampToValueAtTime(38, now + off + 0.15);
      g.gain.setValueAtTime(0.09, now + off);
      g.gain.exponentialRampToValueAtTime(0.001, now + off + 0.16);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now + off);
      osc.stop(now + off + 0.18);
    });
  } catch {
    // ignore
  }
}

export function playTelegraphAlert(): void {
  if (currentProfile === 'quiet') return;
  const ctx = getAudioContext();
  if (!ctx) return;
  try {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(420, ctx.currentTime);
    osc.frequency.setValueAtTime(310, ctx.currentTime + 0.12);
    g.gain.setValueAtTime(0.05, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.28);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.3);
  } catch {
    // ignore
  }
}

export function getTTSVoiceProfile(role: 'dm' | 'warrior' | 'elf'): { pitch: number; rate: number } {
  if (role === 'warrior') return { pitch: 0.78, rate: 0.92 };
  if (role === 'elf') return { pitch: 1.18, rate: 1.04 };
  return { pitch: 0.96, rate: 0.98 };
}
