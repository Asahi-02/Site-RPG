import { useEffect, useRef, useState } from 'react';
import { fmtMod, statMod } from '../data/items';
import { CONDITION_META, STAT_INFO, STAT_KEYS, getProficiencyBonus } from '../data/rules';
import { SRD_WEAPONS } from '../data/srd52/equipment';
import { getExhaustionEffects } from '../engine/srd52/conditions';
import { computeAcBreakdown, computeSkillModifier } from '../engine/srd52/heroSelectors';
import type { DiceRollResult, DiceSkinKey, Hero, RollHistoryEntry, StatKey } from '../types/rpg';
import { D20Canvas } from './D20Canvas';
import { getClassTreeForPreset, getTalentPassiveBonuses } from '../data/classTrees';

const WEAPON_MASTERY_PT: Record<string, { label: string; tip: string }> = {
  cleave: { label: 'Fender (Cleave)', tip: 'Ao acertar, pode atingir outro inimigo adjacente.' },
  graze: { label: 'Raspar (Graze)', tip: 'Mesmo errando, causa dano igual ao mod. do atributo.' },
  nick: { label: 'Cutucar (Nick)', tip: 'Permite ataque extra com arma leve na mesma ação.' },
  push: { label: 'Empurrar (Push)', tip: 'Empurra o alvo até 3 m (2 casas) para trás.' },
  sap: { label: 'Suprimir (Sap)', tip: 'Alvo tem Desvantagem no próximo ataque.' },
  slow: { label: 'Lentidão (Slow)', tip: 'Reduz o deslocamento do alvo em 3 m por 1 turno.' },
  topple: { label: 'Derrubar (Topple)', tip: 'Alvo pode cair (Caído) falhando save de CON.' },
  vex: { label: 'Vexar (Vex)', tip: 'Acerto dá Vantagem no próximo golpe contra o mesmo alvo.' },
};
import { HeroPortrait } from './icons/HeroPortrait';
import { FlameEmblem, SkullEmblem, SparkleEmblem } from './icons/UiEmblems';

interface HeroPanelProps {
  hero: Hero;
  skin: DiceSkinKey;
  lastRoll: DiceRollResult | null;
  rollHistory: RollHistoryEntry[];
  inCombat: boolean;
  onCycleSkin: () => void;
  onRollStat: (stat: StatKey) => void;
  onRollDeathSave: () => void;
  onUseAbility: () => void;
  onRestShort: () => void;
  onRestLong: () => void;
  onOpenLevelUp: () => void;
  onToggleInspiration?: () => void;
  onClearConcentration?: () => void;
}

