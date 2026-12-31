import type { AmbientSoundKey } from '../types/rpg';
import { getAudioContext } from './audio';

export const AMBIENT_OPTIONS: Array<{ key: AmbientSoundKey; label: string }> = [
  { key: 'off', label: 'Desligado' },
  { key: 'forest', label: 'Floresta & Vento' },
  { key: 'rain', label: 'Chuva Suave' },
  { key: 'tavern', label: 'Lareira de Taverna' },
  { key: 'dungeon', label: 'Eco de Masmorra' },
];

interface AmbientGraph {
  mode: AmbientSoundKey;
  masterGain: GainNode;
  sources: AudioScheduledSourceNode[];
}

let activeGraph: AmbientGraph | null = null;

function createNoiseBuffer(ctx: AudioContext, seconds = 3, brown = false): AudioBuffer {
  const sampleRate = ctx.sampleRate || 44100;
  const length = Math.floor(sampleRate * seconds);
  const buffer = ctx.createBuffer(1, length, sampleRate);
  const out = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < length; i++) {
    const white = Math.random() * 2 - 1;
    if (brown) {
      last = (last + 0.02 * white) / 1.02;
      out[i] = last * 3.2;
    } else {
      out[i] = white;
    }
  }
  return buffer;
}

export function stopAmbient(): void {
  if (!activeGraph) return;
  try {
    const { masterGain, sources } = activeGraph;
    const ctx = masterGain.context;
    masterGain.gain.cancelScheduledValues(ctx.currentTime);
    masterGain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.12);
    setTimeout(() => {
      sources.forEach((src) => {
        try {
          src.stop();
        } catch {
          // already stopped
        }
      });
      try {
        masterGain.disconnect();
      } catch {
        // ignore
      }
    }, 350);
  } catch {
    // ignore
  }
  activeGraph = null;
}

export function updateAmbientSound(
  mode: AmbientSoundKey,
  volume: number,
  muted: boolean,
): void {
  if (mode === 'off' || muted || volume <= 0.005) {
    stopAmbient();
    return;
  }

  const ctx = getAudioContext();
  if (!ctx) return;

  const targetGain = Math.max(0.001, Math.min(0.25, volume * 0.16));

  if (activeGraph && activeGraph.mode === mode) {
    try {
      activeGraph.masterGain.gain.setTargetAtTime(targetGain, ctx.currentTime, 0.25);
    } catch {
      // ignore
    }
    return;
  }

  stopAmbient();

  try {
    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(0.0001, ctx.currentTime);
    masterGain.connect(ctx.destination);
    const sources: AudioScheduledSourceNode[] = [];

    if (mode === 'forest') {
      const noise = ctx.createBufferSource();
      noise.buffer = createNoiseBuffer(ctx, 4, true);
      noise.loop = true;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 340;
      filter.Q.value = 0.7;

      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      lfo.frequency.value = 0.14;
      lfoGain.gain.value = 180;
      lfo.connect(lfoGain);
      lfoGain.connect(filter.frequency);

      noise.connect(filter);
      filter.connect(masterGain);
      noise.start();
      lfo.start();
      sources.push(noise, lfo);
    } else if (mode === 'rain') {
      const noise = ctx.createBufferSource();
      noise.buffer = createNoiseBuffer(ctx, 3, false);
      noise.loop = true;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 1650;
      filter.Q.value = 0.55;
      noise.connect(filter);
      filter.connect(masterGain);
      noise.start();
      sources.push(noise);
    } else if (mode === 'tavern') {
      const rumble = ctx.createBufferSource();
      rumble.buffer = createNoiseBuffer(ctx, 4, true);
      rumble.loop = true;
      const lowpass = ctx.createBiquadFilter();
      lowpass.type = 'lowpass';
      lowpass.frequency.value = 260;
      rumble.connect(lowpass);
      lowpass.connect(masterGain);
      rumble.start();

      const drone = ctx.createOscillator();
      drone.type = 'triangle';
      drone.frequency.value = 110;
      const droneGain = ctx.createGain();
      droneGain.gain.value = 0.12;
      drone.connect(droneGain);
      droneGain.connect(masterGain);
      drone.start();
      sources.push(rumble, drone);
    } else if (mode === 'dungeon') {
      const drone1 = ctx.createOscillator();
      drone1.type = 'sine';
      drone1.frequency.value = 62;
      const drone2 = ctx.createOscillator();
      drone2.type = 'triangle';
      drone2.frequency.value = 93;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 180;
      const dGain = ctx.createGain();
      dGain.gain.value = 0.45;
      drone1.connect(filter);
      drone2.connect(filter);
      filter.connect(dGain);
      dGain.connect(masterGain);
      drone1.start();
      drone2.start();
      sources.push(drone1, drone2);
    }

    masterGain.gain.setTargetAtTime(targetGain, ctx.currentTime, 0.35);
    activeGraph = { mode, masterGain, sources };
  } catch {
    activeGraph = null;
  }
}
