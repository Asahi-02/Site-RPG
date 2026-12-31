import { useCallback, useEffect, useState } from 'react';
import { setAudioLevels } from '../engine/audio';
import { updateAmbientSound } from '../engine/ambient';
import type { Settings } from '../types/rpg';

export const SETTINGS_STORAGE_KEY = 'cronicas_d20_settings_v4';
export const SESSION_API_KEY_STORAGE = 'cronicas_d20_session_api_key';

export const DEFAULT_SETTINGS: Settings = {
  apiKey: '',
  sessionOnlyKey: false,
  proxyUrl: '',
  model: 'gemini-2.5-flash',
  theme: 'grimoire',
  skin: 'obsidian',
  dmStyle: 'epico',
  narrativeLength: 'media',
  typewriterEnabled: true,
  fastRoll: false,
  muted: false,
  masterVolume: 0.8,
  sfxVolume: 0.85,
  ambientVolume: 0.45,
  ambientSound: 'off',
  ttsAuto: false,
  fontScale: 'md',
  onboardingSeen: false,
  colorblindMode: false,
  dyslexicFont: false,
  highContrast: false,
  animationIntensity: 'balanced',
  hapticsEnabled: true,
  suppliesMode: false,
  instructorMode: false,
  literaryRegister: 'cinematografico',
  audioProfile: 'full',
  criticalEffectsExtra: true,
};

function loadInitialSettings(): Settings {
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    const parsed = raw ? (JSON.parse(raw) as Partial<Settings>) : {};
    const sessionKey = sessionStorage.getItem(SESSION_API_KEY_STORAGE) || '';
    const sessionOnlyKey = Boolean(parsed.sessionOnlyKey);
    const apiKey = sessionOnlyKey ? sessionKey : parsed.apiKey || '';
    return {
      ...DEFAULT_SETTINGS,
      ...parsed,
      apiKey,
      sessionOnlyKey,
    };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function useSettings() {
  const [settings, setSettings] = useState<Settings>(loadInitialSettings);

  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-theme', settings.theme || 'grimoire');
    root.toggleAttribute('data-high-contrast', Boolean(settings.highContrast));
    root.toggleAttribute('data-dyslexic', Boolean(settings.dyslexicFont));
    root.toggleAttribute('data-colorblind', Boolean(settings.colorblindMode));
    root.toggleAttribute('data-reduced-motion', settings.animationIntensity === 'reduced');
    try {
      const toPersist: Settings = {
        ...settings,
        apiKey: settings.sessionOnlyKey ? '' : settings.apiKey,
      };
      localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(toPersist));
      if (settings.sessionOnlyKey) {
        if (settings.apiKey) {
          sessionStorage.setItem(SESSION_API_KEY_STORAGE, settings.apiKey);
        } else {
          sessionStorage.removeItem(SESSION_API_KEY_STORAGE);
        }
      } else {
        sessionStorage.removeItem(SESSION_API_KEY_STORAGE);
      }
    } catch {
      // ignore storage errors
    }
  }, [settings]);

  useEffect(() => {
    setAudioLevels({
      muted: settings.muted,
      masterVolume: settings.masterVolume,
      sfxVolume: settings.sfxVolume,
    });
    updateAmbientSound(
      settings.ambientSound,
      settings.masterVolume * settings.ambientVolume,
      settings.muted,
    );
  }, [
    settings.muted,
    settings.masterVolume,
    settings.sfxVolume,
    settings.ambientVolume,
    settings.ambientSound,
  ]);

  const updateSettings = useCallback((patch: Partial<Settings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const cycleTheme = useCallback(() => {
    const order: Settings['theme'][] = ['grimoire', 'parchment', 'elven', 'obsidian'];
    setSettings((prev) => ({
      ...prev,
      theme: order[(order.indexOf(prev.theme) + 1) % order.length],
    }));
  }, []);

  const cycleSkin = useCallback(() => {
    const order: Settings['skin'][] = [
      'obsidian',
      'ruby',
      'ivory',
      'emerald',
      'steel',
      'arcane',
      'bone',
      'celestial',
      'shattered',
      'luckyGold',
    ];
    setSettings((prev) => ({
      ...prev,
      skin: order[(order.indexOf(prev.skin) + 1) % order.length],
    }));
  }, []);

  return { settings, setSettings, updateSettings, cycleTheme, cycleSkin };
}
