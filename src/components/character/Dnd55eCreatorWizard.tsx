import { useMemo, useState } from 'react';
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
  normalizePointBuyStats,
  pointBuyNextStepCost,
  resetPointBuyStats,
  roll4d6DropLowest,
} from '../../data/rules';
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

type WizardStep = 1 | 2 | 3 | 4;
type StudioTab = 'rosto' | 'cabelo' | 'vestimenta' | 'antecedente';
type StatMethod = 'pointbuy' | 'standard' | 'roll4d6';

export interface Dnd55eStartPayload {
  preset: HeroPreset;
  name: string;
  race: string;
  archetype: string;
  background: string;
  alignment: string;
  backstory: string;
  appearance: CharacterAppearance;
  stats: Record<StatKey, number>;
  portraitId: PortraitId;
  proficiencies: SkillName[];
  equipped: Record<SlotKey, string>;
  startingGold: number;
  originFeat: string;
  cantrips: string[];
  level1Spells: string[];
}

interface Dnd55eCreatorWizardProps {
  unlockedFrames?: PortraitFrameKey[];
  onStartWithHero: (payload: Dnd55eStartPayload) => void;
  onCancelToHall?: () => void;
}

const STEP_LABELS: Array<{ step: WizardStep; label: string }> = [
  { step: 1, label: '1. Aparência' },
  { step: 2, label: '2. Espécie & Classe' },
  { step: 3, label: '3. Atributos' },
  { step: 4, label: '4. Resumo' },
];

const STANDARD_ARRAY_55E = [15, 14, 13, 12, 10, 8];

