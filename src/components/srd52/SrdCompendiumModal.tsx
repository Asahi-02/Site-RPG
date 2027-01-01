import { useMemo, useState } from 'react';
import {
  SRD_CLASSES,
  SRD_ELDRITCH_INVOCATIONS,
  SRD_METAMAGIC_OPTIONS,
} from '../../data/srd52/classes';
import {
  SRD_ARMORS,
  SRD_TOOLS,
  SRD_WEAPONS,
} from '../../data/srd52/equipment';
import {
  SRD_15_CONDITIONS,
  SRD_POISONS,
  SRD_TRAPS,
  computeEncounterXpBudget,
} from '../../data/srd52/glossaryAndToolbox';
import {
  SRD_MAGIC_ITEM_RARITY_VALUE_GP,
  searchMagicItems,
} from '../../data/srd52/magicItems';
import { searchMonsters, type SrdMonsterEntry } from '../../data/srd52/monsters';
import {
  SRD_BACKGROUNDS,
  SRD_SPECIES,
  SRD_TRINKETS,
} from '../../data/srd52/origins';
import {
  getSpellDisplayNamePt,
  searchSpells,
  type SrdSpellEntry,
} from '../../data/srd52/spells';
import { SRD_52_LICENSE_ATTRIBUTION } from '../../data/srd52/types';
import { getFindFamiliarForms, getWildShapeForms } from '../../engine/srd52/bestiary';
import { Modal } from '../ui/Modal';

type CompendiumTab = 'spells' | 'bestiary' | 'magic_items' | 'equipment' | 'glossary' | 'classes';

function convertImperialToMetric(text: string): string {
  return text
    .replace(/\b(\d+)-foot-radius\b/gi, (_, num) => {
      const meters = Math.round(Number(num) * 0.3 * 10) / 10;
      return `raio de ${String(meters).replace('.', ',')} m`;
    })
    .replace(/\b(\d+)-foot\s+(cone|line|cube|sphere|cylinder)\b/gi, (_, num, shape) => {
      const meters = String(Math.round(Number(num) * 0.3 * 10) / 10).replace('.', ',');
      const shapePt: Record<string, string> = {
        cone: 'cone',
        line: 'linha',
        cube: 'cubo',
        sphere: 'esfera',
        cylinder: 'cilindro',
      };
      return `${shapePt[shape.toLowerCase()] || shape} de ${meters} m`;
    })
    .replace(/\b(\d+)\s*(?:feet|foot|ft\.?)\b/gi, (_, num) => {
      const meters = String(Math.round(Number(num) * 0.3 * 10) / 10).replace('.', ',');
      return `${meters} m`;
    });
}

function translateCastingMetaPt(text: string): string {
  return convertImperialToMetric(text)
    .replace(/\bBonus Action\b/gi, 'Ação Bônus')
    .replace(/\bAction\b/gi, 'Ação')
    .replace(/\bReaction\b/gi, 'Reação')
    .replace(/\bInstantaneous\b/gi, 'Instantânea')
    .replace(/\bSelf\b/gi, 'Pessoal')
    .replace(/\bTouch\b/gi, 'Toque')
    .replace(/\bConcentration,\s*up to\b/gi, 'Concentração, até')
    .replace(/\bminute(s)?\b/gi, (_, p) => (p ? 'minutos' : 'minuto'))
    .replace(/\bhour(s)?\b/gi, (_, p) => (p ? 'horas' : 'hora'));
}

const CLASS_PT: Record<string, string> = {
  Bard: 'Bardo',
  Cleric: 'Clérigo',
  Druid: 'Druida',
  Paladin: 'Paladino',
  Ranger: 'Patrulheiro',
  Sorcerer: 'Feiticeiro',
  Warlock: 'Bruxo',
  Wizard: 'Mago',
};

