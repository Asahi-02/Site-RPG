import { statMod } from '../../data/items';
import { getProficiencyBonus } from '../../data/rules';
import { resolveEnemyPortraitUrl } from '../../utils/assets';
import type { Enemy, Hero, SkillName, StatKey } from '../../types/rpg';
import { SwordsEmblem } from '../icons/UiEmblems';

interface ParleyRoute {
  id: string;
  label: string;
  sublabel: string;
  stat: StatKey;
  skill?: SkillName;
  dc: number;
  repKey: 'honra' | 'temor' | 'astucia' | 'compaixao';
  factionId: 'guarda' | 'guilda' | 'arcano' | 'sombras';
  toneClass: string;
  originTag?: string;
}

interface ParleyModalProps {
  enemy: Enemy;
  hero: Hero;
  hasExistingBattle?: boolean;
  existingBattleEnemyName?: string;
  onResolvePeaceful: (opts: {
    label: string;
    roll: number;
    mod: number;
    total: number;
    dc: number;
    repKey: 'honra' | 'temor' | 'astucia' | 'compaixao';
    factionId: 'guarda' | 'guilda' | 'arcano' | 'sombras';
    goldSpent?: number;
    xpGain: number;
    flag: string;
  }) => void;
  onStartCombat: (replaceExisting: boolean) => void;
  onKeepExistingBattle?: () => void;
}

function calcParleyMod(hero: Hero, stat: StatKey, skill?: SkillName): number {
  const base = statMod(hero.stats[stat] || 10);
  const pb = getProficiencyBonus(hero.level);
  const isProf = skill ? hero.proficiencies.includes(skill) : false;
  const isExp = skill ? (hero.expertises || []).includes(skill) : false;
  return base + (isProf ? pb : 0) + (isExp ? pb : 0);
}

function chancePct(dc: number, mod: number): number {
  return Math.max(5, Math.min(95, (21 - dc + mod) * 5));
}