export function Dnd55eCreatorWizard({
  unlockedFrames = ['bronze'],
  onStartWithHero,
  onCancelToHall,
}: Dnd55eCreatorWizardProps) {
  const [step, setStep] = useState<WizardStep>(2);
  const [studioTab, setStudioTab] = useState<StudioTab>('rosto');
  const [showPresetsDrawer, setShowPresetsDrawer] = useState(false);

  const [name, setName] = useState('Aelar Valenor');
  const [speciesKey, setSpeciesKey] = useState(SPECIES_55E[1].key); // Elfo
  const [classKey, setClassKey] = useState(CLASSES_55E[1].key); // Arqueiro
  const [bgKey, setBgKey] = useState(BACKGROUNDS_55E[5].key); // Forasteiro
  const [bgMode, setBgMode] = useState<'2_1' | '1_1_1'>('2_1');
  const [bgPrimary, setBgPrimary] = useState<StatKey>('SAB');
  const [bgSecondary, setBgSecondary] = useState<StatKey>('CON');
  const [statMethod, setStatMethod] = useState<StatMethod>('pointbuy');
  const [baseStats, setBaseStats] = useState<Record<StatKey, number>>(
    () => normalizePointBuyStats({ ...CLASSES_55E[1].recommendedPointBuy }),
  );
  const [selectedSkills, setSelectedSkills] = useState<SkillName[]>(['Furtividade', 'Percepção', 'Sobrevivência']);
  const [pkgIdx, setPkgIdx] = useState(0);
  const [cantrips, setCantrips] = useState<string[]>(['Orientação']);
  const [spells, setSpells] = useState<string[]>(['Marca do Caçador']);
  const [appearance, setAppearance] = useState<CharacterAppearance>({
    ...DEFAULT_APPEARANCE,
    raceVisual: 'elfo',
    cloakColor: '#1f4d36',
    hairColor: '#e5d4a8',
    hairStyle: 2,
    backdrop: 'bosque',
  });
  const [backstory, setBackstory] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);

  const species = SPECIES_55E.find((s) => s.key === speciesKey) || SPECIES_55E[0];
  const cls = CLASSES_55E.find((c) => c.key === classKey) || CLASSES_55E[0];
  const bg = BACKGROUNDS_55E.find((b) => b.key === bgKey) || BACKGROUNDS_55E[0];
  const eqPkg = cls.equipmentPackages[pkgIdx] || cls.equipmentPackages[0];

  const totalStats = useMemo(
    () => applyBackgroundBonuses(baseStats, bg, bgMode, bgPrimary, bgSecondary),
    [baseStats, bg, bgMode, bgPrimary, bgSecondary],
  );
  const spent = calculatePointBuySpent(baseStats);
  const remaining = calculatePointBuyRemaining(baseStats);
  const hasShield = Boolean(eqPkg.equipped.offhand && /escudo/i.test(eqPkg.equipped.offhand));
  const startHp = computeStartingHp55e(cls, species, bg, totalStats);
  const startAc = computeStartingAc55e(cls, totalStats, hasShield);

  const handlePickSpecies = (key: string) => {
    setSpeciesKey(key);
    const sp = SPECIES_55E.find((s) => s.key === key);
    if (sp) {
      setAppearance((a) => ({
        ...a,
        raceVisual: sp.visualRace,
        beardStyle: sp.key === 'anao' ? 'trancada' : a.beardStyle,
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
    setBaseStats(normalizePointBuyStats({ ...preset.stats }));
    setSelectedSkills(preset.proficiencies.slice(0, 3));
    const matchedCls = CLASSES_55E.find((c) => c.treePresetId === preset.id) || CLASSES_55E[0];
    setClassKey(matchedCls.key);
    setShowPresetsDrawer(false);
  };

  const handleAdvance = () => {
    if (step === 3 && statMethod === 'pointbuy' && spent > POINT_BUY_BUDGET) {
      setValidationError('Gasto acima de 27 pontos. Reduza um atributo ou clique em Resetar.');
      return;
    }
    if (step === 3 && selectedSkills.length === 0) {
      setValidationError('Escolha pelo menos 1 perícia de classe.');
      return;
    }
    setValidationError(null);
    if (step < 4) setStep((s) => (s + 1) as WizardStep);
    else handleLaunch();
  };

  const handleLaunch = () => {
    const preset = HERO_PRESETS.find((p) => p.id === cls.treePresetId) || HERO_PRESETS[0];
    const fullEquipped: Record<SlotKey, string> = {
      ...preset.equipped,
      ...(eqPkg.equipped as Partial<Record<SlotKey, string>>),
    };
    const allProfs = Array.from(new Set<SkillName>([...selectedSkills, ...bg.skills]));
    onStartWithHero({
      preset,
      name: name.trim() || preset.name,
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
      equipped: fullEquipped,
      startingGold: bg.key === 'nobre' ? 40 : 25,
      originFeat: bg.originFeat,
      cantrips,
      level1Spells: spells,
    });
  };

  return (
    <div className="ornate-frame flex flex-col overflow-hidden rounded-lg bg-[#1b120b] text-[#f3e6ca] shadow-2xl">
      {/* Cabeçalho + Stepper 4 Etapas (Ref: Imagem 2) */}
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[#cfa246]/55 bg-gradient-to-r from-[#24180f] via-[#312115] to-[#24180f] px-4 py-2.5">
        <div>
          <h2 className="font-display text-lg text-[#f2c96b]">CRÔNICAS D20</h2>
          <span className="font-heading block text-[9px] tracking-[0.18em] uppercase text-[#ccb793]">
            Criação de Personagem • D&amp;D 5.5e
          </span>
        </div>

        <nav aria-label="Etapas da criação" className="flex flex-wrap items-center gap-1.5">
          {STEP_LABELS.map((s) => (
            <button
              key={s.step}
              type="button"
              onClick={() => setStep(s.step)}
              className={`font-heading cursor-pointer rounded-sm border px-3 py-1.5 text-[10.5px] font-bold transition ${
                step === s.step
                  ? 'border-[#f4cb6b] bg-gradient-to-b from-[#cfa246] to-[#8c6724] text-[#190f05] shadow'
                  : step > s.step
                    ? 'border-emerald-500/60 bg-emerald-950/50 text-emerald-200'
                    : 'border-[#5a4326] bg-[#160f0a] text-[#ccb793]'
              }`}
            >
              {step > s.step ? '✓ ' : ''}
              {s.label}
            </button>
          ))}
        </nav>

        <button
          type="button"
          onClick={() => setShowPresetsDrawer((v) => !v)}
          className="font-heading cursor-pointer rounded border border-[#cfa246]/70 bg-[#140d08] px-2.5 py-1 text-[10px] uppercase text-[#f2c96b]"
        >
          Carregar Herói Pronto (Opcional)
        </button>
      </header>

      {showPresetsDrawer && (
        <div className="flex flex-wrap gap-2 border-b border-[#cfa246]/30 bg-[#140d08] px-4 py-2.5">
          {HERO_PRESETS.slice(0, 4).map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => loadOptionalPreset(p)}
              className="font-heading cursor-pointer rounded border border-[#cfa246]/60 bg-[#271b12] px-3 py-1 text-[10.5px] text-[#f3e6ca] hover:border-[#f2c96b]"
            >
              {p.name} • {p.archetype}
            </button>
          ))}
        </div>
      )}

      {/* Corpo Split: Esquerda Pergaminho + Direita Retrato em Arco Rúnico */}
      <div className="grid grid-cols-1 gap-4 p-4 lg:grid-cols-[minmax(0,1.25fr)_340px]">
        {/* Coluna Esquerda */}
        <div className="flex flex-col gap-4">
          {step === 1 && (
            <div className="flex flex-col gap-3 rounded-md border border-[#cfa246]/45 bg-[#241910] p-4">
              <label className="flex flex-col gap-1">
                <span className="font-heading text-[10.5px] uppercase text-[#f2c96b]">Nome do Aventureiro</span>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="rounded border border-[#cfa246]/60 bg-[#f4e8cc] px-3 py-2 text-sm font-bold text-[#1f150c]"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-heading text-[10.5px] uppercase text-[#f2c96b]">História & Juramento (Opcional)</span>
                <textarea
                  rows={3}
                  value={backstory}
                  onChange={(e) => setBackstory(e.target.value)}
                  placeholder="De onde você veio e o que busca nas terras de Valedor..."
                  className="rounded border border-[#cfa246]/60 bg-[#f4e8cc] px-3 py-2 text-sm text-[#1f150c]"
                />
              </label>
              <p className="text-xs italic text-[#ccb793]">
                Use as abas do estúdio à direita (<strong>Rosto, Cabelo, Vestimenta, Antecedente</strong>) para moldar sua aparência em tempo real.
              </p>
            </div>
          )}

          {step === 2 && (
            <>
              {/* ESPÉCIE */}
              <section>
                <span className="font-heading mb-1.5 block text-[11px] font-bold tracking-widest uppercase text-[#f2c96b]">
                  Espécie (D&amp;D 5.5e)
                </span>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {SPECIES_55E.map((sp) => (
                    <button
                      key={sp.key}
                      type="button"
                      onClick={() => handlePickSpecies(sp.key)}
                      className={`cursor-pointer rounded-md border p-2.5 text-center transition ${
                        speciesKey === sp.key
                          ? 'border-[#f4cb6b] bg-[#f4e8cc] text-[#1f150c] ring-2 ring-[#f4cb6b]/70 shadow-lg'
                          : 'border-[#8f7443] bg-[#e9d8b3]/90 text-[#2a1d11] hover:bg-[#f4e8cc]'
                      }`}
                    >
                      <strong className="font-heading block text-xs uppercase">{sp.name}</strong>
                      <span className="block text-[9.5px] text-[#5e4429]">{sp.roleHint}</span>
                    </button>
                  ))}
                </div>
                <p className="mt-1 text-[10.5px] italic text-[#ccb793]">
                  Traços de {species.name}: {species.traits.join(' • ')} • Deslocamento {species.speedMeters}m
                </p>
              </section>

              {/* CLASSE */}
              <section>
                <span className="font-heading mb-1.5 block text-[11px] font-bold tracking-widest uppercase text-[#f2c96b]">
                  Classe (D&amp;D 5.5e)
                </span>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
                  {CLASSES_55E.map((c) => (
                    <button
                      key={c.key}
                      type="button"
                      onClick={() => handlePickClass(c.key)}
                      className={`cursor-pointer rounded-md border p-2 text-center transition ${
                        classKey === c.key
                          ? 'border-emerald-400 bg-gradient-to-b from-[#2f6e49] to-[#1f4d32] text-[#f8f0dc] ring-2 ring-emerald-300/70 shadow-lg'
                          : 'border-[#8f7443] bg-[#e9d8b3]/90 text-[#2a1d11] hover:bg-[#f4e8cc]'
                      }`}
                    >
                      <strong className="font-heading block text-[11px] uppercase">{c.name}</strong>
                      <span className={`block text-[9px] ${classKey === c.key ? 'text-emerald-200' : 'text-[#5e4429]'}`}>
                        d{c.hitDie} • {c.roleBadges[0]}
                      </span>
                    </button>
                  ))}
                </div>
              </section>

              {/* COMPRA DE ATRIBUTOS (POINT BUY) DIRETO NA ETAPA 2 COMO NA IMAGEM 2 */}
              <section className="rounded-md border border-[#cfa246] bg-[#e9d8b3] p-3 text-[#1f150c] shadow-inner">
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <span className="font-heading text-xs font-bold tracking-wider uppercase text-[#3b2814]">
                    Compra de Atributos (Point Buy)
                  </span>
                  <span
                    data-testid="point-buy-remaining"
                    className="font-heading rounded border border-[#8f6c28] bg-[#2a1c11] px-2.5 py-0.5 text-[11px] font-bold text-[#f2c96b]"
                  >
                    {remaining} / {POINT_BUY_BUDGET} PONTOS RESTANTES
                  </span>
                </div>

                <div className="flex flex-col gap-1.5">
                  {STAT_KEYS.map((stat) => {
                    const base = baseStats[stat];
                    const total = totalStats[stat];
                    const bgDelta = total - base;
                    const stepCost = pointBuyNextStepCost(base);
                    const isPrimary = cls.primaryStats.includes(stat);
                    const canInc =
                      statMethod === 'pointbuy'
                        ? canIncrementPointBuy(baseStats, stat)
                        : base < 18;
                    return (
                      <div
                        key={stat}
                        className="flex items-center justify-between gap-2 rounded border border-[#b99c68] bg-[#f4e8cc] px-2.5 py-1 text-xs"
                      >
                        <div className="flex min-w-[130px] items-center gap-1">
                          {isPrimary && <span className="text-amber-600" title="Atributo primário">★</span>}
                          <strong className="font-heading text-[#2a1c11]">{stat}</strong>
                          {stepCost !== null && statMethod === 'pointbuy' && (
                            <span className="text-[9px] text-[#6d5434]">(+1: {stepCost}pt)</span>
                          )}
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            aria-label={`Diminuir ${stat}`}
                            disabled={base <= (statMethod === 'pointbuy' ? POINT_BUY_MIN : 3)}
                            onClick={() => handleStatStep(stat, -1)}
                            className="h-6 w-6 cursor-pointer rounded bg-[#2a1c11] font-bold text-[#f2c96b] disabled:opacity-35"
                          >
                            −
                          </button>
                          <strong className="font-heading w-6 text-center text-sm">{base}</strong>
                          <button
                            type="button"
                            aria-label={`Aumentar ${stat}`}
                            disabled={!canInc}
                            onClick={() => handleStatStep(stat, 1)}
                            className="h-6 w-6 cursor-pointer rounded bg-[#2a1c11] font-bold text-[#f2c96b] disabled:opacity-35"
                          >
                            +
                          </button>
                        </div>
                        <div className="min-w-[130px] text-right font-bold">
                          <span className={bgDelta > 0 ? 'text-emerald-700' : 'text-[#3b2814]'}>
                            {fmtMod(statMod(base))}
                            {bgDelta > 0 ? ` (+${bgDelta} Bônus)` : ''} [{fmtMod(statMod(total))}]
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="mt-2.5 flex flex-wrap justify-between gap-2">
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={handleApplyStandard}
                      className="font-heading cursor-pointer rounded border border-[#7c5c34] bg-[#f4e8cc] px-2 py-1 text-[9.5px] font-bold uppercase text-[#2a1c11]"
                    >
                      Array Padrão
                    </button>
                    <button
                      type="button"
                      onClick={handleRoll4d6}
                      className="font-heading cursor-pointer rounded border border-[#7c5c34] bg-[#f4e8cc] px-2 py-1 text-[9.5px] font-bold uppercase text-[#2a1c11]"
                    >
                      Rolar 4d6
                    </button>
                  </div>
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={handleResetStats}
                      className="font-heading cursor-pointer rounded border border-[#7c5c34] bg-[#dcc89d] px-3 py-1 text-[10px] font-bold uppercase text-[#2a1c11]"
                    >
                      Resetar
                    </button>
                    <button
                      type="button"
                      onClick={handleApplyRecommended}
                      className="font-heading cursor-pointer rounded border border-[#cfa246] bg-[#2a1c11] px-3 py-1 text-[10px] font-bold uppercase text-[#f2c96b]"
                    >
                      Recomendado
                    </button>
                  </div>
                </div>
              </section>
            </>
          )}

          {step === 3 && (
            <div className="flex flex-col gap-3 rounded-md border border-[#cfa246]/45 bg-[#241910] p-4 text-xs">
              <div>
                <h4 className="font-heading mb-1.5 text-xs font-bold uppercase text-[#f2c96b]">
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
                      className={`cursor-pointer rounded border p-2 text-left ${
                        bgKey === b.key
                          ? 'border-[#f2c96b] bg-[#3a2816] text-[#f3e6ca]'
                          : 'border-[#5a4326] bg-[#160f0a] text-[#ccb793]'
                      }`}
                    >
                      <strong className="font-heading block text-[11px]">{b.name}</strong>
                      <span className="text-[9.5px] text-amber-300">✦ {b.originFeat}</span>
                    </button>
                  ))}
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px]">
                  <span className="text-[#ccb793]">Distribuição:</span>
                  <button
                    type="button"
                    onClick={() => setBgMode('2_1')}
                    className={`cursor-pointer rounded border px-2 py-0.5 ${bgMode === '2_1' ? 'border-[#f2c96b] bg-[#cfa246] text-black font-bold' : 'border-[#5a4326]'}`}
                  >
                    +2 / +1
                  </button>
                  <button
                    type="button"
                    onClick={() => setBgMode('1_1_1')}
                    className={`cursor-pointer rounded border px-2 py-0.5 ${bgMode === '1_1_1' ? 'border-[#f2c96b] bg-[#cfa246] text-black font-bold' : 'border-[#5a4326]'}`}
                  >
                    +1 / +1 / +1
                  </button>
                  <span className="text-emerald-300 italic">{bg.originFeatDesc}</span>
                </div>
              </div>

              <div>
                <h4 className="font-heading mb-1.5 text-xs font-bold uppercase text-[#f2c96b]">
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
                        className={`cursor-pointer rounded border px-2.5 py-1 text-[10.5px] ${
                          active
                            ? 'border-[#f2c96b] bg-[#cfa246] font-bold text-black'
                            : 'border-[#5a4326] bg-[#160f0a] text-[#ccb793]'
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
                <h4 className="font-heading mb-1.5 text-xs font-bold uppercase text-[#f2c96b]">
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
                          ? 'border-[#f2c96b] bg-[#3a2816]'
                          : 'border-[#5a4326] bg-[#160f0a]'
                      }`}
                    >
                      <strong className="font-heading block text-[11px] text-[#f2c96b]">{pk.label}</strong>
                      <span className="text-[10px] text-[#ccb793]">{pk.desc}</span>
                    </button>
                  ))}
                </div>
              </div>

              {cls.isCaster && (
                <div>
                  <h4 className="font-heading mb-1 text-xs font-bold uppercase text-[#f2c96b]">
                    Truques &amp; Magias Nível 1
                  </h4>
                  <p className="text-[11px] text-indigo-200">
                    Truques: {cls.cantrips.join(', ')} • Magias Nv.1: {cls.level1Spells.join(', ')}
                  </p>
                </div>
              )}
            </div>
          )}

          {step === 4 && (
            <div className="flex flex-col gap-3 rounded-md border border-[#cfa246] bg-[#241910] p-4 text-sm">
              <h3 className="font-display text-2xl text-[#f2c96b]">{name}</h3>
              <p className="text-[#ccb793]">
                <strong>{species.name} {cls.name}</strong> • Antecedente: <strong>{bg.name}</strong> ({bg.originFeat})
              </p>
              <div className="grid grid-cols-6 gap-1.5 text-center">
                {STAT_KEYS.map((k) => (
                  <div key={k} className="rounded border border-[#cfa246]/40 bg-[#140d08] py-1.5">
                    <span className="block text-[9.5px] text-[#cfa246]">{k}</span>
                    <strong className="font-heading block text-base">{totalStats[k]}</strong>
                    <span className="text-[10px] text-emerald-300">{fmtMod(statMod(totalStats[k]))}</span>
                  </div>
                ))}
              </div>
              <p className="text-xs text-[#ccb793]">
                Equipamento: <strong>{eqPkg.label}</strong> • Perícias: {Array.from(new Set([...selectedSkills, ...bg.skills])).join(', ')}
              </p>
            </div>
          )}

          {validationError && (
            <p className="rounded border border-rose-500/70 bg-rose-950/50 px-3 py-1.5 text-xs text-rose-200">
              ⚠ {validationError}
            </p>
          )}
        </div>

        {/* Coluna Direita: Estúdio de Retrato Vivo em Arco Rúnico */}
        <aside className="flex flex-col overflow-hidden rounded-md border border-[#cfa246] bg-[#140d08]">
          <div className="grid grid-cols-4 border-b border-[#cfa246]/45 bg-[#24180f]">
            {([
              { id: 'rosto', label: 'Rosto' },
              { id: 'cabelo', label: 'Cabelo' },
              { id: 'vestimenta', label: 'Vestes' },
              { id: 'antecedente', label: 'Fundo' },
            ] as const).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setStudioTab(t.id)}
                className={`font-heading cursor-pointer py-2 text-[10px] font-bold uppercase ${
                  studioTab === t.id
                    ? 'bg-[#cfa246] text-[#190f05]'
                    : 'text-[#ccb793] hover:text-[#f2c96b]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="flex flex-1 flex-col items-center justify-center p-4" style={{ background: 'radial-gradient(circle, rgba(207,162,70,0.18), #140d08 75%)' }}>
            <div className="rounded-t-full border-2 border-[#cfa246] bg-black/40 p-2 shadow-[0_0_24px_rgba(207,162,70,0.2)]">
              <CharacterAvatarRenderer
                appearance={appearance}
                equipped={{
                  melee: eqPkg.equipped.melee,
                  ranged: eqPkg.equipped.ranged,
                  armor: eqPkg.equipped.armor,
                  offhand: eqPkg.equipped.offhand,
                }}
                size={215}
                viewModeOverride="bust"
              />
            </div>
          </div>

          <div className="flex flex-col gap-2 border-t border-[#cfa246]/35 bg-[#1e140c] p-3 text-[11px]">
            {studioTab === 'rosto' && (
              <>
                <select
                  value={appearance.expression}
                  aria-label="Expressão facial"
                  onChange={(e) => setAppearance({ ...appearance, expression: e.target.value as AvatarExpression })}
                  className="rounded border border-[#5a4326] bg-[#140d08] px-2 py-1 text-[#f3e6ca]"
                >
                  <option value="determinado">Determinado</option>
                  <option value="sombrio">Sombrio</option>
                  <option value="sereno">Sereno</option>
                  <option value="ladino">Sorriso Ladino</option>
                  <option value="feroz">Feroz</option>
                </select>
                <div className="flex flex-wrap gap-1">
                  {SKIN_TONES.slice(0, 8).map((tone) => (
                    <button
                      key={tone}
                      type="button"
                      onClick={() => setAppearance({ ...appearance, skinTone: tone })}
                      style={{ backgroundColor: tone }}
                      className={`h-5 w-5 cursor-pointer rounded-full border ${appearance.skinTone === tone ? 'ring-2 ring-[#f2c96b]' : 'border-black/40'}`}
                    />
                  ))}
                </div>
                <select
                  value={appearance.facialDetail}
                  aria-label="Detalhe facial"
                  onChange={(e) => setAppearance({ ...appearance, facialDetail: e.target.value as AvatarFacialDetail })}
                  className="rounded border border-[#5a4326] bg-[#140d08] px-2 py-1 text-[#f3e6ca]"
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
                  onChange={(e) => setAppearance({ ...appearance, hairStyle: Number(e.target.value) })}
                  className="rounded border border-[#5a4326] bg-[#140d08] px-2 py-1 text-[#f3e6ca]"
                >
                  {HAIR_STYLE_NAMES.map((n, i) => (
                    <option key={n} value={i}>{n}</option>
                  ))}
                </select>
                <div className="flex flex-wrap gap-1">
                  {HAIR_COLORS.map((col) => (
                    <button
                      key={col}
                      type="button"
                      onClick={() => setAppearance({ ...appearance, hairColor: col })}
                      style={{ backgroundColor: col }}
                      className={`h-5 w-5 cursor-pointer rounded-full border ${appearance.hairColor === col ? 'ring-2 ring-[#f2c96b]' : 'border-white/25'}`}
                    />
                  ))}
                </div>
                <select
                  value={appearance.beardStyle}
                  aria-label="Barba"
                  onChange={(e) => setAppearance({ ...appearance, beardStyle: e.target.value as AvatarBeardStyle })}
                  className="rounded border border-[#5a4326] bg-[#140d08] px-2 py-1 text-[#f3e6ca]"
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
                  <input type="color" value={appearance.primaryColor} onChange={(e) => setAppearance({ ...appearance, primaryColor: e.target.value })} className="h-7 w-full cursor-pointer rounded bg-transparent" />
                </label>
                <label className="flex flex-col text-[9.5px] uppercase text-[#ccb793]">
                  Capa
                  <input type="color" value={appearance.cloakColor} onChange={(e) => setAppearance({ ...appearance, cloakColor: e.target.value })} className="h-7 w-full cursor-pointer rounded bg-transparent" />
                </label>
                <label className="flex flex-col text-[9.5px] uppercase text-[#ccb793]">
                  Moldura
                  <select value={appearance.frameKey} onChange={(e) => setAppearance({ ...appearance, frameKey: e.target.value as PortraitFrameKey })} className="h-7 rounded border border-[#5a4326] bg-[#140d08] px-1 text-[10px] text-[#f3e6ca]">
                    {unlockedFrames.map((f) => (
                      <option key={f} value={f}>{f}</option>
                    ))}
                  </select>
                </label>
              </div>
            )}
            {studioTab === 'antecedente' && (
              <select
                value={appearance.backdrop}
                aria-label="Fundo do retrato"
                onChange={(e) => setAppearance({ ...appearance, backdrop: e.target.value as CharacterAppearance['backdrop'] })}
                className="rounded border border-[#5a4326] bg-[#140d08] px-2 py-1 text-[#f3e6ca]"
              >
                <option value="bosque">Bosque Iluminado</option>
                <option value="fortaleza">Fortaleza Real</option>
                <option value="taverna">Taverna Acolhedora</option>
                <option value="noite_estrelada">Noite Estrelada</option>
                <option value="caverna_brasas">Caverna de Brasas</option>
              </select>
            )}
          </div>
        </aside>
      </div>

      {/* Barra Inferior de Resumo (Ref: Imagem 2) */}
      <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-[#cfa246] bg-gradient-to-r from-[#22160d] via-[#312115] to-[#22160d] px-4 py-2.5">
        <button
          type="button"
          onClick={() => (step > 1 ? setStep((s) => (s - 1) as WizardStep) : onCancelToHall?.())}
          className="font-heading cursor-pointer rounded border border-[#cfa246]/60 bg-[#140d08] px-4 py-1.5 text-xs font-bold uppercase text-[#ccb793]"
        >
          {step > 1 ? '← Voltar' : 'Voltar à Home'}
        </button>

        <div className="font-heading rounded border border-[#cfa246]/60 bg-[#f4e8cc] px-4 py-1 text-xs font-bold tracking-wider uppercase text-[#26180c]">
          NÍVEL 1 • PV: {startHp} • CA: {startAc} • DESLOCAMENTO: {species.speedMeters}m
        </div>

        <button
          type="button"
          onClick={handleAdvance}
          className="font-heading cursor-pointer rounded border border-[#f8df95] bg-gradient-to-b from-[#e4be63] to-[#b4862d] px-6 py-1.5 text-xs font-bold uppercase text-[#190f05] shadow-lg"
        >
          {step < 4 ? 'Avançar' : 'Iniciar Aventura →'}
        </button>
      </footer>
    </div>
  );
}