const SCHOOL_PT: Record<string, string> = {
  Abjuration: 'Abjuração',
  Conjuration: 'Conjuração',
  Divination: 'Adivinhação',
  Enchantment: 'Encantamento',
  Evocation: 'Evocação',
  Illusion: 'Ilusão',
  Necromancy: 'Necromancia',
  Transmutation: 'Transmutação',
};

interface SrdCompendiumModalProps {
  open: boolean;
  onClose: () => void;
  initialTab?: CompendiumTab;
  inGame?: boolean;
  heroArchetype?: string;
  heroSpellSlots?: Record<number, { used: number; max: number }>;
  onSpawnMonster?: (monster: SrdMonsterEntry) => void;
  onCastSpell?: (spell: SrdSpellEntry) => void;
}

const TABS: Array<{ id: CompendiumTab; label: string }> = [
  { id: 'spells', label: 'Grimório (339)' },
  { id: 'bestiary', label: 'Bestiário (329)' },
  { id: 'magic_items', label: 'Itens Mágicos (242)' },
  { id: 'equipment', label: 'Arsenal & Maestrias' },
  { id: 'glossary', label: 'Condições & Toolbox' },
  { id: 'classes', label: 'Classes & Origens' },
];

export function SrdCompendiumModal({
  open,
  onClose,
  initialTab = 'spells',
  inGame = true,
  heroArchetype = '',
  heroSpellSlots,
  onSpawnMonster,
  onCastSpell,
}: SrdCompendiumModalProps) {
  const isHeroCaster = /mago|maga|feiticeir|brux|cl[eé]rig|druida|bardo|patrulh|arqueir|paladin/i.test(
    heroArchetype,
  );
  const canHeroCastSpell = (s: SrdSpellEntry): { ok: boolean; reason?: string } => {
    // Standalone modal preview (e.g. without active hero context) stays usable; in-game App always passes heroArchetype
    if (!heroArchetype) return { ok: true };
    if (!isHeroCaster) return { ok: false, reason: 'Sua classe não conjura magias.' };
    if (s.level === 0) return { ok: true };
    const slot = heroSpellSlots?.[s.level];
    if (!slot || slot.used >= slot.max) {
      return { ok: false, reason: `Sem espaço de magia Círculo ${s.level} disponível.` };
    }
    return { ok: true };
  };
  const [tab, setTab] = useState<CompendiumTab>(initialTab);
  const [query, setQuery] = useState('');
  const [spellClass, setSpellClass] = useState('');
  const [spellLevel, setSpellLevel] = useState<string>('all');
  const [bestiaryFilter, setBestiaryFilter] = useState<'all' | 'monster' | 'animal' | 'wildshape' | 'familiar'>('all');
  const [druidLevel, setDruidLevel] = useState(4);
  const [selectedRarity, setSelectedRarity] = useState('');
  const [budgetLevel, setBudgetLevel] = useState(3);
  const [budgetSize, setBudgetSize] = useState(4);
  const [rolledTrinket, setRolledTrinket] = useState<string | null>(null);
  const [beginnerMode, setBeginnerMode] = useState(true);

  const filteredSpells = useMemo(() => {
    return searchSpells(query, {
      className: spellClass || undefined,
      level: spellLevel === 'all' ? undefined : Number(spellLevel),
    }).slice(0, 80);
  }, [query, spellClass, spellLevel]);

  const filteredMonsters = useMemo(() => {
    if (bestiaryFilter === 'wildshape') {
      const forms = getWildShapeForms(druidLevel);
      const q = query.trim().toLowerCase();
      return forms.filter((m) => !q || m.nameEn.toLowerCase().includes(q));
    }
    if (bestiaryFilter === 'familiar') {
      const forms = getFindFamiliarForms(true);
      const q = query.trim().toLowerCase();
      return forms.filter((m) => !q || m.nameEn.toLowerCase().includes(q));
    }
    return searchMonsters(query, {
      category: bestiaryFilter === 'all' ? undefined : bestiaryFilter,
    }).slice(0, 80);
  }, [query, bestiaryFilter, druidLevel]);

  const filteredMagicItems = useMemo(() => {
    return searchMagicItems(query, {
      rarity: selectedRarity || undefined,
    }).slice(0, 80);
  }, [query, selectedRarity]);

  const filteredWeapons = useMemo(() => {
    const q = query.trim().toLowerCase();
    return SRD_WEAPONS.filter(
      (w) => !q || w.nameEn.toLowerCase().includes(q) || w.namePt.toLowerCase().includes(q) || w.mastery.includes(q),
    );
  }, [query]);

  return (
    <Modal open={open} onClose={onClose} title="Compêndio Oficial D&D 5.5 — SRD 5.2" maxWidthClass="max-w-5xl">
      <div className="flex max-h-[82vh] flex-col gap-3 p-4">
        {/* Tabs */}
        <div className="flex flex-wrap items-center gap-1.5 border-b border-[var(--border-faint)] pb-2">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`font-heading min-h-[44px] cursor-pointer rounded border px-2.5 py-1.5 text-[10px] font-bold uppercase transition md:min-h-0 ${
                tab === t.id
                  ? 'border-[var(--border-brass-bright)] bg-[var(--gold-primary)] text-[var(--gold-ink)]'
                  : 'border-[var(--border-brass)]/50 bg-[var(--bg-inset)] text-[var(--text-sub)] hover:border-[var(--border-brass-bright)]'
              }`}
            >
              {t.label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setBeginnerMode((b) => !b)}
            className={`font-heading ml-auto min-h-[44px] cursor-pointer rounded border px-2.5 py-1 text-[9.5px] font-bold uppercase md:min-h-0 ${
              beginnerMode
                ? 'border-emerald-500/70 bg-emerald-950/50 text-emerald-200'
                : 'border-[var(--border-faint)] bg-[var(--bg-inset)] text-[var(--text-faint)]'
            }`}
          >
            {beginnerMode ? '✓ Modo Iniciante' : 'Modo Iniciante'}
          </button>
        </div>

        {/* Search bar */}
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar no SRD 5.2..."
            className="min-w-[200px] flex-1 rounded border border-[var(--border-brass)] bg-[var(--bg-inset)] px-3 py-1.5 text-xs text-[var(--text-ink)]"
          />
          {tab === 'spells' && (
            <>
              <select
                value={spellClass}
                onChange={(e) => setSpellClass(e.target.value)}
                className="rounded border border-[var(--border-brass)] bg-[var(--bg-inset)] px-2 py-1.5 text-xs text-[var(--text-ink)]"
              >
                <option value="">Todas as Classes</option>
                {Object.entries(CLASS_PT).map(([en, pt]) => (
                  <option key={en} value={en}>{pt}</option>
                ))}
              </select>
              <select
                value={spellLevel}
                onChange={(e) => setSpellLevel(e.target.value)}
                className="rounded border border-[var(--border-brass)] bg-[var(--bg-inset)] px-2 py-1.5 text-xs text-[var(--text-ink)]"
              >
                <option value="all">Qualquer Círculo</option>
                <option value="0">Truques (0)</option>
                {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((lv) => (
                  <option key={lv} value={String(lv)}>Círculo {lv}</option>
                ))}
              </select>
            </>
          )}
          {tab === 'bestiary' && (
            <>
              <select
                value={bestiaryFilter}
                onChange={(e) => setBestiaryFilter(e.target.value as typeof bestiaryFilter)}
                className="rounded border border-[var(--border-brass)] bg-[var(--bg-inset)] px-2 py-1.5 text-xs text-[var(--text-ink)]"
              >
                <option value="all">Todos (329)</option>
                <option value="monster">Monstros (234)</option>
                <option value="animal">Animais (95)</option>
                <option value="wildshape">Forma Selvagem (Druida)</option>
                <option value="familiar">Find Familiar / Pacto</option>
              </select>
              {bestiaryFilter === 'wildshape' && (
                <label className="font-heading flex items-center gap-1.5 text-[10px] uppercase text-[var(--text-sub)]">
                  Nv. Druida:
                  <input
                    type="number"
                    min={2}
                    max={20}
                    value={druidLevel}
                    onChange={(e) => setDruidLevel(Math.max(2, Math.min(20, Number(e.target.value) || 2)))}
                    className="w-14 rounded border border-[var(--border-brass)] bg-[var(--bg-inset)] px-1.5 py-1 text-xs text-[var(--text-ink)]"
                  />
                </label>
              )}
            </>
          )}
          {tab === 'magic_items' && (
            <select
              value={selectedRarity}
              onChange={(e) => setSelectedRarity(e.target.value)}
              className="rounded border border-[var(--border-brass)] bg-[var(--bg-inset)] px-2 py-1.5 text-xs text-[var(--text-ink)]"
            >
              <option value="">Todas as Raridades</option>
              {['Common', 'Uncommon', 'Rare', 'Very Rare', 'Legendary', 'Artifact'].map((r) => (
                <option key={r} value={r}>{SRD_MAGIC_ITEM_RARITY_VALUE_GP[r]?.labelPt ?? r}</option>
              ))}
            </select>
          )}
        </div>

        {/* Content */}
        <div className="min-h-0 flex-1 overflow-y-auto pr-1">
          {tab === 'spells' && (
            <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
              {filteredSpells.map((s) => {
                const ptName = getSpellDisplayNamePt(s);
                const showEn = ptName.trim().toLowerCase() !== s.nameEn.trim().toLowerCase();
                const castCheck = canHeroCastSpell(s);
                return (
                  <div key={s.id} className="ornate-brass-card flex flex-col gap-1 rounded p-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <strong className="font-heading text-xs text-[#f2c96b]">
                          {ptName}
                        </strong>
                        {showEn && (
                          <span className="ml-1.5 text-[10px] italic text-[#cbb48c]">({s.nameEn})</span>
                        )}
                      </div>
                      <span className="rounded border border-[#8b6830] px-1.5 py-0.5 text-[9px] font-bold uppercase text-[#e5be67]">
                        {s.level === 0 ? 'Truque' : `Nv.${s.level}`} • {SCHOOL_PT[s.school] || s.school}
                      </span>
                    </div>
                    <p className="text-[10px] text-[#cbb48c]">
                      {translateCastingMetaPt(s.castingTime)} • {translateCastingMetaPt(s.range)} • {translateCastingMetaPt(s.duration)}
                      {s.concentration ? ' • Concentração' : ''}
                      {s.ritual ? ' • Ritual' : ''}
                    </p>
                    {beginnerMode && (
                      <p className="rounded border border-emerald-500/35 bg-emerald-950/30 px-2 py-0.5 text-[10px] text-emerald-200">
                        Resumo simples: {s.level === 0 ? 'truque ilimitado' : `consome espaço Círculo ${s.level}`} • {translateCastingMetaPt(s.castingTime)} • escola {SCHOOL_PT[s.school] || s.school}.
                      </p>
                    )}
                    <p className="line-clamp-3 text-[11px] leading-snug text-[#f4e8ce]/90">
                      <span className="mr-1 rounded border border-[#8b6830]/60 px-1 text-[8px] font-bold uppercase text-[#cbb48c]">SRD EN</span>
                      {convertImperialToMetric(s.description)}
                    </p>
                    <div className="mt-1 flex flex-wrap items-center justify-between gap-2 text-[9.5px] text-[#b59f79]">
                      <span className="truncate">{s.classes.map((c) => CLASS_PT[c] || c).join(', ')}</span>
                      {onCastSpell && inGame && (
                        <div className="flex items-center gap-1.5">
                          {!castCheck.ok && castCheck.reason && (
                            <span className="text-[9px] italic text-rose-300">{castCheck.reason}</span>
                          )}
                          <button
                            type="button"
                            disabled={!castCheck.ok}
                            title={castCheck.reason || `Conjurar ${ptName}`}
                            onClick={() => castCheck.ok && onCastSpell(s)}
                            className="btn-brass font-heading min-h-[44px] shrink-0 cursor-pointer rounded px-2.5 py-0.5 text-[9px] font-bold uppercase disabled:cursor-not-allowed disabled:opacity-40 md:min-h-0"
                          >
                            {castCheck.ok ? 'Conjurar' : 'Indisponível'}
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'bestiary' && (
            <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
              {filteredMonsters.map((m) => (
                <div key={m.id} className="ornate-brass-card flex flex-col gap-1 rounded p-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <strong className="font-heading text-xs text-[#f2c96b]">{m.nameEn}</strong>
                      <span className="block text-[10px] italic text-[#cbb48c]">
                        {m.size} {m.type}, {m.alignment}
                      </span>
                    </div>
                    <span className="rounded border border-[#8b6830] px-1.5 py-0.5 text-[9px] font-bold uppercase text-[#e5be67]">
                      ND {m.cr} • {m.xp} XP
                    </span>
                  </div>
                  <p className="text-[10px] text-[#f4e8ce]/90">
                    CA {m.ac} • PV {m.hp} ({m.hitDice}) • {m.speed}
                  </p>
                  <p className="text-[9.5px] text-[#b59f79]">
                    FOR {m.abilities.STR} | DES {m.abilities.DEX} | CON {m.abilities.CON} | INT {m.abilities.INT} | SAB {m.abilities.WIS} | CAR {m.abilities.CHA}
                  </p>
                  {m.actions && (
                    <p className="line-clamp-2 text-[10px] text-[#cbb48c]">{m.actions}</p>
                  )}
                  {onSpawnMonster && (
                    <div className="mt-1 flex justify-end">
                      <button
                        type="button"
                        onClick={() => {
                          onSpawnMonster(m);
                          onClose();
                        }}
                        className="btn-wax font-heading cursor-pointer rounded px-2 py-0.5 text-[9px] font-bold uppercase"
                      >
                        Iniciar Encontro
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {tab === 'magic_items' && (
            <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
              {filteredMagicItems.map((it) => (
                <div key={it.id} className="ornate-brass-card flex flex-col gap-1 rounded p-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <strong className="font-heading text-xs text-[#f2c96b]">{it.nameEn}</strong>
                    <span className="rounded border border-[#8b6830] px-1.5 py-0.5 text-[9px] font-bold uppercase text-[#e5be67]">
                      {SRD_MAGIC_ITEM_RARITY_VALUE_GP[it.rarity]?.labelPt ?? it.rarity}
                    </span>
                  </div>
                  <p className="text-[10px] italic text-[#cbb48c]">
                    {it.category}{it.requiresAttunement ? ' • Requer Sintonia' : ''}{it.cursed ? ' • Amaldiçoado' : ''}
                  </p>
                  <p className="line-clamp-3 text-[11px] text-[#f4e8ce]/90">{it.description}</p>
                </div>
              ))}
            </div>
          )}

          {tab === 'equipment' && (
            <div className="flex flex-col gap-4">
              <div>
                <h4 className="font-heading mb-1.5 text-xs font-bold uppercase text-[var(--border-brass-bright)]">
                  38 Armas Oficiais & Maestrias
                </h4>
                <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2 lg:grid-cols-3">
                  {filteredWeapons.map((w) => (
                    <div key={w.id} className="rounded border border-[var(--border-faint)] bg-[var(--bg-inset)] p-2 text-[11px]">
                      <div className="flex justify-between gap-1">
                        <strong className="text-[var(--text-ink)]">{w.namePt}</strong>
                        <span className="font-heading text-[9px] uppercase text-[#e5be67]">{w.mastery}</span>
                      </div>
                      <span className="text-[10px] text-[var(--text-sub)]">
                        {w.damageDice} {w.damageType} • {w.costGp} PO
                      </span>
                    </div>
                  ))}
                </div>
              </div>
              <div>
                <h4 className="font-heading mb-1.5 text-xs font-bold uppercase text-[var(--border-brass-bright)]">
                  12 Armaduras + Escudo & 25 Ferramentas
                </h4>
                <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2 lg:grid-cols-3">
                  {SRD_ARMORS.map((a) => (
                    <div key={a.id} className="rounded border border-[var(--border-faint)] bg-[var(--bg-inset)] p-2 text-[10px] text-[var(--text-sub)]">
                      <strong className="text-[var(--text-ink)]">{a.namePt}</strong> — CA {a.category === 'shield' ? '+2' : a.baseAc} • {a.costGp} PO
                    </div>
                  ))}
                </div>
                <div className="mt-2 grid grid-cols-1 gap-1.5 sm:grid-cols-2 lg:grid-cols-3">
                  {SRD_TOOLS.map((t) => (
                    <div key={t.id} className="rounded border border-[var(--border-faint)] bg-[var(--bg-inset)] p-2 text-[10px] text-[var(--text-sub)]">
                      <strong className="text-[var(--text-ink)]">{t.namePt}</strong> ({t.ability}) — {t.utilizeActions.map((u) => `${u.action} CD ${u.dc}`).join('; ')}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {tab === 'glossary' && (
            <div className="flex flex-col gap-4">
              <div className="rounded border border-[var(--border-brass)] bg-[var(--bg-inset)] p-3">
                <h4 className="font-heading mb-2 text-xs font-bold uppercase text-[var(--border-brass-bright)]">
                  Orçamento de XP de Encontro (SRD 5.2 p. 202)
                </h4>
                <div className="flex flex-wrap items-center gap-3 text-xs text-[var(--text-ink)]">
                  <label className="flex items-center gap-1.5">
                    Nível:
                    <input type="number" min={1} max={20} value={budgetLevel} onChange={(e) => setBudgetLevel(Math.max(1, Math.min(20, Number(e.target.value) || 1)))} className="w-14 rounded border border-[var(--border-brass)] bg-[var(--bg-scroll)] px-1.5 py-0.5" />
                  </label>
                  <label className="flex items-center gap-1.5">
                    Heróis:
                    <input type="number" min={1} max={10} value={budgetSize} onChange={(e) => setBudgetSize(Math.max(1, Math.min(10, Number(e.target.value) || 1)))} className="w-14 rounded border border-[var(--border-brass)] bg-[var(--bg-scroll)] px-1.5 py-0.5" />
                  </label>
                  <span>Baixo: <strong>{computeEncounterXpBudget(budgetLevel, budgetSize, 'low')} XP</strong></span>
                  <span>Moderado: <strong>{computeEncounterXpBudget(budgetLevel, budgetSize, 'moderate')} XP</strong></span>
                  <span>Alto: <strong>{computeEncounterXpBudget(budgetLevel, budgetSize, 'high')} XP</strong></span>
                </div>
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {SRD_15_CONDITIONS.map((c) => (
                  <div key={c.id} className="rounded border border-[var(--border-faint)] bg-[var(--bg-inset)] p-2">
                    <strong className="font-heading text-xs text-[#f2c96b]">{c.namePt}</strong>
                    <span className="ml-1 text-[9.5px] italic text-[#cbb48c]">({c.nameEn})</span>
                    <p className="mt-0.5 text-[10.5px] text-[var(--text-sub)]">{c.summaryPt}</p>
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
                <div className="rounded border border-[var(--border-faint)] bg-[var(--bg-inset)] p-2.5 text-[10.5px]">
                  <strong className="font-heading mb-1 block uppercase text-[#e5be67]">Venenos (p. 198)</strong>
                  {SRD_POISONS.map((p) => (
                    <div key={p.id} className="py-0.5 text-[var(--text-sub)]">
                      <strong className="text-[var(--text-ink)]">{p.nameEn}</strong> (CD {p.dc}, {p.costGp} PO): {p.effectPt}
                    </div>
                  ))}
                </div>
                <div className="rounded border border-[var(--border-faint)] bg-[var(--bg-inset)] p-2.5 text-[10.5px]">
                  <strong className="font-heading mb-1 block uppercase text-[#e5be67]">Armadilhas (p. 200)</strong>
                  {SRD_TRAPS.map((tr) => (
                    <div key={tr.id} className="py-0.5 text-[var(--text-sub)]">
                      <strong className="text-[var(--text-ink)]">{tr.nameEn}</strong> (Tier {tr.tier}, CD {tr.dc}): {tr.damageDice}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {tab === 'classes' && (
            <div className="flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2 rounded border border-[var(--border-brass)] bg-[var(--bg-inset)] p-2.5">
                <span className="text-xs text-[var(--text-sub)]">
                  {rolledTrinket ? `Bugiganga d100: ${rolledTrinket}` : 'Role 1d100 na tabela oficial de Bugigangas (Trinkets) do SRD 5.2.'}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    const pick = SRD_TRINKETS[Math.floor(Math.random() * SRD_TRINKETS.length)];
                    setRolledTrinket(`#${pick.roll} — ${pick.textEn}`);
                  }}
                  className="btn-brass font-heading shrink-0 cursor-pointer rounded px-2.5 py-1 text-[10px] font-bold uppercase"
                >
                  Rolar d100
                </button>
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {SRD_CLASSES.map((cls) => (
                  <div key={cls.id} className="ornate-brass-card rounded p-2.5">
                    <strong className="font-heading text-xs text-[#f2c96b]">{cls.namePt}</strong>
                    <span className="ml-1 text-[10px] italic text-[#cbb48c]">({cls.nameEn} • d{cls.hitDie})</span>
                    <p className="mt-0.5 text-[10px] text-[#e5be67]">Subclasse: {cls.subclass.namePt}</p>
                    <p className="mt-0.5 text-[10px] text-[#cbb48c]">Saves: {cls.savingThrows.join(', ')} • {cls.armorTraining}</p>
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                {SRD_SPECIES.map((sp) => (
                  <div key={sp.id} className="rounded border border-[var(--border-faint)] bg-[var(--bg-inset)] p-2 text-[10px]">
                    <strong className="text-[var(--text-ink)]">{sp.namePt}</strong> ({sp.speedFt} ft)
                    <p className="text-[var(--text-sub)]">{sp.traits.join(' • ')}</p>
                  </div>
                ))}
              </div>
              <div className="rounded border border-[var(--border-faint)] bg-[var(--bg-inset)] p-2.5 text-[10px] text-[var(--text-sub)]">
                <strong className="text-[#e5be67]">Antecedentes:</strong> {SRD_BACKGROUNDS.map((b) => `${b.namePt} (${b.skills.join(', ')})`).join(' | ')}
                <span className="mt-1 block"><strong className="text-[#e5be67]">Metamagias:</strong> {SRD_METAMAGIC_OPTIONS.length} opções | <strong className="text-[#e5be67]">Invocações Místicas:</strong> {SRD_ELDRITCH_INVOCATIONS.length} opções</span>
              </div>
            </div>
          )}
        </div>

        {/* CC-BY-4.0 Mandatory Legal Attribution */}
        <p className="border-t border-[var(--border-faint)] pt-2 text-[9px] leading-relaxed text-[var(--text-faint)]">
          {SRD_52_LICENSE_ATTRIBUTION}
        </p>
      </div>
    </Modal>
  );
}