export function HeroPanel({
  hero,
  skin,
  lastRoll,
  rollHistory,
  inCombat,
  onCycleSkin,
  onRollStat,
  onRollDeathSave,
  onUseAbility,
  onRestShort,
  onRestLong,
  onOpenLevelUp,
  onToggleInspiration,
  onClearConcentration,
}: HeroPanelProps) {
  const [selectedStat, setSelectedStat] = useState<StatKey>('DES');
  const [historyOpen, setHistoryOpen] = useState(false);
  const [hpFlash, setHpFlash] = useState<'dmg' | 'heal' | null>(null);
  const [hpDeltaFloat, setHpDeltaFloat] = useState<{ id: number; delta: number } | null>(null);
  const prevHpRef = useRef(hero.hp);

  useEffect(() => {
    const prev = prevHpRef.current;
    if (hero.hp !== prev) {
      const delta = hero.hp - prev;
      setHpFlash(delta < 0 ? 'dmg' : 'heal');
      setHpDeltaFloat({ id: Date.now(), delta });
      const t = window.setTimeout(() => setHpFlash(null), 650);
      prevHpRef.current = hero.hp;
      return () => window.clearTimeout(t);
    }
  }, [hero.hp]);

  const hpPct = Math.max(0, Math.min(100, Math.round((hero.hp / hero.maxHp) * 100)));
  const xpPct = Math.max(0, Math.min(100, Math.round((hero.xp / hero.nextLevelXp) * 100)));
  const profBonus = getProficiencyBonus(hero.level);
  const classTree = getClassTreeForPreset(hero.presetId);
  const resMax = hero.maxClassResource || classTree.maxResourceBase;
  const resCur = hero.classResource ?? resMax;
  const resPct = Math.max(0, Math.min(100, Math.round((resCur / Math.max(1, resMax)) * 100)));

  const d20History = rollHistory.filter((r) => r.dieType === 'd20');
  const avgRaw =
    d20History.length > 0
      ? (d20History.reduce((acc, r) => acc + r.raw, 0) / d20History.length).toFixed(1)
      : '—';
  const count20 = d20History.filter((r) => r.raw === 20).length;
  const count1 = d20History.filter((r) => r.raw === 1).length;

  return (
    <section className="ornate-frame flex shrink-0 flex-col gap-3 rounded-md bg-[var(--bg-scroll)] p-3.5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2.5">
          <HeroPortrait
            portraitId={hero.portraitId}
            portraitUrl={hero.portraitUrl}
            raceVisual={hero.appearance?.raceVisual}
            archetype={hero.archetype}
            name={hero.name}
            size={48}
          />
          <div className="min-w-0">
            <h3
              title={`${hero.name}${hero.title ? ` ${hero.title}` : ''}`}
              className="font-heading line-clamp-2 break-words text-base leading-tight font-bold text-[var(--text-ink)]"
            >
              {hero.name} {hero.title ? <span className="text-[11px] font-normal italic text-amber-300">{hero.title}</span> : null}
            </h3>
            <p
              title={`${hero.race ? `${hero.race} • ` : ''}${hero.archetype} • Nível ${hero.level} • Prof. +${profBonus}`}
              className="line-clamp-2 text-xs italic text-[var(--text-sub)]"
            >
              {hero.race ? `${hero.race} • ` : ''}
              {hero.archetype} • Nível {hero.level} • Prof. +{profBonus}
            </p>
            {(hero.background || hero.alignment) && (
              <p
                title={hero.backstory || undefined}
                className="truncate text-[10px] text-[var(--text-faint)]"
              >
                {[hero.background, hero.alignment].filter(Boolean).join(' • ')}
              </p>
            )}
          </div>
        </div>
        <button
          type="button"
          onClick={onCycleSkin}
          className="font-heading shrink-0 cursor-pointer rounded border border-[var(--border-brass)] bg-[var(--bg-inset)] px-2.5 py-1 text-[10px] font-bold uppercase text-[var(--border-brass-bright)] hover:border-[var(--border-brass-bright)]"
        >
          Trocar Dado
        </button>
      </div>

      {/* Barra de PV com Flash & Delta Flutuante */}
      <div className="relative flex flex-col gap-1">
        <div className="font-heading flex justify-between text-[11px] text-[var(--text-sub)]">
          <span>Vitalidade (PV)</span>
          <strong>
            {hero.hp} / {hero.maxHp}
          </strong>
        </div>
        {hpDeltaFloat && (
          <span
            key={hpDeltaFloat.id}
            className={`pointer-events-none font-heading absolute -top-2 right-12 z-10 text-xs font-bold animate-float-delta ${
              hpDeltaFloat.delta < 0 ? 'text-rose-400' : 'text-emerald-300'
            }`}
          >
            {hpDeltaFloat.delta > 0 ? `+${hpDeltaFloat.delta}` : hpDeltaFloat.delta} PV
          </span>
        )}
        <div
          className={`h-2.5 overflow-hidden rounded-xs border bg-[var(--bg-inset)] transition-shadow ${
            hpFlash === 'dmg'
              ? 'border-rose-400 shadow-[0_0_12px_rgba(244,63,94,0.8)]'
              : hpFlash === 'heal'
                ? 'border-emerald-400 shadow-[0_0_12px_rgba(52,211,153,0.8)]'
                : 'border-[var(--border-brass)]'
          }`}
        >
          <div
            className="h-full transition-all duration-300"
            style={{
              width: `${hpPct}%`,
              background:
                hpFlash === 'heal'
                  ? 'linear-gradient(90deg, #2e7040, #59d988)'
                  : 'linear-gradient(90deg, var(--wax-red), var(--wax-red-bright))',
            }}
          />
        </div>
      </div>

      {/* Recurso Único de Classe */}
      <div className="flex flex-col gap-0.5">
        <div className="font-heading flex items-center justify-between text-[10px] text-indigo-200/90">
          <span>{classTree.resourceType} ({classTree.className})</span>
          <span>{resCur} / {resMax}</span>
        </div>
        <div className="h-1.5 overflow-hidden rounded-full border border-indigo-400/30 bg-[var(--bg-inset)]">
          <div className="h-full bg-indigo-400 transition-all duration-300" style={{ width: `${resPct}%` }} />
        </div>
        {hero.spellSlots && Object.keys(hero.spellSlots).length > 0 && (
          <div className="mt-1 flex flex-wrap items-center gap-2 text-[9.5px] text-sky-200/90">
            <span className="font-heading uppercase text-[var(--text-faint)]">Espaços de Magia:</span>
            {Object.entries(hero.spellSlots).map(([circle, slot]) => {
              const avail = Math.max(0, slot.max - slot.used);
              return (
                <span key={circle} className="font-heading rounded border border-sky-400/35 bg-[var(--bg-inset)] px-1.5 py-px">
                  Nv.{circle}: {'●'.repeat(avail)}{'○'.repeat(Math.max(0, slot.used))} ({avail}/{slot.max})
                </span>
              );
            })}
          </div>
        )}
      </div>

      {/* Barra de XP e Subida de Nível */}
      <div className="flex flex-col gap-1">
        <div className="font-heading flex items-center justify-between text-[10px] text-[var(--text-sub)]">
          <span>Experiência (XP)</span>
          <span>
            {hero.xp} / {hero.nextLevelXp}
          </span>
        </div>
        <div className="h-1.5 overflow-hidden rounded-full border border-[var(--border-faint)] bg-[var(--bg-inset)]">
          <div
            className="h-full transition-all duration-300"
            style={{
              width: `${xpPct}%`,
              background: 'linear-gradient(90deg, #8b6a24, #f2c96b)',
            }}
          />
        </div>
        {hero.pendingLevelUps > 0 && (
          <button
            type="button"
            onClick={onOpenLevelUp}
            className="font-heading mt-1 cursor-pointer rounded border border-amber-300 bg-gradient-to-r from-amber-700 to-amber-500 px-2 py-1 text-[10px] font-bold uppercase text-[#190f05] animate-pulse"
          >
            ★ Subir para Nível {hero.level + 1}! ({hero.pendingLevelUps})
          </button>
        )}
      </div>

      {/* Testes de Resistência contra a Morte */}
      {hero.hp <= 0 && (
        <div className="flex flex-col gap-2 rounded-md border border-rose-500 bg-rose-950/60 p-2.5 animate-fade-slide">
          <strong className="font-heading flex items-center gap-1.5 text-xs uppercase text-rose-200">
            <SkullEmblem size={13} /> Morrendo — Testes contra a Morte
          </strong>
          <div className="flex justify-between text-xs">
            <span className="text-emerald-200">
              Sucessos: {'●'.repeat(hero.deathSaves.successes)}
              {'○'.repeat(3 - hero.deathSaves.successes)}
            </span>
            <span className="text-rose-200">
              Falhas: {'●'.repeat(hero.deathSaves.failures)}
              {'○'.repeat(3 - hero.deathSaves.failures)}
            </span>
          </div>
          <button
            type="button"
            onClick={onRollDeathSave}
            className="font-heading cursor-pointer rounded border border-rose-300 bg-rose-700 px-3 py-1.5 text-[11px] font-bold uppercase text-white hover:bg-rose-600"
          >
            Rolar Resistência (D20 • CD 10)
          </button>
        </div>
      )}

      {/* Condições Ativas */}
      {hero.conditions.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {hero.conditions.map((c) => {
            const meta = CONDITION_META[c.type];
            return (
              <span
                key={c.id}
                title={c.description || meta?.description}
                className={`font-heading rounded border px-2 py-0.5 text-[10px] font-bold ${meta?.tone || 'border-[var(--border-brass)]'}`}
              >
                {meta?.icon} {c.label} ({c.turnsRemaining}t)
              </span>
            );
          })}
        </div>
      )}

      {/* Estado SRD 5.2 (Inspiração Heroica, Concentração, Exaustão 2024) */}
      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={onToggleInspiration}
          title="Inspiração Heroica (SRD 5.2): clique para marcar ou gastar em uma rerrolagem de D20."
          className={`font-heading inline-flex cursor-pointer items-center gap-1 rounded border px-2 py-0.5 text-[9.5px] font-bold uppercase transition ${
            hero.heroicInspiration
              ? 'border-[#f2c96b] bg-[#3a280e] text-[#f6d98a] shadow-[0_0_8px_rgba(242,201,107,0.35)]'
              : 'border-[var(--border-faint)] bg-[var(--bg-inset)] text-[var(--text-faint)] hover:border-[var(--border-brass)]'
          }`}
        >
          <SparkleEmblem size={10} /> Inspiração {hero.heroicInspiration ? 'Ativa' : '—'}
        </button>

        {hero.concentratingOn && (
          <span className="font-heading inline-flex items-center gap-1 rounded border border-sky-400/60 bg-sky-950/50 px-2 py-0.5 text-[9.5px] font-bold text-sky-200">
            Concentrando: {hero.concentratingOn}
            {onClearConcentration && (
              <button
                type="button"
                onClick={onClearConcentration}
                aria-label="Encerrar concentração"
                className="ml-0.5 cursor-pointer font-bold text-sky-100 hover:text-rose-300"
              >
                ×
              </button>
            )}
          </span>
        )}

        {(hero.exhaustion ?? 0) > 0 && (() => {
          const eff = getExhaustionEffects(hero.exhaustion ?? 0);
          const speedPenaltyM = Math.round(eff.speedPenaltyFt * 0.3 * 10) / 10;
          return (
            <span
              title="Exaustão (SRD 5.2 / 2024): -2 por nível em todos os Testes D20 e -1,5m de deslocamento por nível (morte no nível 6)."
              className="font-heading inline-flex items-center gap-1 rounded border border-rose-500/70 bg-rose-950/60 px-2 py-0.5 text-[9.5px] font-bold text-rose-200"
            >
              Exaustão Nv.{hero.exhaustion} ({eff.d20Penalty} D20 • -{speedPenaltyM}m)
            </span>
          );
        })()}
      </div>

      {/* Palco D20 */}
      <div
        className="flex flex-col gap-2.5 rounded-md border border-[var(--border-brass)] p-2.5"
        style={{
          background:
            'radial-gradient(circle at 22% 45%, rgba(207,162,70,0.13), var(--bg-inset) 75%)',
        }}
      >
        <div className="flex items-center gap-2.5">
          <D20Canvas
            size={92}
            skin={skin}
            dieType="d20"
            value={lastRoll?.raw || 20}
            onClick={() => onRollStat(selectedStat)}
            ariaLabel="Lançar D20 em tela cheia"
          />
          <div className="flex min-w-0 flex-1 flex-col gap-1.5">
            <div className="flex items-center justify-between gap-1">
              <span className="font-heading text-[10px] text-[var(--text-sub)]">
                Toque no dado
              </span>
              <button
                type="button"
                onClick={() => setHistoryOpen((o) => !o)}
                className="font-heading cursor-pointer rounded border border-[var(--border-faint)] bg-[var(--bg-scroll)] px-1.5 py-0.5 text-[9.5px] text-[var(--border-brass-bright)]"
              >
                Histórico ({rollHistory.length})
              </button>
            </div>
            <div className="flex flex-wrap gap-1">
              <span className="font-heading rounded border border-[var(--border-brass)] bg-[var(--bg-scroll)] px-1.5 py-0.5 text-[10px] text-[var(--text-sub)]">
                d20: {lastRoll ? lastRoll.raw : '—'}
              </span>
              <span className="font-heading rounded border border-[var(--border-brass)] bg-[var(--bg-scroll)] px-1.5 py-0.5 text-[10px] text-[var(--text-sub)]">
                Mod: {lastRoll ? fmtMod(lastRoll.mod) : '—'}
              </span>
              <span className="font-heading rounded border border-[var(--border-brass)] bg-[var(--bg-scroll)] px-1.5 py-0.5 text-[10px] font-bold text-[var(--border-brass-bright)]">
                Total: {lastRoll ? lastRoll.total : '—'}
              </span>
            </div>
            <strong className="font-heading truncate text-[11px] text-[var(--border-brass-bright)]">
              {lastRoll ? lastRoll.verdictLabel : 'Câmara D20 pronta'}
            </strong>
          </div>
        </div>

        {historyOpen && (
          <div className="flex flex-col gap-1.5 rounded border border-[var(--border-faint)] bg-[var(--bg-scroll)] p-2 text-[10px] animate-fade-slide">
            <div className="font-heading flex justify-between text-[var(--border-brass-bright)]">
              <span>Média d20: {avgRaw}</span>
              <span>✦20: {count20} • 1: {count1}</span>
            </div>
            {rollHistory.length === 0 ? (
              <span className="italic text-[var(--text-faint)]">Nenhuma rolagem ainda.</span>
            ) : (
              <ul className="flex max-h-32 flex-col gap-1 overflow-y-auto">
                {rollHistory.map((h) => (
                  <li
                    key={h.id}
                    className="flex justify-between gap-2 border-b border-[var(--border-faint)]/40 pb-0.5"
                  >
                    <span className="truncate text-[var(--text-sub)]">
                      {h.label} ({h.dieType})
                    </span>
                    <strong className={h.isGood ? 'text-emerald-300' : 'text-rose-300'}>
                      {h.raw} → {h.total}
                    </strong>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        <div className="flex gap-1.5">
          <select
            value={selectedStat}
            onChange={(e) => setSelectedStat(e.target.value as StatKey)}
            aria-label="Atributo para rolagem"
            className="min-w-0 flex-1 rounded border border-[var(--border-brass)] bg-[var(--bg-scroll)] px-2 py-1 text-xs text-[var(--text-ink)]"
          >
            {STAT_KEYS.map((k) => (
              <option key={k} value={k}>
                {STAT_INFO[k].name} ({k})
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => onRollStat(selectedStat)}
            className="font-heading shrink-0 cursor-pointer rounded border border-[var(--border-brass-bright)] bg-[var(--gold-primary)] px-3 py-1.5 text-[11px] font-bold uppercase text-[var(--gold-ink)] hover:bg-[var(--gold-hover)]"
          >
            Lançar D20
          </button>
        </div>
      </div>

      {/* Habilidade Ativa de Classe & Descansos */}
      <div className="flex flex-col gap-1.5">
        {hero.classAbility && (
          <button
            type="button"
            onClick={onUseAbility}
            disabled={hero.classAbility.charges <= 0}
            title={hero.classAbility.description}
            className="flex cursor-pointer items-center justify-between gap-2 rounded border border-sky-400/60 bg-[var(--bg-inset)] px-2.5 py-1.5 text-left transition hover:border-sky-300 disabled:opacity-45"
          >
            <div className="min-w-0">
              <strong className="font-heading block truncate text-[11px] text-sky-200">
                ✦ {hero.classAbility.name}
              </strong>
              <span className="block truncate text-[10px] text-[var(--text-faint)]">
                {hero.classAbility.description}
              </span>
            </div>
            <span className="font-heading shrink-0 rounded bg-sky-900/70 px-1.5 py-0.5 text-[10px] font-bold text-sky-100">
              {hero.classAbility.charges}/{hero.classAbility.maxCharges}
            </span>
          </button>
        )}
        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={onRestShort}
            disabled={inCombat}
            title={inCombat ? 'Bloqueado durante combate' : 'Recupera 1d6+CON PV e recarrega habilidades curtas'}
            className="font-heading inline-flex cursor-pointer items-center justify-center gap-1 rounded border border-[var(--border-brass)] bg-[var(--bg-inset)] px-2 py-1 text-[10px] font-bold uppercase text-[var(--text-sub)] hover:border-[var(--border-brass-bright)] disabled:opacity-40"
          >
            <FlameEmblem size={11} /> Descanso Curto
          </button>
          <button
            type="button"
            onClick={onRestLong}
            disabled={inCombat}
            title={inCombat ? 'Bloqueado durante combate' : 'Restaura PV total e avança o dia'}
            className="font-heading inline-flex cursor-pointer items-center justify-center gap-1 rounded border border-[var(--border-brass)] bg-[var(--bg-inset)] px-2 py-1 text-[10px] font-bold uppercase text-[var(--text-sub)] hover:border-[var(--border-brass-bright)] disabled:opacity-40"
          >
            <SparkleEmblem size={11} /> Descanso Longo
          </button>
        </div>
      </div>

      {/* Atributos com Tooltips Ricos */}
      <div className="font-heading flex items-center gap-2 text-[10px] tracking-widest uppercase text-[var(--border-brass-bright)]">
        <span className="h-px flex-1 bg-[var(--border-faint)]" />
        <span>❖ Atributos ❖</span>
        <span className="h-px flex-1 bg-[var(--border-faint)]" />
      </div>
      <div className="grid grid-cols-3 gap-1.5">
        {STAT_KEYS.map((stat) => {
          const val = hero.stats[stat];
          const info = STAT_INFO[stat];
          return (
            <button
              key={stat}
              type="button"
              onClick={() => onRollStat(stat)}
              title={`${info.name}: ${info.tooltip}`}
              className="group relative cursor-pointer rounded border border-[var(--border-brass)] bg-[var(--bg-inset)] p-1.5 text-center transition hover:border-[var(--border-brass-bright)] focus:border-[var(--border-brass-bright)] focus:outline-none"
            >
              <span className="font-heading block text-[10px] font-bold text-[var(--border-brass-bright)]">
                {stat}
              </span>
              <span className="font-heading block text-sm font-bold text-[var(--text-ink)]">
                {fmtMod(statMod(val))}
              </span>
              <span className="block text-[11px] text-[var(--text-faint)]">{val}</span>
              <span className="pointer-events-none invisible absolute bottom-full left-1/2 z-30 mb-1.5 w-44 -translate-x-1/2 rounded border border-[var(--border-brass-bright)] bg-[var(--bg-leather)] p-2 text-left text-[10px] leading-snug text-[var(--text-ink)] opacity-0 shadow-xl transition group-hover:visible group-hover:opacity-100 group-focus:visible group-focus:opacity-100">
                <strong className="font-heading block text-[var(--border-brass-bright)]">
                  {info.name}
                </strong>
                {info.tooltip}
              </span>
            </button>
          );
        })}
      </div>

      {/* Perícias Proficientes (Modificador + Proficiência + Especialização 2× + Talentos) */}
      {(() => {
        const acInfo = computeAcBreakdown(hero);
        const passiveBonuses = getTalentPassiveBonuses(
          hero.presetId,
          hero.unlockedTalents,
          hero.talentRanks,
        );
        return (
          <div className="flex flex-col gap-1.5 pt-0.5 text-[10px]">
            <div
              title={acInfo.lines.map((l) => `${l.label}: ${l.value}`).join(' • ')}
              className="flex cursor-help items-center justify-between gap-2 rounded border border-[var(--border-brass)]/60 bg-[var(--bg-inset)] px-2 py-1"
            >
              <span className="font-heading uppercase text-[var(--text-sub)]">CA (Defesa)</span>
              <strong className="font-heading text-xs text-[var(--border-brass-bright)]">{acInfo.ac}</strong>
            </div>
            {acInfo.unarmoredWarning && (
              <p className="rounded border border-amber-400/65 bg-amber-950/45 px-2 py-1 text-[9.5px] text-amber-200">
                {acInfo.unarmoredWarning}
              </p>
            )}
            {hero.proficiencies.length > 0 && (
              <div className="flex flex-wrap items-center gap-1">
                <span className="font-heading text-[var(--text-faint)]">Perícias:</span>
                {hero.proficiencies.map((skill) => {
                  const talentBonus = passiveBonuses.skillBonuses[skill] || 0;
                  const skInfo = computeSkillModifier(hero, skill, talentBonus);
                  return (
                    <span
                      key={skill}
                      title={`${skill} (${skInfo.formula})`}
                      className={`font-heading rounded border px-1.5 py-px ${
                        skInfo.isExpertise
                          ? 'border-[#f2c96b] bg-[#3a280e] font-bold text-[#f8df95]'
                          : 'border-[var(--border-faint)] bg-[var(--bg-inset)] text-[var(--border-brass-bright)]'
                      }`}
                    >
                      {skill} {fmtMod(skInfo.total)}
                      {skInfo.isExpertise ? ' (2×)' : ''}
                    </span>
                  );
                })}
              </div>
            )}
          </div>
        );
      })()}

      {/* Maestria SRD 5.2 da Arma Equipada (LUCAS-09: PT-BR + tooltip de efeito) */}
      {(() => {
        const wName = (hero.equipped.melee?.name || hero.equipped.ranged?.name || '').toLowerCase();
        const match = SRD_WEAPONS.find((w) => wName.includes(w.namePt.toLowerCase()) || wName.includes(w.nameEn.toLowerCase()));
        if (!match) return null;
        const mInfo = WEAPON_MASTERY_PT[match.mastery.toLowerCase()] || {
          label: match.mastery,
          tip: 'Propriedade especial da arma (SRD 5.2).',
        };
        return (
          <div
            title={mInfo.tip}
            className="flex cursor-help items-center justify-between gap-2 rounded border border-[#8b6830]/60 bg-[#1a1109]/80 px-2 py-1 text-[10px]"
          >
            <span className="font-heading uppercase text-[#cbb48c]">Maestria:</span>
            <strong className="font-heading text-[#f2c96b]">
              {match.namePt} • {mInfo.label}
            </strong>
          </div>
        );
      })()}
    </section>
  );
}
