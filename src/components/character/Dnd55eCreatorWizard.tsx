import { useEffect, useMemo, useRef, useState } from 'react';
import { z } from 'zod';
import {
  BACKGROUNDS_55E,
  CLASSES_55E,
  SPECIES_55E,
  applyBackgroundBonuses,
  computeStartingAc55e,
  computeStartingHp55e,
} from '../../data/dnd55e';
import { fmtMod, statMod } from '../../data/items';
import { HERO_PRESETS } from '../../data/presets';
import {
  POINT_BUY_BUDGET,
  POINT_BUY_MIN,
  STAT_KEYS,
  calculatePointBuyRemaining,
  calculatePointBuySpent,
  canIncrementPointBuy,
  clampPointBuyScore,
  fitPointBuyStats,
  normalizePointBuyStats,
  pointBuyNextStepCost,
  resetPointBuyStats,
  roll4d6DropLowest,
} from '../../data/rules';
import { resolveHeroPortraitUrl } from '../../utils/assets';
import type {
  AvatarBeardStyle,
  AvatarExpression,
  AvatarFacialDetail,
  CharacterAppearance,
  PortraitFrameKey,
} from '../../types/expansion';
import type { HeroPreset, PortraitId, SkillName, SlotKey, StatKey } from '../../types/rpg';
import {
  CharacterAvatarRenderer,
  DEFAULT_APPEARANCE,
  HAIR_COLORS,
  HAIR_STYLE_NAMES,
  SKIN_TONES,
} from './CharacterAvatarRenderer';
import { SparkleEmblem, SwordsEmblem } from '../icons/UiEmblems';

type WizardStep = 1 | 2 | 3 | 4;
type StudioTab = 'rosto' | 'cabelo' | 'vestimenta' | 'antecedente';
type StatMethod = 'pointbuy' | 'standard' | 'roll4d6';

export interface Dnd55eStartPayload {
  preset: HeroPreset;
  name: string;
  title?: string;
  race: string;
  archetype: string;
  background: string;
  alignment: string;
  backstory: string;
  appearance: CharacterAppearance;
  stats: Record<StatKey, number>;
  portraitId: PortraitId;
  proficiencies: SkillName[];
  expertises?: SkillName[];
  equipped: Record<SlotKey, string>;
  startingGold: number;
  maxHp?: number;
  originFeat: string;
  cantrips: string[];
  level1Spells: string[];
}

interface Dnd55eCreatorWizardProps {
  unlockedFrames?: PortraitFrameKey[];
  scenarioLabel?: string;
  difficultyLabel?: string;
  targetSlot?: number;
  onStartWithHero: (payload: Dnd55eStartPayload) => void;
  onCancelToHall?: () => void;
}

const STEP_LABELS: Array<{ step: WizardStep; label: string }> = [
  { step: 1, label: '1. Aparência' },
  { step: 2, label: '2. Espécie, Classe & Atributos' },
  { step: 3, label: '3. Origem & Perícias' },
  { step: 4, label: '4. Resumo' },
];

const WIZARD_DRAFT_KEY = 'cronicas_d20_wizard_draft_v1';
const RANDOM_NAMES = ['Aelar Valenor', 'Kaelen Thorne', 'Lyra Silvaverde', 'Torvin Ferropé', 'Elyndra Alvorada', 'Veyra Sombria', 'Aldric Solis', 'Brunna Pedrafria'];

function readWizardDraft(): Partial<{
  step: WizardStep;
  portraitMode: 'painted' | 'paperdoll';
  name: string;
  heroTitle: string;
  speciesKey: string;
  classKey: string;
  bgKey: string;
  bgMode: '2_1' | '1_1_1';
  bgPrimary: StatKey;
  bgSecondary: StatKey;
  statMethod: StatMethod;
  backstory: string;
  baseStats: Record<StatKey, number>;
  selectedSkills: SkillName[];
  expertises: SkillName[];
  pkgIdx: number;
  cantrips: string[];
  spells: string[];
  sageCantrips: string[];
  sageSpell: string;
  appearance: CharacterAppearance;
}> {
  try {
    const raw = sessionStorage.getItem(WIZARD_DRAFT_KEY);
    if (!raw) return {};
    return JSON.parse(raw);
  } catch {
    return {};
  }
}

const STANDARD_ARRAY_55E = [15, 14, 13, 12, 10, 8];

const pointBuyScoreSchema = z.number().int().min(8).max(15);
const step1Schema = z.object({
  name: z.string().trim().min(2, 'Informe um nome válido para o herói (mínimo 2 letras).'),
});
const step2PointBuySchema = z
  .object({
    FOR: pointBuyScoreSchema,
    DES: pointBuyScoreSchema,
    CON: pointBuyScoreSchema,
    INT: pointBuyScoreSchema,
    SAB: pointBuyScoreSchema,
    CAR: pointBuyScoreSchema,
  })
  .refine((stats) => calculatePointBuySpent(stats) <= POINT_BUY_BUDGET, {
    message: 'Orçamento excedido (máx. 27 pontos). Use "Auto-ajustar para 27/27" ou reduza atributos.',
  });
const step3Schema = z.object({
  skillsCount: z.number().int().min(1, 'Escolha pelo menos 1 perícia de classe.'),
});

