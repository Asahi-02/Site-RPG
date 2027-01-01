import { useEffect, useState, type FormEvent } from 'react';
import { testGeminiConnection } from '../engine/dm';
import type { DMStyle, NarrativeLength, Settings, ThemeKey } from '../types/rpg';
import { Modal } from './ui/Modal';

interface SettingsModalProps {
  open: boolean;
  settings: Settings;
  onClose: () => void;
  onSave: (patch: Partial<Settings>) => void;
  onClearApiKey: () => void;
}

export function SettingsModal({
  open,
  settings,
  onClose,
  onSave,
  onClearApiKey,
}: SettingsModalProps) {
  const [apiKey, setApiKey] = useState(settings.apiKey);
  const [sessionOnlyKey, setSessionOnlyKey] = useState(settings.sessionOnlyKey);
  const [proxyUrl, setProxyUrl] = useState(settings.proxyUrl);
  const [model, setModel] = useState(settings.model);
  const [dmStyle, setDmStyle] = useState<DMStyle>(settings.dmStyle);
  const [narrativeLength, setNarrativeLength] = useState<NarrativeLength>(settings.narrativeLength);
  const [typewriterEnabled, setTypewriterEnabled] = useState(settings.typewriterEnabled);
  const [fastRoll, setFastRoll] = useState(settings.fastRoll);
  const [ttsAuto, setTtsAuto] = useState(settings.ttsAuto);
  const [theme, setTheme] = useState<ThemeKey>(settings.theme);
  const [sfxVolume, setSfxVolume] = useState(settings.sfxVolume);
  const [ambientVolume, setAmbientVolume] = useState(settings.ambientVolume);
  const [colorblindMode, setColorblindMode] = useState(Boolean(settings.colorblindMode));
  const [dyslexicFont, setDyslexicFont] = useState(Boolean(settings.dyslexicFont));
  const [highContrast, setHighContrast] = useState(Boolean(settings.highContrast));
  const [animationIntensity, setAnimationIntensity] = useState(settings.animationIntensity || 'balanced');
  const [instructorMode, setInstructorMode] = useState(Boolean(settings.instructorMode));
  const [literaryRegister, setLiteraryRegister] = useState(settings.literaryRegister || 'cinematografico');
  const [audioProfile, setAudioProfile] = useState(settings.audioProfile || 'full');
  const [criticalEffectsExtra, setCriticalEffectsExtra] = useState(settings.criticalEffectsExtra !== false);
  const [showCampApprovalSpoilers, setShowCampApprovalSpoilers] = useState(Boolean(settings.showCampApprovalSpoilers));
  const [showKeyGuide, setShowKeyGuide] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    if (!open) return;
    setApiKey(settings.apiKey);
    setSessionOnlyKey(settings.sessionOnlyKey);
    setProxyUrl(settings.proxyUrl);
    setModel(settings.model);
    setDmStyle(settings.dmStyle);
    setNarrativeLength(settings.narrativeLength);
    setTypewriterEnabled(settings.typewriterEnabled);
    setFastRoll(settings.fastRoll);
    setTtsAuto(settings.ttsAuto);
    setTheme(settings.theme);
    setSfxVolume(settings.sfxVolume);
    setAmbientVolume(settings.ambientVolume);
    setColorblindMode(Boolean(settings.colorblindMode));
    setDyslexicFont(Boolean(settings.dyslexicFont));
    setHighContrast(Boolean(settings.highContrast));
    setAnimationIntensity(settings.animationIntensity || 'balanced');
    setInstructorMode(Boolean(settings.instructorMode));
    setLiteraryRegister(settings.literaryRegister || 'cinematografico');
    setAudioProfile(settings.audioProfile || 'full');
    setCriticalEffectsExtra(settings.criticalEffectsExtra !== false);
    setShowCampApprovalSpoilers(Boolean(settings.showCampApprovalSpoilers));
    setTestResult(null);
  }, [open, settings]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    onSave({
      apiKey: apiKey.trim(),
      sessionOnlyKey,
      proxyUrl: proxyUrl.trim(),
      model,
      dmStyle,
      narrativeLength,
      typewriterEnabled,
      fastRoll,
      ttsAuto,
      theme,
      sfxVolume,
      ambientVolume,
      colorblindMode,
      dyslexicFont,
      highContrast,
      animationIntensity,
      instructorMode,
      literaryRegister,
      audioProfile,
      criticalEffectsExtra,
      showCampApprovalSpoilers,
    });
    onClose();
  };

  const handleTest = async () => {
    setTesting(true);
    setTestResult(null);
    const res = await testGeminiConnection(apiKey, model, proxyUrl);
    setTestResult({ ok: res.ok, text: res.statusText });
    setTesting(false);
  };

  return (
    <Modal open={open} onClose={onClose} title="Oráculo de IA & Configurações" maxWidthClass="max-w-lg">
      <form onSubmit={handleSubmit} className="flex flex-col gap-3.5 p-5 text-sm">
        <p className="text-xs text-[var(--text-sub)]">
          Opcional: conecte uma chave de IA para narrações livres mais ricas. Sem ela, o{' '}
          <strong>Mestre Local</strong> conduz toda a campanha gratuitamente e offline.
        </p>

        <label className="flex flex-col gap-1">
          <span className="font-heading text-[10.5px] font-bold tracking-wider uppercase text-[var(--text-sub)]">
            Chave de API do Google AI Studio
          </span>
          <div className="flex gap-2">
            <input
              type="password"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder="AIzaSy..."
              autoComplete="off"
              className="min-w-0 flex-1 rounded border border-[var(--border-brass)] bg-[var(--bg-inset)] px-3 py-1.5 text-sm text-[var(--text-ink)] outline-none focus:border-[var(--border-brass-bright)]"
            />
            <button
              type="button"
              onClick={handleTest}
              disabled={testing}
              className="font-heading shrink-0 cursor-pointer rounded border border-[var(--border-brass)] bg-[var(--bg-inset)] px-3 py-1.5 text-[10px] font-bold uppercase text-[var(--border-brass-bright)] hover:border-[var(--border-brass-bright)] disabled:opacity-50"
            >
              {testing ? 'Testando...' : 'Testar Conexão'}
            </button>
          </div>
        </label>

        {testResult && (
          <div
            className={`rounded border px-3 py-1.5 text-xs ${
              testResult.ok
                ? 'border-emerald-500/70 bg-emerald-950/50 text-emerald-200'
                : 'border-rose-500/70 bg-rose-950/50 text-rose-200'
            }`}
          >
            {testResult.ok ? '✓ ' : '✖ '}
            {testResult.text}
          </div>
        )}

        <details className="rounded border border-[var(--border-faint)] bg-[var(--bg-inset)] p-2.5 text-xs">
          <summary className="font-heading cursor-pointer text-[10px] font-bold uppercase text-[var(--text-sub)]">
            Opções Avançadas (Privacidade &amp; Desenvolvedores)
          </summary>
          <div className="mt-2.5 flex flex-col gap-2.5">
            <label className="flex cursor-pointer items-center gap-2 text-xs text-[var(--text-sub)]">
              <input
                type="checkbox"
                checked={sessionOnlyKey}
                onChange={(e) => setSessionOnlyKey(e.target.checked)}
                className="accent-[var(--gold-primary)]"
              />
              Manter chave apenas nesta sessão do navegador
            </label>
            <p className="text-[10px] text-[var(--text-faint)]">
              Segurança: a credencial é enviada exclusivamente no cabeçalho HTTP <code>x-goog-api-key</code> (nunca na URL).
            </p>
            <label className="flex flex-col gap-1">
              <span className="font-heading text-[10px] font-bold tracking-wider uppercase text-[var(--text-sub)]">
                URL do Proxy Backend (Opcional)
              </span>
              <input
                type="url"
                value={proxyUrl}
                onChange={(e) => setProxyUrl(e.target.value)}
                placeholder="https://meu-proxy.example.com/api/dm"
                className="rounded border border-[var(--border-brass)] bg-[var(--bg-scroll)] px-3 py-1.5 text-xs text-[var(--text-ink)] outline-none focus:border-[var(--border-brass-bright)]"
              />
            </label>
          </div>
        </details>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <label className="flex flex-col gap-1">
            <span className="font-heading text-[10.5px] font-bold tracking-wider uppercase text-[var(--text-sub)]">
              Modelo Narrativo
            </span>
            <select
              value={model}
              onChange={(e) => setModel(e.target.value)}
              className="rounded border border-[var(--border-brass)] bg-[var(--bg-inset)] px-2.5 py-1.5 text-xs text-[var(--text-ink)]"
            >
              <option value="gemini-2.5-flash">Gemini 2.5 Flash (Ágil)</option>
              <option value="gemini-2.5-pro">Gemini 2.5 Pro (Prosa Épica)</option>
            </select>
          </label>

          <label className="flex flex-col gap-1">
            <span className="font-heading text-[10.5px] font-bold tracking-wider uppercase text-[var(--text-sub)]">
              Estilo do Mestre IA
            </span>
            <select
              value={dmStyle}
              onChange={(e) => setDmStyle(e.target.value as DMStyle)}
              className="rounded border border-[var(--border-brass)] bg-[var(--bg-inset)] px-2.5 py-1.5 text-xs text-[var(--text-ink)]"
            >
              <option value="sombrio">Sombrio / Dark Fantasy</option>
              <option value="epico">Épico / Heróico</option>
              <option value="comico">Cômico / Taverna</option>
              <option value="brutal">Brutal / Hardcore</option>
            </select>
          </label>

          <label className="flex flex-col gap-1">
            <span className="font-heading text-[10.5px] font-bold tracking-wider uppercase text-[var(--text-sub)]">
              Tamanho da Narração
            </span>
            <select
              value={narrativeLength}
              onChange={(e) => setNarrativeLength(e.target.value as NarrativeLength)}
              className="rounded border border-[var(--border-brass)] bg-[var(--bg-inset)] px-2.5 py-1.5 text-xs text-[var(--text-ink)]"
            >
              <option value="curta">Curta / Ágil</option>
              <option value="media">Média / Padrão</option>
              <option value="longa">Longa / Literária</option>
            </select>
          </label>

          <label className="flex flex-col gap-1">
            <span className="font-heading text-[10.5px] font-bold tracking-wider uppercase text-[var(--text-sub)]">
              Tema Visual
            </span>
            <select
              value={theme}
              onChange={(e) => setTheme(e.target.value as ThemeKey)}
              className="rounded border border-[var(--border-brass)] bg-[var(--bg-inset)] px-2.5 py-1.5 text-xs text-[var(--text-ink)]"
            >
              <option value="grimoire">Grimório (Escuro Clássico)</option>
              <option value="parchment">Pergaminho (Claro)</option>
              <option value="elven">Floresta Élfica</option>
              <option value="obsidian">Noite de Obsidiana (Alto Contraste)</option>
            </select>
          </label>
        </div>

        <div className="grid grid-cols-1 gap-2 rounded border border-[var(--border-faint)] bg-[var(--bg-inset)] p-3 sm:grid-cols-2">
          <label className="flex flex-col gap-1 text-xs">
            <span className="font-heading text-[10px] uppercase text-[var(--text-sub)]">
              Volume Efeitos (SFX): {Math.round(sfxVolume * 100)}%
            </span>
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={sfxVolume}
              onChange={(e) => setSfxVolume(Number(e.target.value))}
              className="accent-[var(--gold-primary)]"
            />
          </label>
          <label className="flex flex-col gap-1 text-xs">
            <span className="font-heading text-[10px] uppercase text-[var(--text-sub)]">
              Volume Ambiente: {Math.round(ambientVolume * 100)}%
            </span>
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={ambientVolume}
              onChange={(e) => setAmbientVolume(Number(e.target.value))}
              className="accent-[var(--gold-primary)]"
            />
          </label>
        </div>

        <div className="grid grid-cols-1 gap-2 text-xs text-[var(--text-sub)] sm:grid-cols-3">
          <label className="flex cursor-pointer items-center gap-1.5">
            <input
              type="checkbox"
              checked={typewriterEnabled}
              onChange={(e) => setTypewriterEnabled(e.target.checked)}
              className="accent-[var(--gold-primary)]"
            />
            Máquina de escrever
          </label>
          <label className="flex cursor-pointer items-center gap-1.5">
            <input
              type="checkbox"
              checked={fastRoll}
              onChange={(e) => setFastRoll(e.target.checked)}
              className="accent-[var(--gold-primary)]"
            />
            Dado Rápido (2x)
          </label>
          <label className="flex cursor-pointer items-center gap-1.5">
            <input
              type="checkbox"
              checked={ttsAuto}
              onChange={(e) => setTtsAuto(e.target.checked)}
              className="accent-[var(--gold-primary)]"
            />
            Narração Voz Auto
          </label>
        </div>

        {/* Guia Visual da Chave Gemini */}
        <div className="rounded border border-[var(--border-faint)] bg-[var(--bg-inset)] p-2.5 text-xs">
          <button
            type="button"
            onClick={() => setShowKeyGuide((g) => !g)}
            className="font-heading cursor-pointer text-[10.5px] font-bold uppercase text-[var(--border-brass-bright)]"
          >
            {showKeyGuide ? '▼ ' : '▶ '}Como obter chave gratuita do Gemini (Passo a Passo)
          </button>
          {showKeyGuide && (
            <ol className="mt-2 list-inside list-decimal space-y-1 text-[11px] text-[var(--text-sub)]">
              <li>Acesse <strong>aistudio.google.com</strong> e faça login com sua conta Google.</li>
              <li>Clique em <strong>Get API key → Create API key</strong>.</li>
              <li>Copie a chave iniciada em <code>AIza...</code> e cole no campo acima.</li>
              <li>Ative &ldquo;apenas nesta sessão&rdquo; se estiver em computador compartilhado.</li>
            </ol>
          )}
        </div>

        {/* Estilo Narrativo, Áudio & Críticos Extras */}
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3 text-xs">
          <label className="flex flex-col gap-1">
            <span className="font-heading text-[10px] uppercase text-[var(--text-sub)]">
              Registro Literário
            </span>
            <select
              value={literaryRegister}
              onChange={(e) => setLiteraryRegister(e.target.value as NonNullable<Settings['literaryRegister']>)}
              className="rounded border border-[var(--border-brass)] bg-[var(--bg-inset)] px-2 py-1 text-xs text-[var(--text-ink)]"
            >
              <option value="classico">Clássico</option>
              <option value="cinematografico">Cinematográfico</option>
              <option value="poetico">Poético</option>
            </select>
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-heading text-[10px] uppercase text-[var(--text-sub)]">
              Perfil de Áudio
            </span>
            <select
              value={audioProfile}
              onChange={(e) => setAudioProfile(e.target.value as NonNullable<Settings['audioProfile']>)}
              className="rounded border border-[var(--border-brass)] bg-[var(--bg-inset)] px-2 py-1 text-xs text-[var(--text-ink)]"
            >
              <option value="full">Completo</option>
              <option value="sfx_only">Apenas SFX</option>
              <option value="quiet">Silencioso</option>
            </select>
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-heading text-[10px] uppercase text-[var(--text-sub)]">
              Animações
            </span>
            <select
              value={animationIntensity}
              onChange={(e) => setAnimationIntensity(e.target.value as NonNullable<Settings['animationIntensity']>)}
              className="rounded border border-[var(--border-brass)] bg-[var(--bg-inset)] px-2 py-1 text-xs text-[var(--text-ink)]"
            >
              <option value="full">Completo</option>
              <option value="balanced">Equilibrado</option>
              <option value="reduced">Reduzido</option>
            </select>
          </label>
        </div>

        {/* Acessibilidade & Regras Extras */}
        <div className="grid grid-cols-2 gap-2 rounded border border-[var(--border-faint)] bg-[var(--bg-inset)] p-2.5 text-[11px] text-[var(--text-sub)] sm:grid-cols-3">
          <label className="flex cursor-pointer items-center gap-1.5">
            <input type="checkbox" checked={colorblindMode} onChange={(e) => setColorblindMode(e.target.checked)} className="accent-[var(--gold-primary)]" />
            Daltonismo
          </label>
          <label className="flex cursor-pointer items-center gap-1.5">
            <input type="checkbox" checked={dyslexicFont} onChange={(e) => setDyslexicFont(e.target.checked)} className="accent-[var(--gold-primary)]" />
            Fonte Dislexia
          </label>
          <label className="flex cursor-pointer items-center gap-1.5">
            <input type="checkbox" checked={highContrast} onChange={(e) => setHighContrast(e.target.checked)} className="accent-[var(--gold-primary)]" />
            Alto Contraste
          </label>
          <label className="flex cursor-pointer items-center gap-1.5">
            <input type="checkbox" checked={instructorMode} onChange={(e) => setInstructorMode(e.target.checked)} className="accent-[var(--gold-primary)]" />
            Mestre Instrutor
          </label>
          <label className="flex cursor-pointer items-center gap-1.5 sm:col-span-2">
            <input type="checkbox" checked={criticalEffectsExtra} onChange={(e) => setCriticalEffectsExtra(e.target.checked)} className="accent-[var(--gold-primary)]" />
            Críticos Extras (Sangramento / Exposto)
          </label>
          <label className="flex cursor-pointer items-center gap-1.5 sm:col-span-3">
            <input type="checkbox" checked={showCampApprovalSpoilers} onChange={(e) => setShowCampApprovalSpoilers(e.target.checked)} className="accent-[var(--gold-primary)]" />
            Mostrar spoilers de afinidade (+5/-5) nos diálogos do Acampamento
          </label>
        </div>

        <div className="flex justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={() => {
              onClearApiKey();
              onClose();
            }}
            className="font-heading min-h-[44px] cursor-pointer rounded px-3 py-2 text-xs font-bold uppercase text-[var(--text-sub)] hover:text-[var(--text-ink)] md:min-h-0"
          >
            Usar Mestre Local
          </button>
          <button
            type="submit"
            className="font-heading min-h-[44px] cursor-pointer rounded border border-[var(--border-brass-bright)] bg-[var(--gold-primary)] px-4 py-2 text-xs font-bold uppercase text-[var(--gold-ink)] hover:bg-[var(--gold-hover)] md:min-h-0"
          >
            Selar Configuração
          </button>
        </div>
      </form>
    </Modal>
  );
}