export function ParleyModal({
  enemy,
  hero,
  hasExistingBattle = false,
  existingBattleEnemyName,
  onResolvePeaceful,
  onStartCombat,
  onKeepExistingBattle,
}: ParleyModalProps) {
  const isBeast = /lobo|urso|fera|javali|pantera|cobra|aranha|grifo/i.test(enemy.name);
  const isBoss = enemy.maxHp >= 24;
  const bribeCost = isBoss ? 35 : 10;
  const archLow = (hero.archetype || '').toLowerCase();
  const bgLow = (hero.background || '').toLowerCase();
  const raceLow = (hero.race || '').toLowerCase();

  const routes: ParleyRoute[] = isBeast
    ? [
        {
          id: 'animal',
          label: 'Acalmar a Fera',
          sublabel: 'Lidar com Animais',
          stat: 'SAB',
          skill: 'Lidar com Animais',
          dc: 11,
          repKey: 'compaixao',
          factionId: 'guarda',
          toneClass: 'border-emerald-500/65 bg-emerald-950/45 text-emerald-100 hover:bg-emerald-900/55',
        },
        {
          id: 'intimidate',
          label: 'Espantar com Brado',
          sublabel: 'Intimidação',
          stat: 'CAR',
          skill: 'Intimidação',
          dc: 12,
          repKey: 'temor',
          factionId: 'sombras',
          toneClass: 'border-amber-500/65 bg-amber-950/45 text-amber-100 hover:bg-amber-900/55',
        },
      ]
    : [
        {
          id: 'persuade',
          label: 'Persuadir / Negociar',
          sublabel: 'Persuasão',
          stat: 'CAR',
          skill: 'Persuasão',
          dc: isBoss ? 14 : 12,
          repKey: 'honra',
          factionId: 'guarda',
          toneClass: 'border-emerald-500/65 bg-emerald-950/45 text-emerald-100 hover:bg-emerald-900/55',
        },
        {
          id: 'intimidate',
          label: 'Intimidar / Impor Respeito',
          sublabel: 'Intimidação',
          stat: /b[aá]rbar|guerreir|paladin/.test(archLow) ? 'FOR' : 'CAR',
          skill: 'Intimidação',
          dc: isBoss ? 15 : 12,
          repKey: 'temor',
          factionId: 'sombras',
          toneClass: 'border-amber-500/65 bg-amber-950/45 text-amber-100 hover:bg-amber-900/55',
        },
        {
          id: 'deceive',
          label: 'Enganar / Blefar',
          sublabel: 'Enganação',
          stat: 'CAR',
          skill: 'Enganação',
          dc: isBoss ? 15 : 12,
          repKey: 'astucia',
          factionId: 'sombras',
          toneClass: 'border-sky-500/65 bg-sky-950/45 text-sky-100 hover:bg-sky-900/55',
        },
      ];

  // Opção exclusiva de Espécie/Classe/Antecedente (ARTHUR-03 / BG3 style!)
  if (!isBeast) {
    if (/ladin|crimin/.test(archLow + bgLow)) {
      routes.push({
        id: 'origin_rogue',
        label: 'Usar Código das Sombras',
        sublabel: 'Enganação (Vantagem de Origem)',
        stat: 'DES',
        skill: 'Furtividade',
        dc: isBoss ? 13 : 10,
        repKey: 'astucia',
        factionId: 'sombras',
        originTag: hero.archetype,
        toneClass: 'border-violet-400/75 bg-violet-950/50 text-violet-100 hover:bg-violet-900/60',
      });
    } else if (/s[aá]bi|mag|feiticeir|brux/.test(archLow + bgLow)) {
      routes.push({
        id: 'origin_sage',
        label: 'Expor Fraqueza Arcana',
        sublabel: 'Arcanismo (Conhecimento Oculto)',
        stat: 'INT',
        skill: 'Arcanismo',
        dc: isBoss ? 13 : 10,
        repKey: 'astucia',
        factionId: 'arcano',
        originTag: hero.background || hero.archetype,
        toneClass: 'border-violet-400/75 bg-violet-950/50 text-violet-100 hover:bg-violet-900/60',
      });
    } else if (/soldad|an[aã]o/.test(bgLow + raceLow)) {
      routes.push({
        id: 'origin_soldier',
        label: 'Invocar Código Militar',
        sublabel: 'Intimidação (Presença Veterana)',
        stat: 'FOR',
        skill: 'Atletismo',
        dc: isBoss ? 13 : 10,
        repKey: 'honra',
        factionId: 'guarda',
        originTag: hero.race || hero.background,
        toneClass: 'border-violet-400/75 bg-violet-950/50 text-violet-100 hover:bg-violet-900/60',
      });
    }
  }

  const runRoute = (route: ParleyRoute) => {
    const mod = calcParleyMod(hero, route.stat, route.skill);
    const roll = Math.floor(Math.random() * 20) + 1;
    const total = roll + mod;
    if (total >= route.dc) {
      const xpGain = isBoss ? Math.max(90, enemy.xpReward || 90) : Math.max(40, enemy.xpReward || 40);
      onResolvePeaceful({
        label: route.label,
        roll,
        mod,
        total,
        dc: route.dc,
        repKey: route.repKey,
        factionId: route.factionId,
        xpGain,
        flag: `parley_${route.id}_${enemy.name.toLowerCase().replace(/\s+/g, '_')}`,
      });
    } else {
      onStartCombat(true);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/82 p-3 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label={`Abordagem diante de ${enemy.name}`}
    >
      <div className="ornate-frame flex max-h-[92dvh] w-full max-w-lg flex-col gap-3 overflow-y-auto rounded-lg bg-[var(--bg-scroll)] p-5 text-[var(--text-ink)]">
        <div className="flex items-center gap-3 border-b border-[var(--border-faint)] pb-3">
          <img
            src={resolveEnemyPortraitUrl(enemy.name, isBoss)}
            alt={enemy.name}
            className={`h-16 w-16 shrink-0 rounded-full border-2 object-cover object-top shadow-md ${
              isBoss ? 'border-amber-400 ring-2 ring-rose-500/60' : 'border-rose-500/80'
            }`}
          />
          <div className="min-w-0 flex-1">
            <span className="font-heading block text-[10px] font-bold tracking-[0.18em] uppercase text-[var(--border-brass-bright)]">
              {isBoss ? 'Confronto Decisivo • Parley' : 'Encontro Hostil • Escolha Sua Abordagem'}
            </span>
            <h3 className="font-display text-xl leading-tight text-[var(--border-brass-bright)]">
              {enemy.name}
            </h3>
            <span className="text-[11px] text-[var(--text-faint)]">
              CA {enemy.ac} • PV {enemy.maxHp} • {enemy.intent}
            </span>
          </div>
        </div>

        <p className="text-xs leading-relaxed text-[var(--text-sub)]">
          {isBeast
            ? 'A criatura rosna e mede cada movimento seu. Tente acalmá-la, intimidá-la ou parta para o combate.'
            : `${enemy.name} bloqueia o caminho com olhar atento. Como em Baldur's Gate, você pode resolver pela palavra, astúcia, ouro ou aço — com XP equivalente.`}
        </p>

        {hasExistingBattle && existingBattleEnemyName && existingBattleEnemyName !== enemy.name && (
          <div className="rounded border border-amber-400/60 bg-amber-950/40 px-3 py-2 text-[11px] text-amber-100">
            Há um combate anterior pendente contra <strong>{existingBattleEnemyName}</strong>. Escolher uma rota ou iniciar combate substituirá aquele encontro por <strong>{enemy.name}</strong>.
          </div>
        )}

        <div className="flex flex-col gap-2">
          {routes.map((route) => {
            const mod = calcParleyMod(hero, route.stat, route.skill);
            const pct = chancePct(route.dc, mod);
            return (
              <button
                key={route.id}
                type="button"
                onClick={() => runRoute(route)}
                className={`font-heading flex min-h-[44px] cursor-pointer items-center justify-between gap-2 rounded border px-3 py-2 text-left text-xs transition ${route.toneClass}`}
              >
                <div className="min-w-0">
                  <span className="block font-bold uppercase">
                    {route.originTag ? `[${route.originTag}] ` : ''}
                    {route.label}
                  </span>
                  <span className="block text-[10px] opacity-85">
                    {route.stat} ({mod >= 0 ? `+${mod}` : mod}) • {route.sublabel} • CD {route.dc}
                  </span>
                </div>
                <span className="shrink-0 rounded border border-white/25 bg-black/35 px-2 py-0.5 text-[10px] font-bold">
                  {pct}%
                </span>
              </button>
            );
          })}

          {!isBeast && hero.currency.gold >= bribeCost && (
            <button
              type="button"
              onClick={() =>
                onResolvePeaceful({
                  label: 'Suborno',
                  roll: 20,
                  mod: 0,
                  total: 20,
                  dc: 0,
                  repKey: 'astucia',
                  factionId: 'guilda',
                  goldSpent: bribeCost,
                  xpGain: isBoss ? 80 : 35,
                  flag: `subornou_${enemy.name.toLowerCase().replace(/\s+/g, '_')}`,
                })
              }
              className="font-heading flex min-h-[44px] cursor-pointer items-center justify-between rounded border border-[var(--border-brass)] bg-[var(--bg-inset)] px-3 py-2 text-left text-xs font-bold uppercase text-[#f2c96b]"
            >
              <span>Subornar com Ouro ({bribeCost} PO)</span>
              <span className="text-[10px]">100%</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => onStartCombat(true)}
            className="btn-wax font-heading flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded px-3 py-2.5 text-xs font-bold uppercase"
          >
            <SwordsEmblem size={14} /> Atacar Agora (Abrir Arena Tática)
          </button>

          {hasExistingBattle && onKeepExistingBattle && (
            <button
              type="button"
              onClick={onKeepExistingBattle}
              className="font-heading min-h-[40px] cursor-pointer rounded border border-[var(--border-faint)] bg-[var(--bg-inset)] px-3 py-1.5 text-[10px] uppercase text-[var(--text-sub)]"
            >
              Voltar ao combate anterior ({existingBattleEnemyName})
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