export function Dnd55eCreatorWizard({
  unlockedFrames = ['bronze'],
  scenarioLabel = 'Estrada Real de Valedor',
  difficultyLabel = 'Padrão',
  targetSlot = 0,
  onStartWithHero,
  onCancelToHall,
}: Dnd55eCreatorWizardProps) {
  const draft = useMemo(() => readWizardDraft(), []);
  const initialClass = CLASSES_55E.find((c) => c.key === draft.classKey) || CLASSES_55E[1];
  const wizardRootRef = useRef<HTMLDivElement | null>(null);
  const [step, setStep] = useState<WizardStep>(draft.step ?? 1);
  const [visitedSteps, setVisitedSteps] = useState<number[]>(() =>
    draft.step ? [1, 2, 3, 4].filter((n) => n <= (draft.step ?? 1)) : [1],
  );
  const [studioTab, setStudioTab] = useState<StudioTab>('rosto');
  const [portraitMode, setPortraitMode] = useState<'painted' | 'paperdoll'>(
    draft.portraitMode ?? 'painted',
  );
  const [showPresetsDrawer, setShowPresetsDrawer] = useState(false);

  const [name, setName] = useState(draft.name ?? 'Aelar Valenor');
  const [heroTitle, setHeroTitle] = useState(draft.heroTitle ?? '');
  const [speciesKey, setSpeciesKey] = useState(draft.speciesKey ?? SPECIES_55E[1].key);
  const [classKey, setClassKey] = useState(initialClass.key);
  const [bgKey, setBgKey] = useState(draft.bgKey ?? BACKGROUNDS_55E[5].key);
  const [bgMode, setBgMode] = useState<'2_1' | '1_1_1'>(draft.bgMode ?? '2_1');
  const [bgPrimary, setBgPrimary] = useState<StatKey>(draft.bgPrimary ?? 'SAB');
  const [bgSecondary, setBgSecondary] = useState<StatKey>(draft.bgSecondary ?? 'CON');
  const [statMethod, setStatMethod] = useState<StatMethod>(draft.statMethod ?? 'pointbuy');
  const [baseStats, setBaseStats] = useState<Record<StatKey, number>>(() =>
    fitPointBuyStats({ ...(draft.baseStats ?? initialClass.recommendedPointBuy) }),
  );
  const [selectedSkills, setSelectedSkills] = useState<SkillName[]>(() => {
    const raw = Array.isArray(draft.selectedSkills) ? draft.selectedSkills : [];
    const valid = Array.from(new Set(raw.filter((s) => initialClass.skillChoices.includes(s)))).slice(
      0,
      initialClass.skillLimit,
    );
    return valid.length > 0 ? valid : initialClass.skillChoices.slice(0, initialClass.skillLimit);
  });
  const [expertises, setExpertises] = useState<SkillName[]>(() =>
    Array.isArray(draft.expertises) ? draft.expertises.slice(0, 2) : [],
  );
  const [sageCantrips, setSageCantrips] = useState<string[]>(() =>
    Array.isArray(draft.sageCantrips) && draft.sageCantrips.length > 0
      ? draft.sageCantrips.slice(0, 2)
      : ['Raio de Fogo', 'Mãos Mágicas'],
  );
  const [sageSpell, setSageSpell] = useState<string>(draft.sageSpell ?? 'Escudo Arcano');
  const [pkgIdx, setPkgIdx] = useState(() => {
    const idx = typeof draft.pkgIdx === 'number' ? draft.pkgIdx : 0;
    return Math.max(0, Math.min(initialClass.equipmentPackages.length - 1, idx));
  });
  const [cantrips, setCantrips] = useState<string[]>(() =>
    Array.isArray(draft.cantrips) && draft.cantrips.length > 0
      ? draft.cantrips.filter((c) => initialClass.cantrips.includes(c))
      : initialClass.cantrips.slice(0, 2),
  );
  const [spells, setSpells] = useState<string[]>(() =>
    Array.isArray(draft.spells) && draft.spells.length > 0
      ? draft.spells.filter((s) => initialClass.level1Spells.includes(s))
      : initialClass.level1Spells.slice(0, 2),
  );
  const [appearance, setAppearance] = useState<CharacterAppearance>(
    draft.appearance ?? {
      ...DEFAULT_APPEARANCE,
      raceVisual: 'elfo',
      cloakColor: '#1f4d36',
      hairColor: '#e5d4a8',
      hairStyle: 2,
      backdrop: 'bosque',
    },
  );
  const [backstory, setBackstory] = useState(draft.backstory ?? '');
  const [validationError, setValidationError] = useState<string | null>(null);

  // CLARA-09: smooth scroll to top of wizard on every step transition (guarded for jsdom)
  useEffect(() => {
    if (typeof wizardRootRef.current?.scrollIntoView === 'function') {
      wizardRootRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    setVisitedSteps((prev) => (prev.includes(step) ? prev : [...prev, step]));
  }, [step]);

  // Persiste rascunho completo no sessionStorage para sobreviver a F5 sem corromper perícias/pacotes/portraitMode
  useEffect(() => {
    try {
      sessionStorage.setItem(
        WIZARD_DRAFT_KEY,
        JSON.stringify({
          step,
          portraitMode,
          name,
          heroTitle,
          speciesKey,
          classKey,
          bgKey,
          bgMode,
          bgPrimary,
          bgSecondary,
          statMethod,
          backstory,
          baseStats,
          selectedSkills,
          expertises,
          pkgIdx,
          cantrips,
          spells,
          sageCantrips,
          sageSpell,
          appearance,
        }),
      );
    } catch {
      // ignore
    }
  }, [
    step,
    portraitMode,
    name,
    heroTitle,
    speciesKey,
    classKey,
    bgKey,
    bgMode,
    bgPrimary,
    bgSecondary,
    statMethod,
    backstory,
    baseStats,
    selectedSkills,
    expertises,
    pkgIdx,
    cantrips,
    spells,
    sageCantrips,
    sageSpell,
    appearance,
  ]);

  const species = SPECIES_55E.find((s) => s.key === speciesKey) || SPECIES_55E[0];
  const cls = CLASSES_55E.find((c) => c.key === classKey) || CLASSES_55E[0];
  const bg = BACKGROUNDS_55E.find((b) => b.key === bgKey) || BACKGROUNDS_55E[0];
  const eqPkg = cls.equipmentPackages[pkgIdx] || cls.equipmentPackages[0];

  const bgApplied = step >= 3 || visitedSteps.includes(3);
  const effectiveBg = useMemo(
    () => (bgApplied ? bg : { ...bg, hpBonusFlat: 0 }),
    [bg, bgApplied],
  );
  const totalStats = useMemo(
    () =>
      bgApplied
        ? applyBackgroundBonuses(baseStats, bg, bgMode, bgPrimary, bgSecondary)
        : { ...baseStats },
    [baseStats, bg, bgApplied, bgMode, bgPrimary, bgSecondary],
  );
  const spent = calculatePointBuySpent(baseStats);
  const remaining = calculatePointBuyRemaining(baseStats);
  const hasShield = Boolean(eqPkg.equipped.offhand && /escudo/i.test(eqPkg.equipped.offhand));
  const startHp = computeStartingHp55e(cls, species, effectiveBg, totalStats);
  const startAc = computeStartingAc55e(cls, totalStats, hasShield);

  const paintedPortrait = resolveHeroPortraitUrl({
    raceVisual: species.visualRace,
    archetype: cls.name,
    portraitId: cls.portraitId,
  });

  const handlePickSpecies = (key: string) => {
    setSpeciesKey(key);
    const sp = SPECIES_55E.find((s) => s.key === key);
    if (sp) {
      setAppearance((a) => ({
        ...a,
        raceVisual: sp.visualRace,
        beardStyle: sp.key === 'anao' ? 'trancada' : a.beardStyle,
        skinTone: sp.key === 'orc' ? '#7c9473' : sp.key === 'tiefling' ? '#8c3c3c' : a.skinTone,
      }));
    }
  };

  const handlePickClass = (key: string) => {
    setClassKey(key);
    const nextCls = CLASSES_55E.find((c) => c.key === key) || CLASSES_55E[0];
    setPkgIdx(0);
    setSelectedSkills(nextCls.skillChoices.slice(0, nextCls.skillLimit));
    setCantrips(nextCls.cantrips.slice(0, 2));
    setSpells(nextCls.level1Spells.slice(0, 2));
    if (statMethod === 'pointbuy') {
      setBaseStats(normalizePointBuyStats({ ...nextCls.recommendedPointBuy }));
    }
  };

  const handleStatStep = (stat: StatKey, delta: number) => {
    setValidationError(null);
    if (statMethod !== 'pointbuy') {
      const next = Math.max(3, Math.min(18, baseStats[stat] + delta));
      setBaseStats({ ...baseStats, [stat]: next });
      return;
    }
    if (delta > 0) {
      if (!canIncrementPointBuy(baseStats, stat)) return;
      setBaseStats({ ...baseStats, [stat]: clampPointBuyScore(baseStats[stat] + 1) });
    } else {
      if (baseStats[stat] <= POINT_BUY_MIN) return;
      setBaseStats({ ...baseStats, [stat]: clampPointBuyScore(baseStats[stat] - 1) });
    }
  };

  const handleApplyRecommended = () => {
    setStatMethod('pointbuy');
    setBaseStats(normalizePointBuyStats({ ...cls.recommendedPointBuy }));
    setValidationError(null);
  };

  const handleResetStats = () => {
    setStatMethod('pointbuy');
    setBaseStats(resetPointBuyStats());
    setValidationError(null);
  };

  const handleApplyStandard = () => {
    setStatMethod('standard');
    const ordered: StatKey[] = [
      ...cls.primaryStats,
      ...STAT_KEYS.filter((k) => !cls.primaryStats.includes(k)),
    ];
    const next = { ...baseStats };
    ordered.forEach((k, idx) => {
      next[k] = STANDARD_ARRAY_55E[idx];
    });
    setBaseStats(next);
  };

  const handleRoll4d6 = () => {
    setStatMethod('roll4d6');
    setBaseStats({
      FOR: roll4d6DropLowest(),
      DES: roll4d6DropLowest(),
      CON: roll4d6DropLowest(),
      INT: roll4d6DropLowest(),
      SAB: roll4d6DropLowest(),
      CAR: roll4d6DropLowest(),
    });
  };

  const toggleSkill = (skill: SkillName) => {
    if (selectedSkills.includes(skill)) {
      setSelectedSkills(selectedSkills.filter((s) => s !== skill));
      return;
    }
    if (selectedSkills.length >= cls.skillLimit) {
      setValidationError(`Esta classe permite até ${cls.skillLimit} perícias.`);
      return;
    }
    setValidationError(null);
    setSelectedSkills([...selectedSkills, skill]);
  };

  const loadOptionalPreset = (preset: HeroPreset) => {
    setName(preset.name);
    setStatMethod('pointbuy');
    const clampedBase = STAT_KEYS.reduce(
      (acc, k) => {
        acc[k] = clampPointBuyScore(preset.stats[k] ?? 10);
        return acc;
      },
      {} as Record<StatKey, number>,
    );
    const matchedCls = CLASSES_55E.find((c) => c.treePresetId === preset.id) || CLASSES_55E[0];
    setBaseStats(fitPointBuyStats(clampedBase));
    setClassKey(matchedCls.key);
    setSelectedSkills(
      preset.proficiencies
        .filter((sk) => matchedCls.skillChoices.includes(sk))
        .slice(0, matchedCls.skillLimit),
    );
    setValidationError(null);
    setShowPresetsDrawer(false);
  };

  const handleAutoFitPointBuy = () => {
    setStatMethod('pointbuy');
    setBaseStats((prev) => fitPointBuyStats({ ...prev }));
    setValidationError(null);
  };

  const handleAdvance = () => {
    const s1 = step1Schema.safeParse({ name });
    if (!s1.success) {
      setValidationError(s1.error.issues[0]?.message || 'Nome inválido.');
      setStep(1);
      return;
    }
    if (step === 2 && statMethod === 'pointbuy') {
      const s2 = step2PointBuySchema.safeParse(baseStats);
      if (!s2.success) {
        setValidationError(s2.error.issues[0]?.message || 'Atributos inválidos.');
        return;
      }
    }
    if (step === 3) {
      const s3 = step3Schema.safeParse({ skillsCount: selectedSkills.length });
      if (!s3.success) {
        setValidationError(s3.error.issues[0]?.message || 'Escolha pelo menos 1 perícia.');
        return;
      }
    }
    setValidationError(null);
    if (step < 4) setStep((s) => (s + 1) as WizardStep);
    else handleLaunch();
  };

  const resolvePresetForClass = (treePresetId: string, classKeyValue: string): HeroPreset => {
    const alias: Record<string, string> = {
      paladin: 'aldric',
      barbarian: 'brunna',
      feiticeiro: 'elyndra',
      bruxo: 'elyndra',
      druida: 'miriam',
      monge: 'veyra',
    };
    const targetId = alias[treePresetId] || alias[classKeyValue] || treePresetId;
    return HERO_PRESETS.find((p) => p.id === targetId) || HERO_PRESETS[0];
  };

  const handleLaunch = () => {
    if (name.trim().length < 2) {
      setValidationError('Informe um nome válido para o herói (mínimo 2 letras).');
      setStep(1);
      return;
    }
    try {
      sessionStorage.removeItem(WIZARD_DRAFT_KEY);
    } catch {
      // ignore
    }
    const preset = resolvePresetForClass(cls.treePresetId, cls.key);
    const fullEquipped: Record<SlotKey, string> = {
      head: '',
      armor: '',
      melee: '',
      ranged: '',
      offhand: '',
      hands: '',
      boots: '',
      relic: '',
      ...(eqPkg.equipped as Partial<Record<SlotKey, string>>),
    };
    const allProfs = Array.from(new Set<SkillName>([...selectedSkills, ...bg.skills]));
    const finalCantrips = Array.from(
      new Set([...cantrips, ...(bg.key === 'sabio' ? sageCantrips : [])]),
    );
    const finalSpells = Array.from(
      new Set([...spells, ...(bg.key === 'sabio' && sageSpell ? [sageSpell] : [])]),
    );
    onStartWithHero({
      preset,
      name: name.trim(),
      title: heroTitle.trim(),
      race: species.name,
      archetype: cls.name,
      background: bg.name,
      alignment: 'Neutro e Bom',
      backstory:
        backstory.trim() ||
        `${species.name} ${cls.name} de origem ${bg.name} (${bg.originFeat}).`,
      appearance,
      stats: totalStats,
      portraitId: cls.portraitId,
      proficiencies: allProfs,
      expertises: cls.key === 'ladino' ? expertises.slice(0, 2) : undefined,
      equipped: fullEquipped,
      startingGold: bg.key === 'nobre' ? 40 : 25,
      maxHp: startHp,
      originFeat: bg.originFeat,
      cantrips: finalCantrips,
      level1Spells: finalSpells,
    });
  };

  return (
    <div
      ref={wizardRootRef}
      className="surface-leather ornate-frame flex flex-col overflow-hidden rounded-lg text-[#f3e6ca]"
    >
      {/* Cabeçalho em Faixa de Couro & Stepper 4 Etapas (Ref: ref-02-folio-criacao-dnd55e) */}
      <header className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-[#a98137] bg-gradient-to-r from-[#1d120a] via-[#342214] to-[#1d120a] px-4 py-3 shadow-md">
        <div>
          <h2 className="font-display text-lg tracking-wide text-[#f2c96b]">
            CRÔNICAS D20 — CRIAÇÃO DE PERSONAGEM
          </h2>
          <span className="font-heading block text-[9.5px] tracking-[0.2em] uppercase text-[#d8c196]">
            Fólio Oficial • Edição D&amp;D 5.5e
          </span>
        </div>

        <nav aria-label="Etapas da criação" className="flex flex-wrap items-center gap-1.5">
          {STEP_LABELS.map((s) => {
            const unlocked = s.step <= Math.max(...visitedSteps) + 1;
            return (
              <button
                key={s.step}
                type="button"
                disabled={!unlocked && s.step > step}
                onClick={() => {
                  if (s.step > 1 && name.trim().length < 2) {
                    setValidationError('Informe um nome válido para o herói (mínimo 2 letras).');
                    setStep(1);
                    return;
                  }
                  if (s.step > 2 && !visitedSteps.includes(2)) {
                    setValidationError('Revise Espécie, Classe e Atributos (Passo 2) antes de avançar.');
                    setStep(2);
                    return;
                  }
                  if (s.step > 2 && statMethod === 'pointbuy' && spent > POINT_BUY_BUDGET) {
                    setValidationError('Gasto acima de 27 pontos. Reduza um atributo ou clique em Resetar.');
                    setStep(2);
                    return;
                  }
                  if (s.step > 3 && !visitedSteps.includes(3)) {
                    setValidationError('Revise Origem, Perícias e Equipamento (Passo 3) antes do Resumo.');
                    setStep(3);
                    return;
                  }
                  if (s.step > 3 && selectedSkills.length === 0) {
                    setValidationError('Escolha pelo menos 1 perícia de classe.');
                    setStep(3);
                    return;
                  }
                  setValidationError(null);
                  setStep(s.step);
                }}
                className={`font-heading min-h-[44px] cursor-pointer rounded-sm border px-3 py-1.5 text-[10.5px] font-bold transition disabled:cursor-not-allowed disabled:opacity-45 md:min-h-0 ${
                  step === s.step
                    ? 'btn-brass'
                    : step > s.step
                      ? 'border-[#5e9e6f] bg-[#183823] text-[#e6f7ea]'
                      : 'border-[#6d5029] bg-[#150d08]/85 text-[#cbb48c] hover:border-[#cfa246]'
                }`}
              >
                {step > s.step ? '✓ ' : ''}
                {s.label}
              </button>
            );
          })}
        </nav>

        <button
          type="button"
          onClick={() => setShowPresetsDrawer((v) => !v)}
          className="font-heading cursor-pointer rounded border border-[#b68d3f]/75 bg-[#140d08] px-3 py-1 text-[10px] font-bold uppercase text-[#f2c96b] hover:border-[#f2c96b]"
        >
          Herói Pronto (Opcional)
        </button>
      </header>

      {showPresetsDrawer && (
        <div className="flex flex-wrap items-center gap-2 border-b border-[#8b6830]/50 bg-[#140c07]/95 px-4 py-2.5">
          <span className="font-heading text-[10px] uppercase text-[#cbb48c]">Arquétipos:</span>
          {HERO_PRESETS.slice(0, 4).map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => loadOptionalPreset(p)}
              className="font-heading cursor-pointer rounded border border-[#9d7734]/75 bg-[#2a1c11] px-3 py-1 text-[10.5px] text-[#f3e6ca] hover:border-[#f2c96b]"
            >
              {p.name} • {p.archetype}
            </button>
          ))}
        </div>
      )}

      {/* Miolo: Fólio Aberto em Pergaminho sobre Mesa de Couro */}
      <div className="p-3 sm:p-5">
        <div className="surface-parchment relative grid grid-cols-1 gap-5 rounded-md border-[3px] border-[#6f4f22] p-4 shadow-[0_18px_40px_rgba(0,0,0,0.75)] lg:grid-cols-[minmax(0,1.28fr)_340px] lg:gap-7 lg:p-6">
          {/* Sombra central da dobra do livro (posicionada no vão entre as páginas) */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-3 right-[374px] bottom-3 hidden w-6 bg-gradient-to-r from-transparent via-[#5e3c16]/24 to-transparent lg:block"
          />

          {/* Página Esquerda: Regras D&D 5.5e */}
          <div className="flex flex-col gap-4 text-[#26170b]">
            {step === 1 && (
              <div className="flex flex-col gap-3 rounded border border-[#b08e52] bg-[#f7ecd2]/80 p-4 shadow-inner">
                <label className="flex flex-col gap-1">
                  <span className="font-heading text-[11px] font-bold tracking-wider uppercase text-[#4d3318]">
                    Nome do Aventureiro
                  </span>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => {
                        setName(e.target.value);
                        if (validationError) setValidationError(null);
                      }}
                      placeholder="Ex.: Aelar Valenor"
                      className="flex-1 rounded border border-[#8e6d36] bg-[#fdf7e6] px-3 py-2 text-sm font-bold text-[#22140a] shadow-inner focus:border-[#b88628] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const pick = RANDOM_NAMES[Math.floor(Math.random() * RANDOM_NAMES.length)];
                        setName(pick);
                        setValidationError(null);
                      }}
                      className="font-heading cursor-pointer rounded border border-[#8e6d36] bg-[#e9d9b4] px-3 py-1.5 text-[10px] font-bold uppercase text-[#3b2510] hover:bg-[#f6ebd0]"
                    >
                      Sortear
                    </button>
                  </div>
                </label>
                <label className="flex flex-col gap-1">
                  <span className="font-heading text-[11px] font-bold tracking-wider uppercase text-[#4d3318]">
                    Título / Epíteto (Opcional)
                  </span>
                  <input
                    type="text"
                    value={heroTitle}
                    onChange={(e) => setHeroTitle(e.target.value)}
                    placeholder="Ex.: o Errante, a Sombra (deixe em branco para nenhum)"
                    className="rounded border border-[#8e6d36] bg-[#fdf7e6] px-3 py-2 text-sm text-[#22140a] shadow-inner focus:border-[#b88628] focus:outline-none"
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="font-heading text-[11px] font-bold tracking-wider uppercase text-[#4d3318]">
                    História &amp; Juramento (Opcional)
                  </span>
                  <textarea
                    rows={4}
                    value={backstory}
                    onChange={(e) => setBackstory(e.target.value)}
                    placeholder="De onde você veio e o que busca nas terras de Valedor..."
                    className="rounded border border-[#8e6d36] bg-[#fdf7e6] px-3 py-2 text-sm text-[#22140a] shadow-inner focus:border-[#b88628] focus:outline-none"
                  />
                </label>
                <div className="grid grid-cols-1 gap-2 rounded border border-[#a7874f]/70 bg-[#efe1be]/70 p-3 text-[11px] sm:grid-cols-2 lg:grid-cols-4">
                  <div>
                    <strong className="font-heading block text-[9.5px] uppercase text-[#5c3c1b]">
                      1. Aparência
                    </strong>
                    <span className="text-[#3b2510]">Nome, história e retrato pintado a óleo.</span>
                  </div>
                  <div>
                    <strong className="font-heading block text-[9.5px] uppercase text-[#5c3c1b]">
                      2. Espécie &amp; Atributos
                    </strong>
                    <span className="text-[#3b2510]">Espécie, Classe e Point Buy oficial (27 pts).</span>
                  </div>
                  <div>
                    <strong className="font-heading block text-[9.5px] uppercase text-[#5c3c1b]">
                      3. Origem &amp; Perícias
                    </strong>
                    <span className="text-[#3b2510]">Antecedente (+2/+1), perícias e kit inicial.</span>
                  </div>
                  <div>
                    <strong className="font-heading block text-[9.5px] uppercase text-[#5c3c1b]">
                      4. Resumo &amp; Partida
                    </strong>
                    <span className="text-[#3b2510]">Confira a ficha final e inicie a aventura.</span>
                  </div>
                </div>
                <p className="text-xs italic text-[#5c3e1f]">
                  Use a moldura à direita para alternar entre o <strong>Retrato Pintado</strong> e o{' '}
                  <strong>Estúdio Paper-Doll</strong> (Rosto, Cabelo, Vestimenta e Fundo).
                </p>
              </div>
            )}

            {step === 2 && (
              <>
                <section>
                  <div className="mb-1.5 flex items-center gap-2 border-b border-[#8e6d36]/45 pb-1">
                    <span className="font-heading text-xs font-bold tracking-[0.14em] uppercase text-[#3b2510]">
                      Espécie (D&amp;D 5.5e)
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {SPECIES_55E.map((sp) => (
                      <button
                        key={sp.key}
                        type="button"
                        onClick={() => handlePickSpecies(sp.key)}
                        className={`cursor-pointer rounded border px-2 py-2 text-center transition ${
                          speciesKey === sp.key
                            ? 'border-[#8f241d] bg-[#fdf3d7] text-[#1f1308] ring-2 ring-[#b88628] shadow-md'
                            : 'border-[#a7874f] bg-[#efe1be]/75 text-[#3b2612] hover:bg-[#faf0d6]'
                        }`}
                      >
                        <strong className="font-heading block text-[11px] uppercase">{sp.name}</strong>
                        <span className="block text-[9.5px] text-[#66492a]">{sp.roleHint}</span>
                      </button>
                    ))}
                  </div>
                  <p className="mt-1.5 text-[10.5px] italic text-[#5a3d20]">
                    Traços de {species.name}: {species.traits.join(' • ')} • Deslocamento {species.speedMeters}m
                  </p>
                </section>

                <section>
                  <div className="mb-1.5 flex items-center gap-2 border-b border-[#8e6d36]/45 pb-1">
                    <SwordsEmblem size={13} className="text-[#5c3c1b]" />
                    <span className="font-heading text-xs font-bold tracking-[0.14em] uppercase text-[#3b2510]">
                      Classe (D&amp;D 5.5e)
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {CLASSES_55E.map((c) => (
                      <button
                        key={c.key}
                        type="button"
                        onClick={() => handlePickClass(c.key)}
                        className={`cursor-pointer rounded border px-1.5 py-2 text-center transition ${
                          classKey === c.key
                            ? 'border-[#cfa246] bg-[#1f442b] text-[#f9f0dc] ring-2 ring-[#cfa246] shadow-md'
                            : 'border-[#a7874f] bg-[#efe1be]/75 text-[#3b2612] hover:bg-[#faf0d6]'
                        }`}
                      >
                        <strong className="font-heading block text-[10.5px] uppercase">{c.name}</strong>
                        <span
                          className={`block text-[9px] ${classKey === c.key ? 'text-[#e5f3e7]' : 'text-[#66492a]'}`}
                        >
                          d{c.hitDie} • {c.roleBadges[0]}
                        </span>
                      </button>
                    ))}
                  </div>
                </section>

                {/* Compra de Atributos (Point Buy) em Estilo Manuscrito */}
                <section className="rounded border border-[#8f6c30] bg-[#f8eed4]/85 p-3 shadow-inner">
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                    <span className="font-heading text-xs font-bold tracking-wider uppercase text-[#3b2510]">
                      Compra de Atributos (27) • Base 8–15
                    </span>
                    <span
                      data-testid="point-buy-remaining"
                      className={`font-heading rounded border px-2.5 py-0.5 text-[10.5px] font-bold ${
                        spent > POINT_BUY_BUDGET
                          ? 'border-[#8f241d] bg-[#6e1c17] text-[#fbece0]'
                          : 'border-[#a98137] bg-[#26170c] text-[#f2c96b]'
                      }`}
                    >
                      {remaining} / {POINT_BUY_BUDGET} PONTOS RESTANTES
                    </span>
                  </div>
                  <div className="mb-2 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                    <div className="rounded border border-[#b08e52]/70 bg-[#fff8e6]/80 px-2.5 py-1 text-[10px] text-[#3b2510]">
                      <strong className="font-heading uppercase">Compra de Pontos (27):</strong>{' '}
                      <span>{spent}/27 gastos nos atributos base.</span>
                    </div>
                    <div className="rounded border border-[#6a6394]/50 bg-[#ece5f7]/70 px-2.5 py-1 text-[10px] text-[#2d234d]">
                      <strong className="font-heading uppercase">Bônus de Origem:</strong>{' '}
                      <span>
                        {bgMode === '2_1' ? `+2 ${bgPrimary} / +1 ${bgSecondary}` : '+1 / +1 / +1'} (Passo 3)
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-1.5">
                    {STAT_KEYS.map((stat) => {
                      const base = baseStats[stat];
                      const stepCost = pointBuyNextStepCost(base);
                      const isPrimary = cls.primaryStats.includes(stat);
                      const canInc =
                        statMethod === 'pointbuy'
                          ? canIncrementPointBuy(baseStats, stat)
                          : base < 18;
                      return (
                        <div
                          key={stat}
                          className="flex flex-wrap items-center justify-between gap-2 rounded border border-[#c3a56d] bg-[#fff8e6]/90 px-2.5 py-1.5 text-xs"
                        >
                          <div className="flex min-w-0 items-center gap-1 sm:min-w-[110px]">
                            {isPrimary && (
                              <SparkleEmblem size={11} className="text-[#a8761d]" />
                            )}
                            <strong className="font-heading text-[#26170b]">{stat}</strong>
                            {stepCost !== null && statMethod === 'pointbuy' && (
                              <span className="text-[9px] text-[#6d4e2e]">({stepCost}pt)</span>
                            )}
                          </div>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              aria-label={`Diminuir ${stat}`}
                              disabled={base <= (statMethod === 'pointbuy' ? POINT_BUY_MIN : 3)}
                              onClick={() => handleStatStep(stat, -1)}
                              className="h-11 w-11 cursor-pointer rounded border border-[#7c5c2e] bg-[#2b1a0e] font-bold text-[#f2c96b] disabled:opacity-35 md:h-7 md:w-7"
                            >
                              −
                            </button>
                            <strong className="font-heading w-6 text-center text-sm text-[#1e1208]">
                              {base}
                            </strong>
                            <button
                              type="button"
                              aria-label={`Aumentar ${stat}`}
                              disabled={!canInc}
                              onClick={() => handleStatStep(stat, 1)}
                              className="h-11 w-11 cursor-pointer rounded border border-[#7c5c2e] bg-[#2b1a0e] font-bold text-[#f2c96b] disabled:opacity-35 md:h-7 md:w-7"
                            >
                              +
                            </button>
                          </div>
                          <div className="min-w-0 text-right font-bold sm:min-w-[96px]">
                            <span className="text-[#3b2510]">
                              Mod {fmtMod(statMod(base))}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  <p className="mt-1.5 text-[10px] italic text-[#5a3d20]">
                    Bônus de Antecedente (+2/+1 ou +1/+1/+1) serão aplicados no Passo 3 (Origem &amp; Perícias).
                  </p>

                  <div className="mt-2.5 flex flex-wrap justify-between gap-2">
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        onClick={handleApplyStandard}
                        className="font-heading cursor-pointer rounded border border-[#8b6830] bg-[#efe0bb] px-2.5 py-1 text-[9.5px] font-bold uppercase text-[#2d1c0c] hover:bg-[#f9efd3]"
                      >
                        Array Padrão
                      </button>
                      <button
                        type="button"
                        onClick={handleRoll4d6}
                        className="font-heading cursor-pointer rounded border border-[#8b6830] bg-[#efe0bb] px-2.5 py-1 text-[9.5px] font-bold uppercase text-[#2d1c0c] hover:bg-[#f9efd3]"
                      >
                        Rolar 4d6
                      </button>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {spent !== POINT_BUY_BUDGET && (
                        <button
                          type="button"
                          onClick={handleAutoFitPointBuy}
                          className="font-heading cursor-pointer rounded border border-[#8f241d]/70 bg-[#fff3d6] px-2.5 py-1 text-[10px] font-bold uppercase text-[#7a1e18] hover:bg-[#ffe8b5]"
                        >
                          Auto-ajustar para 27/27
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={handleResetStats}
                        className="font-heading cursor-pointer rounded border border-[#8b6830] bg-[#dfc899] px-3 py-1 text-[10px] font-bold uppercase text-[#26170b] hover:bg-[#ead6aa]"
                      >
                        Resetar
                      </button>
                      <button
                        type="button"
                        onClick={handleApplyRecommended}
                        className="btn-brass font-heading cursor-pointer rounded px-3 py-1 text-[10px] font-bold uppercase"
                      >
                        Recomendado
                      </button>
                    </div>
                  </div>
                </section>
              </>
            )}

            {step === 3 && (
              <div className="flex flex-col gap-3 rounded border border-[#b08e52] bg-[#f7ecd2]/80 p-4 text-xs shadow-inner">
                <div>
                  <h4 className="font-heading mb-1.5 text-xs font-bold uppercase text-[#3b2510]">
                    Antecedente &amp; Talento de Origem
                  </h4>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                    {BACKGROUNDS_55E.map((b) => (
                      <button
                        key={b.key}
                        type="button"
                        onClick={() => {
                          setBgKey(b.key);
                          setBgPrimary(b.eligibleStats[0]);
                          setBgSecondary(b.eligibleStats[1]);
                        }}
                        className={`cursor-pointer rounded border p-2 text-left transition ${
                          bgKey === b.key
                            ? 'border-[#8f241d] bg-[#26170c] text-[#f4e8ce] ring-1 ring-[#cfa246]'
                            : 'border-[#a7874f] bg-[#fff8e6]/80 text-[#3b2612]'
                        }`}
                      >
                        <strong className="font-heading block text-[11px]">{b.name}</strong>
                        <span className={`text-[9.5px] ${bgKey === b.key ? 'text-[#f2c96b]' : 'text-[#8c5e17]'}`}>
                          ✦ {b.originFeat}
                        </span>
                      </button>
                    ))}
                  </div>
                  <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px]">
                    <span className="font-bold text-[#4a3219]">Distribuição:</span>
                    <button
                      type="button"
                      onClick={() => setBgMode('2_1')}
                      className={`cursor-pointer rounded border px-2 py-0.5 ${
                        bgMode === '2_1'
                          ? 'btn-brass font-bold'
                          : 'border-[#8e6d36] bg-[#fff8e6] text-[#26170b]'
                      }`}
                    >
                      +2 / +1
                    </button>
                    <button
                      type="button"
                      onClick={() => setBgMode('1_1_1')}
                      className={`cursor-pointer rounded border px-2 py-0.5 ${
                        bgMode === '1_1_1'
                          ? 'btn-brass font-bold'
                          : 'border-[#8e6d36] bg-[#fff8e6] text-[#26170b]'
                      }`}
                    >
                      +1 / +1 / +1
                    </button>
                    {bgMode === '2_1' && (
                      <div className="flex flex-wrap items-center gap-1.5">
                        <label className="flex items-center gap-1 text-[10px] font-bold text-[#3b2510]">
                          +2:
                          <select
                            aria-label="Atributo com bônus +2"
                            value={bg.eligibleStats.includes(bgPrimary) ? bgPrimary : bg.eligibleStats[0]}
                            onChange={(e) => {
                              const nextP = e.target.value as StatKey;
                              setBgPrimary(nextP);
                              if (bgSecondary === nextP) {
                                setBgSecondary(bg.eligibleStats.find((k) => k !== nextP) || bg.eligibleStats[1]);
                              }
                            }}
                            className="min-h-[38px] rounded border border-[#8e6d36] bg-[#1c120a] px-2 py-0.5 text-[11px] font-bold text-[#f4e8ce] md:min-h-0"
                          >
                            {bg.eligibleStats.map((k) => (
                              <option key={k} value={k} className="bg-[#1c120a] text-[#f4e8ce]">{k}</option>
                            ))}
                          </select>
                        </label>
                        <label className="flex items-center gap-1 text-[10px] font-bold text-[#3b2510]">
                          +1:
                          <select
                            aria-label="Atributo com bônus +1"
                            value={bg.eligibleStats.includes(bgSecondary) && bgSecondary !== bgPrimary ? bgSecondary : bg.eligibleStats.find((k) => k !== bgPrimary) || bg.eligibleStats[1]}
                            onChange={(e) => setBgSecondary(e.target.value as StatKey)}
                            className="min-h-[38px] rounded border border-[#8e6d36] bg-[#1c120a] px-2 py-0.5 text-[11px] font-bold text-[#f4e8ce] md:min-h-0"
                          >
                            {bg.eligibleStats.filter((k) => k !== bgPrimary).map((k) => (
                              <option key={k} value={k} className="bg-[#1c120a] text-[#f4e8ce]">{k}</option>
                            ))}
                          </select>
                        </label>
                      </div>
                    )}
                    <span className="italic text-[#2f5d3c]">{bg.originFeatDesc}</span>
                  </div>
                </div>

                <div>
                  <h4 className="font-heading mb-1.5 text-xs font-bold uppercase text-[#3b2510]">
                    Perícias da Classe ({selectedSkills.length}/{cls.skillLimit})
                  </h4>
                  <div className="flex flex-wrap gap-1.5">
                    {cls.skillChoices.map((sk) => {
                      const active = selectedSkills.includes(sk);
                      return (
                        <button
                          key={sk}
                          type="button"
                          onClick={() => toggleSkill(sk)}
                          className={`cursor-pointer rounded border px-2.5 py-1 text-[10.5px] font-bold ${
                            active
                              ? 'border-[#8f241d] bg-[#26170c] text-[#f2c96b]'
                              : 'border-[#a7874f] bg-[#fff8e6] text-[#3b2612]'
                          }`}
                        >
                          {active ? '✓ ' : ''}
                          {sk}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <h4 className="font-heading mb-1.5 text-xs font-bold uppercase text-[#3b2510]">
                    Pacote de Equipamento Inicial
                  </h4>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {cls.equipmentPackages.map((pk, idx) => (
                      <button
                        key={pk.id}
                        type="button"
                        onClick={() => setPkgIdx(idx)}
                        className={`cursor-pointer rounded border p-2 text-left ${
                          pkgIdx === idx
                            ? 'border-[#8f241d] bg-[#26170c] text-[#f4e8ce]'
                            : 'border-[#a7874f] bg-[#fff8e6] text-[#3b2612]'
                        }`}
                      >
                        <strong className={`font-heading block text-[11px] ${pkgIdx === idx ? 'text-[#f2c96b]' : 'text-[#26170b]'}`}>
                          {pk.label}
                        </strong>
                        <span className={`text-[10px] ${pkgIdx === idx ? 'text-[#d9c49d]' : 'text-[#5c4022]'}`}>
                          {pk.desc}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>

                {cls.key === 'ladino' && (
                  <div className="rounded border border-[#8e6d36]/60 bg-[#efe1be]/75 p-2.5">
                    <h4 className="font-heading mb-1.5 text-[10.5px] font-bold uppercase text-[#3b2510]">
                      Especialização do Ladino — Dobro de Proficiência ({expertises.length}/2)
                    </h4>
                    <div className="flex flex-wrap gap-1.5">
                      {Array.from(new Set([...selectedSkills, ...bg.skills])).map((sk) => {
                        const active = expertises.includes(sk);
                        return (
                          <button
                            key={sk}
                            type="button"
                            onClick={() =>
                              setExpertises((prev) =>
                                prev.includes(sk)
                                  ? prev.filter((x) => x !== sk)
                                  : prev.length < 2
                                    ? [...prev, sk]
                                    : prev,
                              )
                            }
                            className={`min-h-[38px] cursor-pointer rounded border px-2 py-1 text-[10px] font-bold md:min-h-0 ${
                              active
                                ? 'border-[#cfa246] bg-[#1f442b] text-[#f2f7ea]'
                                : 'border-[#a7874f] bg-[#fff8e6] text-[#3b2612]'
                            }`}
                          >
                            {active ? '★ ' : ''}
                            {sk}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {bg.key === 'sabio' && (
                  <div className="flex flex-col gap-1.5 rounded border border-[#6a6394]/60 bg-[#ece5f7]/80 p-2.5 text-[11px] text-[#2d234d]">
                    <strong className="font-heading text-[10.5px] uppercase">
                      Iniciado em Magia (Sábio) — Escolha 2 Truques &amp; 1 Magia Nv.1
                    </strong>
                    <div className="flex flex-wrap gap-1.5">
                      {['Raio de Fogo', 'Mãos Mágicas', 'Luz', 'Prestidigitação', 'Toque Gélido'].map((c) => {
                        const active = sageCantrips.includes(c);
                        return (
                          <button
                            key={c}
                            type="button"
                            onClick={() =>
                              setSageCantrips((prev) =>
                                prev.includes(c)
                                  ? prev.filter((x) => x !== c)
                                  : prev.length < 2
                                    ? [...prev, c]
                                    : prev,
                              )
                            }
                            className={`cursor-pointer rounded border px-2 py-0.5 text-[10px] font-bold ${
                              active
                                ? 'border-[#4c3f8a] bg-[#2d234d] text-white'
                                : 'border-[#8f86b8] bg-white/80 text-[#2d234d]'
                            }`}
                          >
                            {active ? '✓ ' : ''}{c}
                          </button>
                        );
                      })}
                    </div>
                    <label className="flex items-center gap-2 text-[10.5px] font-bold">
                      Magia Nv.1:
                      <select
                        aria-label="Magia Nível 1 do Sábio"
                        value={sageSpell}
                        onChange={(e) => setSageSpell(e.target.value)}
                        className="rounded border border-[#6a6394] bg-[#1c120a] px-2 py-0.5 text-[10.5px] text-[#f4e8ce]"
                      >
                        {['Escudo Arcano', 'Mísseis Mágicos', 'Mãos Flamejantes', 'Detectar Magia'].map((sp) => (
                          <option key={sp} value={sp}>{sp}</option>
                        ))}
                      </select>
                    </label>
                  </div>
                )}

                {cls.isCaster && (
                  <p className="rounded border border-[#6a6394]/50 bg-[#ece5f7]/75 px-3 py-1.5 text-[11px] text-[#2d234d]">
                    <strong>Truques:</strong> {cls.cantrips.join(', ')} • <strong>Magias Nv.1:</strong>{' '}
                    {cls.level1Spells.join(', ')}
                  </p>
                )}
              </div>
            )}

            {step === 4 && (
              <div className="flex flex-col gap-3 rounded border border-[#8f6c30] bg-[#f8eed4]/90 p-5 text-sm shadow-inner">
                <span className="font-heading text-[10px] font-bold tracking-[0.16em] uppercase text-[#8f241d]">
                  ❖ Resumo da Crônica • Slot {targetSlot + 1} ❖
                </span>
                <h3 className="font-display line-clamp-2 break-words text-2xl text-[#26170b]" title={name}>
                  {name}{heroTitle.trim() ? ` ${heroTitle.trim()}` : ''}
                </h3>
                <p className="text-[#4a3219]">
                  <strong>
                    {species.name} {cls.name}
                  </strong>{' '}
                  • Antecedente: <strong>{bg.name}</strong> ({bg.originFeat})
                </p>
                <div className="grid grid-cols-6 gap-1.5 text-center">
                  {STAT_KEYS.map((k) => (
                    <div
                      key={k}
                      className="rounded border border-[#9d7734] bg-[#24160b] py-1.5 text-[#f4e8ce]"
                    >
                      <span className="block text-[9.5px] text-[#cfa246]">{k}</span>
                      <strong className="font-heading block text-base">{totalStats[k]}</strong>
                      <span className="text-[10px] text-emerald-300">{fmtMod(statMod(totalStats[k]))}</span>
                    </div>
                  ))}
                </div>
                <p className="text-xs text-[#4a3219]">
                  <strong>Equipamento:</strong> {eqPkg.label} • <strong>Perícias:</strong>{' '}
                  {Array.from(new Set([...selectedSkills, ...bg.skills])).join(', ')}
                </p>
                <p className="rounded border border-[#9d7734]/60 bg-[#efe0bb] px-3 py-1.5 text-xs text-[#3b2510]">
                  <strong>Cenário Selecionado:</strong> {scenarioLabel} • <strong>Dificuldade:</strong>{' '}
                  {difficultyLabel}
                </p>
              </div>
            )}

            {validationError && (
              <p className="rounded border border-[#8f241d] bg-[#6e1c17] px-3 py-1.5 text-xs font-bold text-[#fbece0]">
                {validationError}
              </p>
            )}
          </div>

          {/* Página Direita: Moldura Entalhada + Retrato a Óleo / Estúdio SVG */}
          <aside className="flex flex-col gap-3">
            {/* Abas em marcador de pergaminho */}
            <div className="grid grid-cols-4 gap-1">
              {([
                { id: 'rosto', label: 'Rosto' },
                { id: 'cabelo', label: 'Cabelo' },
                { id: 'vestimenta', label: 'Vestes' },
                { id: 'antecedente', label: 'Fundo' },
              ] as const).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    setStudioTab(t.id);
                    setPortraitMode('paperdoll');
                  }}
                  className={`font-heading cursor-pointer rounded-t border-x border-t py-1.5 text-[9.5px] font-bold uppercase transition ${
                    studioTab === t.id && portraitMode === 'paperdoll'
                      ? 'border-[#8f6c30] bg-[#2a1b10] text-[#f2c96b]'
                      : 'border-[#a7874f] bg-[#e2cfa4] text-[#3b2510] hover:bg-[#f2e4c2]'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {/* Moldura de Madeira Entalhada & Latão */}
            <div
              className="relative flex flex-col items-center justify-center rounded-md border-[6px] border-[#4b3119] bg-[#1a110a] p-2 shadow-[inset_0_0_18px_rgba(0,0,0,0.85),0_12px_26px_rgba(0,0,0,0.55)] ring-2 ring-[#cfa246]/70"
            >
              {portraitMode === 'painted' ? (
                <div className="relative w-full overflow-hidden rounded-sm border-2 border-[#a98137]">
                  <img
                    src={paintedPortrait}
                    alt={`Retrato ilustrado de ${name}, ${species.name} ${cls.name}`}
                    className="aspect-[3/4] max-h-[340px] w-full object-cover object-top shadow-inner"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 shadow-[inset_0_0_24px_rgba(14,8,4,0.65)]"
                  />
                </div>
              ) : (
                <CharacterAvatarRenderer
                  appearance={appearance}
                  equipped={{
                    melee: eqPkg.equipped.melee,
                    ranged: eqPkg.equipped.ranged,
                    armor: eqPkg.equipped.armor,
                    offhand: eqPkg.equipped.offhand,
                  }}
                  size={250}
                  viewModeOverride="bust"
                />
              )}

              <div className="mt-2 flex w-full items-center justify-between gap-1 px-1">
                <span className="font-heading line-clamp-2 text-[10px] font-bold uppercase text-[#e5be67]" title={`${species.name} • ${cls.name}`}>
                  {species.name} • {cls.name}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setPortraitMode((m) => (m === 'painted' ? 'paperdoll' : 'painted'))
                  }
                  className="font-heading cursor-pointer rounded border border-[#8b6830] bg-[#2a1c11] px-2 py-0.5 text-[9px] font-bold uppercase text-[#f2c96b] hover:border-[#f2c96b]"
                >
                  {portraitMode === 'painted' ? 'Miniatura Esquemática' : 'Ver Pintura'}
                </button>
              </div>
            </div>

            {portraitMode === 'paperdoll' && (
              <div className="flex flex-col gap-2 rounded border border-[#8f6c30] bg-[#24170e] p-3 text-[11px] text-[#f3e6ca]">
                {studioTab === 'rosto' && (
                  <>
                    <select
                      value={appearance.expression}
                      aria-label="Expressão facial"
                      onChange={(e) =>
                        setAppearance({
                          ...appearance,
                          expression: e.target.value as AvatarExpression,
                        })
                      }
                      className="rounded border border-[#8b6830] bg-[#140d08] px-2 py-1 text-[#f3e6ca]"
                    >
                      <option value="determinado">Determinado</option>
                      <option value="sombrio">Sombrio</option>
                      <option value="sereno">Sereno</option>
                      <option value="ladino">Sorriso Ladino</option>
                      <option value="feroz">Feroz</option>
                    </select>
                    <div className="flex flex-wrap gap-1.5">
                      {SKIN_TONES.slice(0, 8).map((tone, idx) => (
                        <button
                          key={tone}
                          type="button"
                          aria-label={`Tom de pele ${idx + 1} (${tone})`}
                          title={`Tom de pele ${idx + 1}`}
                          onClick={() => setAppearance({ ...appearance, skinTone: tone })}
                          style={{ backgroundColor: tone }}
                          className={`h-7 w-7 cursor-pointer rounded-full border md:h-5 md:w-5 ${
                            appearance.skinTone === tone
                              ? 'ring-2 ring-[#f2c96b]'
                              : 'border-black/40'
                          }`}
                        />
                      ))}
                    </div>
                    <select
                      value={appearance.facialDetail}
                      aria-label="Detalhe facial"
                      onChange={(e) =>
                        setAppearance({
                          ...appearance,
                          facialDetail: e.target.value as AvatarFacialDetail,
                        })
                      }
                      className="rounded border border-[#8b6830] bg-[#140d08] px-2 py-1 text-[#f3e6ca]"
                    >
                      <option value="none">Sem detalhe</option>
                      <option value="cicatriz">Cicatriz</option>
                      <option value="tatuagem_runica">Tatuagem Rúnica</option>
                      <option value="pintura_guerra">Pintura de Guerra</option>
                      <option value="tapa_olho">Tapa-olho</option>
                    </select>
                  </>
                )}
                {studioTab === 'cabelo' && (
                  <>
                    <select
                      value={appearance.hairStyle}
                      aria-label="Estilo de cabelo"
                      onChange={(e) =>
                        setAppearance({ ...appearance, hairStyle: Number(e.target.value) })
                      }
                      className="rounded border border-[#8b6830] bg-[#140d08] px-2 py-1 text-[#f3e6ca]"
                    >
                      {HAIR_STYLE_NAMES.map((n, i) => (
                        <option key={n} value={i}>
                          {n}
                        </option>
                      ))}
                    </select>
                    <div className="flex flex-wrap gap-1.5">
                      {HAIR_COLORS.map((col) => (
                        <button
                          key={col}
                          type="button"
                          onClick={() => setAppearance({ ...appearance, hairColor: col })}
                          style={{ backgroundColor: col }}
                          className={`h-5 w-5 cursor-pointer rounded-full border ${
                            appearance.hairColor === col
                              ? 'ring-2 ring-[#f2c96b]'
                              : 'border-white/25'
                          }`}
                        />
                      ))}
                    </div>
                    <select
                      value={appearance.beardStyle}
                      aria-label="Barba"
                      onChange={(e) =>
                        setAppearance({
                          ...appearance,
                          beardStyle: e.target.value as AvatarBeardStyle,
                        })
                      }
                      className="rounded border border-[#8b6830] bg-[#140d08] px-2 py-1 text-[#f3e6ca]"
                    >
                      <option value="none">Sem barba</option>
                      <option value="trancada">Trançada Anã</option>
                      <option value="cavanhaque">Cavanhaque</option>
                      <option value="cerrada">Cerrada</option>
                    </select>
                  </>
                )}
                {studioTab === 'vestimenta' && (
                  <div className="grid grid-cols-3 gap-2">
                    <label className="flex flex-col text-[9.5px] uppercase text-[#ccb793]">
                      Roupa
                      <input
                        type="color"
                        value={appearance.primaryColor}
                        onChange={(e) =>
                          setAppearance({ ...appearance, primaryColor: e.target.value })
                        }
                        className="h-7 w-full cursor-pointer rounded bg-transparent"
                      />
                    </label>
                    <label className="flex flex-col text-[9.5px] uppercase text-[#ccb793]">
                      Capa
                      <input
                        type="color"
                        value={appearance.cloakColor}
                        onChange={(e) =>
                          setAppearance({ ...appearance, cloakColor: e.target.value })
                        }
                        className="h-7 w-full cursor-pointer rounded bg-transparent"
                      />
                    </label>
                    <label className="flex flex-col text-[9.5px] uppercase text-[#ccb793]">
                      Moldura
                      <select
                        value={appearance.frameKey}
                        onChange={(e) =>
                          setAppearance({
                            ...appearance,
                            frameKey: e.target.value as PortraitFrameKey,
                          })
                        }
                        className="h-7 rounded border border-[#8b6830] bg-[#140d08] px-1 text-[10px] text-[#f3e6ca]"
                      >
                        {unlockedFrames.map((f) => (
                          <option key={f} value={f}>
                            {f}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>
                )}
                {studioTab === 'antecedente' && (
                  <select
                    value={appearance.backdrop}
                    aria-label="Fundo do retrato"
                    onChange={(e) =>
                      setAppearance({
                        ...appearance,
                        backdrop: e.target.value as CharacterAppearance['backdrop'],
                      })
                    }
                    className="rounded border border-[#8b6830] bg-[#140d08] px-2 py-1 text-[#f3e6ca]"
                  >
                    <option value="bosque">Bosque Iluminado</option>
                    <option value="fortaleza">Fortaleza Real</option>
                    <option value="taverna">Taverna Acolhedora</option>
                    <option value="noite_estrelada">Noite Estrelada</option>
                    <option value="caverna_brasas">Caverna de Brasas</option>
                  </select>
                )}
              </div>
            )}
          </aside>
        </div>
      </div>

      {/* Barra Inferior de Resumo */}
      <footer className="flex flex-wrap items-center justify-between gap-2 border-t-2 border-[#a98137] bg-gradient-to-r from-[#1d120a] via-[#342214] to-[#1d120a] px-4 py-2.5">
        {step > 1 || onCancelToHall ? (
          <button
            type="button"
            onClick={() => (step > 1 ? setStep((s) => (s - 1) as WizardStep) : onCancelToHall?.())}
            className="font-heading cursor-pointer rounded border border-[#9d7734] bg-[#140d08] px-4 py-1.5 text-xs font-bold uppercase text-[#d9c49d] hover:border-[#f2c96b]"
          >
            {step > 1 ? '← Voltar' : 'Voltar ao Salão'}
          </button>
        ) : (
          <span className="hidden sm:inline-block sm:w-[100px]" aria-hidden="true" />
        )}

        <div
          title={`PV = d${cls.hitDie} (${cls.hitDie}) + CON (${fmtMod(statMod(totalStats.CON))})${species.hpPerLevelBonus > 0 ? ` + ${species.name} (+${species.hpPerLevelBonus})` : ''}${bgApplied ? (bg.hpBonusFlat > 0 ? ` + ${bg.originFeat} (+${bg.hpBonusFlat})` : '') : ' + Origem (a definir no Passo 3)'} = ${startHp} • CA = Classe de Armadura (dificuldade para ser atingido)`}
          className="surface-parchment font-heading rounded border border-[#a98137] px-4 py-1 text-center text-xs font-bold tracking-wider uppercase text-[#26170b]"
        >
          NÍVEL 1 • PV: {startHp} <span className="hidden text-[9.5px] font-normal sm:inline">(d{cls.hitDie}{fmtMod(statMod(totalStats.CON))}{species.hpPerLevelBonus + effectiveBg.hpBonusFlat > 0 ? `+${species.hpPerLevelBonus + effectiveBg.hpBonusFlat}` : ''}{!bgApplied ? ' • Origem Passo 3' : ''})</span> • CA: {startAc} • DESLOCAMENTO: {species.speedMeters}m ({Math.floor(species.speedMeters / 1.5)} casas)
        </div>

        <button
          type="button"
          onClick={handleAdvance}
          className="btn-brass font-heading cursor-pointer rounded px-6 py-1.5 text-xs font-bold uppercase"
        >
          {step < 4 ? 'Avançar' : 'Iniciar Aventura →'}
        </button>
      </footer>
    </div>
  );
}
